import {
  ALL_DIRECTIONS,
  DIR_VECTORS,
  GRID_SIZE,
  INITIAL_NPC_CARS,
  INITIAL_OBSTACLES,
  INITIAL_PASSENGERS,
  NPC_CAR_COLORS,
  PASSENGER_SHIRT_COLORS,
  TARGET_BUILDING_COUNT,
} from './constants';
import type {
  CellType,
  Direction,
  GridPos,
  NpcCar,
  Obstacle,
  WaitingPassenger,
} from './types';

export function isInBounds(x: number, y: number): boolean {
  return x >= 0 && x < GRID_SIZE && y >= 0 && y < GRID_SIZE;
}

/**
 * Counts reachable road cells from (0,0) via BFS.
 * Optionally treats a set of extra blocked coordinates (like obstacles) as impassable.
 */
export function countReachableRoads(
  grid: CellType[][],
  blockedKeys?: Set<string>
): { reachableCount: number; visited: boolean[][] } {
  const visited: boolean[][] = Array.from({ length: GRID_SIZE }, () =>
    Array<boolean>(GRID_SIZE).fill(false)
  );
  if (grid[0][0] === 1 || blockedKeys?.has('0,0')) {
    return { reachableCount: 0, visited };
  }

  const queue: GridPos[] = [{ x: 0, y: 0 }];
  visited[0][0] = true;
  let head = 0;

  while (head < queue.length) {
    const curr = queue[head++];
    for (const dir of ALL_DIRECTIONS) {
      const { dx, dy } = DIR_VECTORS[dir];
      const nx = curr.x + dx;
      const ny = curr.y + dy;
      if (!isInBounds(nx, ny)) continue;
      if (visited[ny][nx]) continue;
      if (grid[ny][nx] === 1) continue;
      if (blockedKeys?.has(`${nx},${ny}`)) continue;
      visited[ny][nx] = true;
      queue.push({ x: nx, y: ny });
    }
  }

  return { reachableCount: queue.length, visited };
}

export function areAllCornersAndRoadsReachable(
  grid: CellType[][],
  blockedKeys?: Set<string>
): boolean {
  const { reachableCount, visited } = countReachableRoads(grid, blockedKeys);
  const corners: GridPos[] = [
    { x: 0, y: 0 },
    { x: GRID_SIZE - 1, y: 0 },
    { x: 0, y: GRID_SIZE - 1 },
    { x: GRID_SIZE - 1, y: GRID_SIZE - 1 },
  ];

  for (const c of corners) {
    if (!visited[c.y][c.x]) return false;
  }

  let expectedRoads = 0;
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (grid[y][x] === 0 && !blockedKeys?.has(`${x},${y}`)) {
        expectedRoads++;
      }
    }
  }

  return reachableCount === expectedRoads;
}

function isProtectedStartOrCorner(x: number, y: number): boolean {
  if (x === 0 && y === 0) return true;
  if (x === 1 && y === 0) return true;
  if (x === 0 && y === 1) return true;
  if (x === GRID_SIZE - 1 && y === 0) return true;
  if (x === 0 && y === GRID_SIZE - 1) return true;
  if (x === GRID_SIZE - 1 && y === GRID_SIZE - 1) return true;
  return false;
}

/**
 * Generates a 20x20 grid with exactly 35% (140) buildings and 65% (260) roads,
 * structured as city blocks/strips, where all 4 corners and all road cells are reachable.
 */
export function generateCityBoard(rng: () => number = Math.random): CellType[][] {
  const grid: CellType[][] = Array.from({ length: GRID_SIZE }, () =>
    Array<CellType>(GRID_SIZE).fill(0)
  );

  let buildingCount = 0;

  // Phase 1: Carve structured city blocks (horizontal/vertical strips & small rectangles)
  // similar in spirit to classic Rush Hour board layouts.
  let attempts = 0;
  while (buildingCount < TARGET_BUILDING_COUNT - 16 && attempts < 220) {
    attempts++;
    const horizontal = rng() < 0.55;
    const len = 2 + Math.floor(rng() * 4); // 2..5 cells long
    const thickness = rng() < 0.25 ? 2 : 1;

    const sx = Math.floor(rng() * GRID_SIZE);
    const sy = Math.floor(rng() * GRID_SIZE);

    const cellsToPlace: GridPos[] = [];
    for (let t = 0; t < thickness; t++) {
      for (let l = 0; l < len; l++) {
        const cx = horizontal ? sx + l : sx + t;
        const cy = horizontal ? sy + t : sy + l;
        if (!isInBounds(cx, cy)) continue;
        if (isProtectedStartOrCorner(cx, cy)) continue;
        if (grid[cy][cx] === 0) {
          cellsToPlace.push({ x: cx, y: cy });
        }
      }
    }

    if (
      cellsToPlace.length === 0 ||
      buildingCount + cellsToPlace.length > TARGET_BUILDING_COUNT
    ) {
      continue;
    }

    // Tentatively place block and check connectivity
    for (const p of cellsToPlace) {
      grid[p.y][p.x] = 1;
    }

    if (areAllCornersAndRoadsReachable(grid)) {
      buildingCount += cellsToPlace.length;
    } else {
      // Revert if it disconnects any road or corner
      for (const p of cellsToPlace) {
        grid[p.y][p.x] = 0;
      }
    }
  }

  // Phase 2: Top up remaining buildings to hit exact 140 count (35%),
  // preferring cells adjacent to existing buildings so blocks look cohesive.
  const candidates: GridPos[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (grid[y][x] === 0 && !isProtectedStartOrCorner(x, y)) {
        candidates.push({ x, y });
      }
    }
  }

  // Shuffle candidates using Fisher-Yates
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  // First pass: prefer neighbors of existing buildings
  for (const passAdjacentOnly of [true, false]) {
    for (const pos of candidates) {
      if (buildingCount >= TARGET_BUILDING_COUNT) break;
      if (grid[pos.y][pos.x] === 1) continue;

      if (passAdjacentOnly) {
        const hasBuildingNeighbor = ALL_DIRECTIONS.some((d) => {
          const { dx, dy } = DIR_VECTORS[d];
          const nx = pos.x + dx;
          const ny = pos.y + dy;
          return isInBounds(nx, ny) && grid[ny][nx] === 1;
        });
        if (!hasBuildingNeighbor) continue;
      }

      grid[pos.y][pos.x] = 1;
      if (areAllCornersAndRoadsReachable(grid)) {
        buildingCount++;
      } else {
        grid[pos.y][pos.x] = 0;
      }
    }
  }

  return grid;
}

export function getFreeRoadCells(
  grid: CellType[][],
  occupiedKeys: Set<string>
): GridPos[] {
  const cells: GridPos[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (grid[y][x] === 0 && !occupiedKeys.has(`${x},${y}`)) {
        cells.push({ x, y });
      }
    }
  }
  return cells;
}

export function pickRandomCell(
  cells: GridPos[],
  rng: () => number = Math.random
): GridPos | null {
  if (cells.length === 0) return null;
  return cells[Math.floor(rng() * cells.length)];
}

export function spawnObstacles(
  grid: CellType[][],
  count: number = INITIAL_OBSTACLES,
  rng: () => number = Math.random
): Obstacle[] {
  const obstacles: Obstacle[] = [];
  const protectedKeys = new Set<string>(['0,0', '1,0', '0,1', '19,0', '0,19', '19,19']);
  const obstacleBlocked = new Set<string>();

  const candidates = getFreeRoadCells(grid, protectedKeys);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  for (const pos of candidates) {
    if (obstacles.length >= count) break;
    const key = `${pos.x},${pos.y}`;
    obstacleBlocked.add(key);

    if (areAllCornersAndRoadsReachable(grid, obstacleBlocked)) {
      obstacles.push({
        id: `obs-${obstacles.length + 1}`,
        x: pos.x,
        y: pos.y,
        kind: obstacles.length % 2 === 0 ? 'tree' : 'box',
      });
    } else {
      obstacleBlocked.delete(key);
    }
  }

  return obstacles;
}

export function hasOpenAdjacentRoad(
  grid: CellType[][],
  x: number,
  y: number,
  blockedKeys: Set<string>
): boolean {
  return ALL_DIRECTIONS.some((dir) => {
    const { dx, dy } = DIR_VECTORS[dir];
    const nx = x + dx;
    const ny = y + dy;
    return isInBounds(nx, ny) && grid[ny][nx] === 0 && !blockedKeys.has(`${nx},${ny}`);
  });
}

export function spawnSinglePassenger(
  grid: CellType[][],
  occupiedKeys: Set<string>,
  obstacleKeys: Set<string>,
  id: string,
  rng: () => number = Math.random,
  minDistFrom?: GridPos
): WaitingPassenger | null {
  const candidates = getFreeRoadCells(grid, occupiedKeys).filter((pos) => {
    if (minDistFrom) {
      const dist = Math.abs(pos.x - minDistFrom.x) + Math.abs(pos.y - minDistFrom.y);
      if (dist < 3) return false;
    }
    return hasOpenAdjacentRoad(grid, pos.x, pos.y, obstacleKeys);
  });

  const chosen = pickRandomCell(candidates, rng) ?? pickRandomCell(getFreeRoadCells(grid, occupiedKeys), rng);
  if (!chosen) return null;

  return {
    id,
    x: chosen.x,
    y: chosen.y,
    shirtColor: PASSENGER_SHIRT_COLORS[Math.floor(rng() * PASSENGER_SHIRT_COLORS.length)],
  };
}

export function spawnInitialPassengers(
  grid: CellType[][],
  obstacles: Obstacle[],
  count: number = INITIAL_PASSENGERS,
  rng: () => number = Math.random
): WaitingPassenger[] {
  const obstacleKeys = new Set(obstacles.map((o) => `${o.x},${o.y}`));
  const occupied = new Set<string>(['0,0', ...obstacleKeys]);
  const passengers: WaitingPassenger[] = [];

  for (let i = 0; i < count; i++) {
    const p = spawnSinglePassenger(
      grid,
      occupied,
      obstacleKeys,
      `pax-${i + 1}`,
      rng,
      { x: 0, y: 0 }
    );
    if (p) {
      passengers.push(p);
      occupied.add(`${p.x},${p.y}`);
    }
  }
  return passengers;
}

export function spawnSingleNpcCar(
  grid: CellType[][],
  occupiedKeys: Set<string>,
  obstacleKeys: Set<string>,
  id: string,
  colorIndex: number,
  rng: () => number = Math.random,
  taxiPos: GridPos = { x: 0, y: 0 }
): NpcCar | null {
  const candidates = getFreeRoadCells(grid, occupiedKeys).filter((pos) => {
    const dist = Math.abs(pos.x - taxiPos.x) + Math.abs(pos.y - taxiPos.y);
    return dist >= 5 && hasOpenAdjacentRoad(grid, pos.x, pos.y, obstacleKeys);
  });

  const chosen =
    pickRandomCell(candidates, rng) ??
    pickRandomCell(getFreeRoadCells(grid, occupiedKeys), rng);
  if (!chosen) return null;

  const validDirs = ALL_DIRECTIONS.filter((dir) => {
    const { dx, dy } = DIR_VECTORS[dir];
    const nx = chosen.x + dx;
    const ny = chosen.y + dy;
    return isInBounds(nx, ny) && grid[ny][nx] === 0 && !obstacleKeys.has(`${nx},${ny}`);
  });

  const dir: Direction =
    validDirs.length > 0
      ? validDirs[Math.floor(rng() * validDirs.length)]
      : 'right';

  return {
    id,
    x: chosen.x,
    y: chosen.y,
    prevX: chosen.x,
    prevY: chosen.y,
    dir,
    color: NPC_CAR_COLORS[colorIndex % NPC_CAR_COLORS.length],
    moveTimerMs: Math.floor(rng() * 120),
    overtakeCooldownMs: 0,
    hitCooldownMs: 0,
  };
}

export function spawnInitialNpcCars(
  grid: CellType[][],
  obstacles: Obstacle[],
  passengers: WaitingPassenger[],
  count: number = INITIAL_NPC_CARS,
  rng: () => number = Math.random
): NpcCar[] {
  const obstacleKeys = new Set(obstacles.map((o) => `${o.x},${o.y}`));
  const occupied = new Set<string>([
    '0,0',
    ...obstacleKeys,
    ...passengers.map((p) => `${p.x},${p.y}`),
  ]);

  const cars: NpcCar[] = [];
  for (let i = 0; i < count; i++) {
    const car = spawnSingleNpcCar(
      grid,
      occupied,
      obstacleKeys,
      `npc-${i + 1}`,
      i,
      rng
    );
    if (car) {
      cars.push(car);
      occupied.add(`${car.x},${car.y}`);
    }
  }
  return cars;
}
