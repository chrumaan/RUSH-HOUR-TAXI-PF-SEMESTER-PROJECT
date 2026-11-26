import { ALL_DIRECTIONS, DIR_VECTORS, GRID_SIZE } from './constants';
import { isInBounds } from './boardGenerator';
import type { CellType, GameSimulation, GridPos } from './types';

function posKey(x: number, y: number): string {
  return `${x},${y}`;
}

/**
 * Finds the shortest path on the 20x20 board from `start` to `goal` using BFS,
 * avoiding buildings, obstacles, waiting passengers, and moving NPC cars.
 * If avoiding moving cars blocks all paths, falls back to avoiding only static hazards.
 */
export function findShortestPath(
  grid: CellType[][],
  start: GridPos,
  goal: GridPos,
  staticBlocked: Set<string>,
  dynamicBlocked?: Set<string>
): GridPos[] {
  if (start.x === goal.x && start.y === goal.y) return [];

  const runBfs = (extraBlocked?: Set<string>): GridPos[] | null => {
    const visited = Array.from({ length: GRID_SIZE }, () =>
      Array<boolean>(GRID_SIZE).fill(false)
    );
    const parent = Array.from({ length: GRID_SIZE }, () =>
      Array<GridPos | null>(GRID_SIZE).fill(null)
    );

    const queue: GridPos[] = [start];
    visited[start.y][start.x] = true;
    let head = 0;

    while (head < queue.length) {
      const curr = queue[head++];
      if (curr.x === goal.x && curr.y === goal.y) {
        const path: GridPos[] = [];
        let trace: GridPos | null = goal;
        while (trace && !(trace.x === start.x && trace.y === start.y)) {
          path.push(trace);
          trace = parent[trace.y][trace.x];
        }
        path.reverse();
        return path;
      }

      for (const dir of ALL_DIRECTIONS) {
        const { dx, dy } = DIR_VECTORS[dir];
        const nx = curr.x + dx;
        const ny = curr.y + dy;
        if (!isInBounds(nx, ny)) continue;
        if (visited[ny][nx]) continue;
        if (grid[ny][nx] === 1) continue;

        const key = posKey(nx, ny);
        const isGoal = nx === goal.x && ny === goal.y;
        if (!isGoal && staticBlocked.has(key)) continue;
        if (extraBlocked && extraBlocked.has(key)) continue;

        visited[ny][nx] = true;
        parent[ny][nx] = curr;
        queue.push({ x: nx, y: ny });
      }
    }

    return null;
  };

  return runBfs(dynamicBlocked) ?? runBfs(undefined) ?? [];
}

/**
 * Computes the next Auto-Mode target & shortest path for the taxi.
 * - If onboard passenger exists: navigate to their green destination.
 * - Otherwise: navigate to an open adjacent road cell next to the nearest waiting passenger.
 */
export function computeAutoPath(sim: GameSimulation): {
  path: GridPos[];
  action: 'pickup' | 'dropoff' | 'drive';
} {
  const staticBlocked = new Set<string>();
  for (const obs of sim.obstacles) {
    staticBlocked.add(posKey(obs.x, obs.y));
  }
  for (const pax of sim.passengers) {
    staticBlocked.add(posKey(pax.x, pax.y));
  }

  const dynamicBlocked = new Set<string>();
  for (const car of sim.npcCars) {
    dynamicBlocked.add(posKey(car.x, car.y));
    // Also mark car's immediate forward tile so autopilot proactively avoids head-on collisions
    const { dx, dy } = DIR_VECTORS[car.dir];
    const fx = car.x + dx;
    const fy = car.y + dy;
    if (isInBounds(fx, fy)) {
      dynamicBlocked.add(posKey(fx, fy));
    }
  }

  const taxiPos: GridPos = { x: sim.taxi.x, y: sim.taxi.y };

  if (sim.onboard) {
    if (taxiPos.x === sim.onboard.destX && taxiPos.y === sim.onboard.destY) {
      return { path: [], action: 'dropoff' };
    }
    const path = findShortestPath(
      sim.grid,
      taxiPos,
      { x: sim.onboard.destX, y: sim.onboard.destY },
      staticBlocked,
      dynamicBlocked
    );
    return { path, action: 'drive' };
  }

  // Check if already adjacent to any waiting passenger
  const adjacent = sim.passengers.find(
    (p) => Math.abs(p.x - taxiPos.x) + Math.abs(p.y - taxiPos.y) <= 1
  );
  if (adjacent) {
    return { path: [], action: 'pickup' };
  }

  // Find shortest path to an open road cell adjacent to any waiting passenger
  let bestPath: GridPos[] = [];
  for (const pax of sim.passengers) {
    for (const dir of ALL_DIRECTIONS) {
      const { dx, dy } = DIR_VECTORS[dir];
      const ax = pax.x + dx;
      const ay = pax.y + dy;
      if (!isInBounds(ax, ay)) continue;
      if (sim.grid[ay][ax] === 1) continue;
      if (staticBlocked.has(posKey(ax, ay))) continue;

      const candidate = findShortestPath(
        sim.grid,
        taxiPos,
        { x: ax, y: ay },
        staticBlocked,
        dynamicBlocked
      );
      if (
        candidate.length > 0 &&
        (bestPath.length === 0 || candidate.length < bestPath.length)
      ) {
        bestPath = candidate;
      }
    }
  }

  return { path: bestPath, action: 'drive' };
}
