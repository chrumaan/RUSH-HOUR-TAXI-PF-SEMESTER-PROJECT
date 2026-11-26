import {
  ALL_DIRECTIONS,
  DIR_VECTORS,
  GRID_SIZE,
  INITIAL_NPC_STEP_INTERVAL_MS,
  MAX_PASSENGERS,
  MIN_NPC_STEP_INTERVAL_MS,
  MIN_PASSENGERS,
  NPC_SPEEDUP_PER_2_DROPS_MS,
  PENALTY_HIT_CAR,
  PENALTY_HIT_OBSTACLE,
  PENALTY_HIT_PERSON,
  SCORE_DROPOFF,
  SCORE_OVERTAKE,
  SHIFT_DURATION_SECONDS,
  TAXI_STEP_INTERVAL_MS,
  WIN_SCORE_TARGET,
} from './constants';
import {
  generateCityBoard,
  isInBounds,
  pickRandomCell,
  spawnInitialNpcCars,
  spawnInitialPassengers,
  spawnObstacles,
  spawnSingleNpcCar,
  spawnSinglePassenger,
} from './boardGenerator';
import { computeAutoPath } from './pathfinding';
import type {
  Direction,
  GameSimulation,
  GridPos,
  HudState,
  NpcCar,
  TaxiColor,
} from './types';

export interface SimEvent {
  type: 'pickup' | 'dropoff' | 'overtake' | 'hit_person' | 'hit_obstacle' | 'hit_car' | 'level_up';
  pointsDelta?: number;
}

export function createInitialSimulation(
  taxiColor: TaxiColor,
  rng: () => number = Math.random
): GameSimulation {
  const grid = generateCityBoard(rng);
  const obstacles = spawnObstacles(grid, undefined, rng);
  const passengers = spawnInitialPassengers(grid, obstacles, undefined, rng);
  const npcCars = spawnInitialNpcCars(grid, obstacles, passengers, undefined, rng);

  return {
    grid,
    taxi: {
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      dir: 'right',
      color: taxiColor,
      moveTimerMs: 0,
      moveProgress: 1,
      hitCooldownMs: 0,
    },
    passengers,
    onboard: null,
    obstacles,
    npcCars,
    score: 0,
    passengersDropped: 0,
    overtakes: 0,
    collisions: 0,
    timeRemainingSec: SHIFT_DURATION_SECONDS,
    npcStepIntervalMs: INITIAL_NPC_STEP_INTERVAL_MS,
    autoMode: false,
    autoPath: [],
    floatingTexts: [],
    hitFlashMs: 0,
    shakeTrauma: 0,
    statusBanner: null,
    statusBannerMs: 0,
    nextEntityId: 100,
  };
}

function addFloatingText(
  sim: GameSimulation,
  x: number,
  y: number,
  text: string,
  color: string
): void {
  sim.nextEntityId++;
  sim.floatingTexts.push({
    id: `ft-${sim.nextEntityId}`,
    x,
    y,
    text,
    color,
    elapsedMs: 0,
    durationMs: 950,
  });
}

function getOccupiedKeys(sim: GameSimulation): Set<string> {
  const keys = new Set<string>();
  keys.add(`${sim.taxi.x},${sim.taxi.y}`);
  for (const o of sim.obstacles) keys.add(`${o.x},${o.y}`);
  for (const p of sim.passengers) keys.add(`${p.x},${p.y}`);
  for (const c of sim.npcCars) keys.add(`${c.x},${c.y}`);
  if (sim.onboard) {
    keys.add(`${sim.onboard.destX},${sim.onboard.destY}`);
  }
  return keys;
}

export function generateDestinationForPickup(
  sim: GameSimulation,
  pickupX: number,
  pickupY: number,
  rng: () => number = Math.random
): GridPos {
  const obstacleKeys = new Set(sim.obstacles.map((o) => `${o.x},${o.y}`));
  const candidates: GridPos[] = [];

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (sim.grid[y][x] !== 0) continue;
      if (obstacleKeys.has(`${x},${y}`)) continue;
      if (x === pickupX && y === pickupY) continue;
      if (x === sim.taxi.x && y === sim.taxi.y) continue;
      candidates.push({ x, y });
    }
  }

  // Prefer destinations reasonably far (>= 6 Manhattan distance) for fun taxi drives
  const farCandidates = candidates.filter(
    (c) => Math.abs(c.x - pickupX) + Math.abs(c.y - pickupY) >= 6
  );
  const chosen = pickRandomCell(farCandidates, rng) ?? pickRandomCell(candidates, rng);
  return chosen ?? { x: GRID_SIZE - 1, y: GRID_SIZE - 1 };
}

function ensurePassengerCount(
  sim: GameSimulation,
  rng: () => number = Math.random
): void {
  const obstacleKeys = new Set(sim.obstacles.map((o) => `${o.x},${o.y}`));
  const occupied = getOccupiedKeys(sim);

  // Maintain between MIN_PASSENGERS (3) and MAX_PASSENGERS (5) waiting passengers
  const desiredCount =
    sim.passengers.length < MIN_PASSENGERS
      ? MIN_PASSENGERS + Math.floor(rng() * (MAX_PASSENGERS - MIN_PASSENGERS + 1))
      : sim.passengers.length;

  const target = Math.min(MAX_PASSENGERS, Math.max(MIN_PASSENGERS, desiredCount));

  while (sim.passengers.length < target) {
    sim.nextEntityId++;
    const p = spawnSinglePassenger(
      sim.grid,
      occupied,
      obstacleKeys,
      `pax-${sim.nextEntityId}`,
      rng,
      { x: sim.taxi.x, y: sim.taxi.y }
    );
    if (!p) break;
    sim.passengers.push(p);
    occupied.add(`${p.x},${p.y}`);
  }
}

/**
 * Handles pressing Spacebar:
 * - If no passenger onboard and adjacent (Manhattan <= 1) to a waiting passenger: pick them up!
 * - If passenger onboard and taxi is at their green destination: drop them off (+10 pts)!
 */
export function handleSpaceAction(
  sim: GameSimulation,
  events: SimEvent[] = [],
  rng: () => number = Math.random
): boolean {
  if (!sim.onboard) {
    const idx = sim.passengers.findIndex(
      (p) => Math.abs(p.x - sim.taxi.x) + Math.abs(p.y - sim.taxi.y) <= 1
    );
    if (idx === -1) return false;

    const picked = sim.passengers.splice(idx, 1)[0];
    const dest = generateDestinationForPickup(sim, picked.x, picked.y, rng);
    sim.onboard = {
      id: picked.id,
      pickupX: picked.x,
      pickupY: picked.y,
      destX: dest.x,
      destY: dest.y,
      shirtColor: picked.shirtColor,
    };

    ensurePassengerCount(sim, rng);
    addFloatingText(sim, sim.taxi.x, sim.taxi.y, 'PICKED UP!', '#10B981');
    events.push({ type: 'pickup' });
    return true;
  }

  // Dropoff only allowed at passenger's green desired destination
  if (
    sim.taxi.x === sim.onboard.destX &&
    sim.taxi.y === sim.onboard.destY
  ) {
    sim.onboard = null;
    sim.score += SCORE_DROPOFF;
    sim.passengersDropped += 1;
    addFloatingText(sim, sim.taxi.x, sim.taxi.y, `+${SCORE_DROPOFF} FARE`, '#10B981');
    events.push({ type: 'dropoff', pointsDelta: SCORE_DROPOFF });

    ensurePassengerCount(sim, rng);

    // Every 2 successful drops: +1 NPC car and increase speed of cars
    if (sim.passengersDropped % 2 === 0) {
      sim.npcStepIntervalMs = Math.max(
        MIN_NPC_STEP_INTERVAL_MS,
        sim.npcStepIntervalMs - NPC_SPEEDUP_PER_2_DROPS_MS
      );
      const obstacleKeys = new Set(sim.obstacles.map((o) => `${o.x},${o.y}`));
      const occupied = getOccupiedKeys(sim);
      sim.nextEntityId++;
      const newCar = spawnSingleNpcCar(
        sim.grid,
        occupied,
        obstacleKeys,
        `npc-${sim.nextEntityId}`,
        sim.npcCars.length,
        rng,
        { x: sim.taxi.x, y: sim.taxi.y }
      );
      if (newCar) {
        sim.npcCars.push(newCar);
      }
      sim.statusBanner = 'Rush Intensifies · +1 Car & Faster Traffic';
      sim.statusBannerMs = 3000;
      events.push({ type: 'level_up' });
    }

    return true;
  }

  // Trying to drop elsewhere is disallowed
  addFloatingText(sim, sim.taxi.x, sim.taxi.y, 'GO TO GREEN!', '#F59E0B');
  return false;
}

/**
 * Checks whether moving from (prevX, prevY) to (newX, newY) along `dir`
 * overtakes any nearby NPC car without colliding.
 */
function checkOvertakes(
  sim: GameSimulation,
  prevX: number,
  prevY: number,
  newX: number,
  newY: number,
  dir: Direction,
  events: SimEvent[]
): void {
  const { dx, dy } = DIR_VECTORS[dir];

  for (const car of sim.npcCars) {
    if (car.overtakeCooldownMs > 0) continue;
    // Must not be on the exact same tile
    if (car.x === newX && car.y === newY) continue;

    // Car must be closely adjacent (parallel lane or diagonal pass within distance <= 2)
    const dist = Math.abs(car.x - newX) + Math.abs(car.y - newY);
    if (dist > 2) continue;

    // Along movement axis, taxi moved from behind/even with car to ahead/even past car
    const prevProj = (prevX - car.x) * dx + (prevY - car.y) * dy;
    const newProj = (newX - car.x) * dx + (newY - car.y) * dy;

    if (prevProj <= 0 && newProj > 0) {
      car.overtakeCooldownMs = 2500;
      sim.score += SCORE_OVERTAKE;
      sim.overtakes += 1;
      addFloatingText(sim, newX, newY, `+${SCORE_OVERTAKE} OVERTAKE`, '#38BDF8');
      events.push({ type: 'overtake', pointsDelta: SCORE_OVERTAKE });
    }
  }
}

export function attemptTaxiStep(
  sim: GameSimulation,
  dir: Direction,
  events: SimEvent[] = [],
  rng: () => number = Math.random
): boolean {
  sim.taxi.dir = dir;
  const { dx, dy } = DIR_VECTORS[dir];
  const nx = sim.taxi.x + dx;
  const ny = sim.taxi.y + dy;

  if (!isInBounds(nx, ny)) return false;
  if (sim.grid[ny][nx] === 1) return false; // Building blocks movement

  // Check waiting passenger collision (-5 pts)
  const paxIdx = sim.passengers.findIndex((p) => p.x === nx && p.y === ny);
  if (paxIdx !== -1) {
    if (sim.taxi.hitCooldownMs <= 0) {
      sim.score += PENALTY_HIT_PERSON;
      sim.collisions += 1;
      sim.taxi.hitCooldownMs = 450;
      sim.hitFlashMs = 240;
      sim.shakeTrauma = Math.min(1, sim.shakeTrauma + 0.65);
      addFloatingText(sim, nx, ny, `${PENALTY_HIT_PERSON} PERSON`, '#EF4444');
      events.push({ type: 'hit_person', pointsDelta: PENALTY_HIT_PERSON });

      // Move startled passenger to a new safe road tile so road isn't permanently jammed
      const hitPax = sim.passengers[paxIdx];
      const obstacleKeys = new Set(sim.obstacles.map((o) => `${o.x},${o.y}`));
      const occupied = getOccupiedKeys(sim);
      occupied.add(`${nx},${ny}`);
      const relocated = spawnSinglePassenger(
        sim.grid,
        occupied,
        obstacleKeys,
        hitPax.id,
        rng,
        { x: sim.taxi.x, y: sim.taxi.y }
      );
      if (relocated) {
        sim.passengers[paxIdx] = relocated;
      }
    }
    return false;
  }

  // Check obstacle collision (tree or box)
  const hitObs = sim.obstacles.find((o) => o.x === nx && o.y === ny);
  if (hitObs) {
    if (sim.taxi.hitCooldownMs <= 0) {
      const penalty = PENALTY_HIT_OBSTACLE[sim.taxi.color];
      sim.score += penalty;
      sim.collisions += 1;
      sim.taxi.hitCooldownMs = 400;
      sim.hitFlashMs = 200;
      sim.shakeTrauma = Math.min(1, sim.shakeTrauma + 0.45);
      addFloatingText(
        sim,
        nx,
        ny,
        `${penalty} ${hitObs.kind === 'tree' ? 'TREE' : 'BOX'}`,
        '#F97316'
      );
      events.push({ type: 'hit_obstacle', pointsDelta: penalty });
    }
    return false;
  }

  // Check NPC car collision
  const hitCar = sim.npcCars.find((c) => c.x === nx && c.y === ny);
  if (hitCar) {
    if (sim.taxi.hitCooldownMs <= 0 && hitCar.hitCooldownMs <= 0) {
      const penalty = PENALTY_HIT_CAR[sim.taxi.color];
      sim.score += penalty;
      sim.collisions += 1;
      sim.taxi.hitCooldownMs = 450;
      hitCar.hitCooldownMs = 600;
      sim.hitFlashMs = 220;
      sim.shakeTrauma = Math.min(1, sim.shakeTrauma + 0.55);
      addFloatingText(sim, nx, ny, `${penalty} CAR`, '#EF4444');
      events.push({ type: 'hit_car', pointsDelta: penalty });
    }
    return false;
  }

  // Valid move!
  const prevX = sim.taxi.x;
  const prevY = sim.taxi.y;
  sim.taxi.prevX = prevX;
  sim.taxi.prevY = prevY;
  sim.taxi.x = nx;
  sim.taxi.y = ny;
  sim.taxi.moveProgress = 0;
  sim.taxi.moveTimerMs = TAXI_STEP_INTERVAL_MS[sim.taxi.color];

  checkOvertakes(sim, prevX, prevY, nx, ny, dir, events);
  return true;
}

function stepNpcCar(
  sim: GameSimulation,
  car: NpcCar,
  events: SimEvent[],
  rng: () => number
): void {
  const obstacleKeys = new Set(sim.obstacles.map((o) => `${o.x},${o.y}`));
  const passengerKeys = new Set(sim.passengers.map((p) => `${p.x},${p.y}`));
  const otherCarKeys = new Set(
    sim.npcCars.filter((c) => c.id !== car.id).map((c) => `${c.x},${c.y}`)
  );

  const canEnter = (x: number, y: number): boolean => {
    if (!isInBounds(x, y)) return false;
    if (sim.grid[y][x] === 1) return false;
    const key = `${x},${y}`;
    if (obstacleKeys.has(key)) return false;
    if (passengerKeys.has(key)) return false;
    if (otherCarKeys.has(key)) return false;
    return true;
  };

  const opposite: Record<Direction, Direction> = {
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left',
  };

  // NPC cars keep moving continuously and never stop:
  // Prefer straight, then turns, avoiding driving onto a stationary taxi if another road exists.
  const validDirs = ALL_DIRECTIONS.filter((d) => {
    const { dx, dy } = DIR_VECTORS[d];
    const nx = car.x + dx;
    const ny = car.y + dy;
    if (!canEnter(nx, ny)) return false;
    return !(nx === sim.taxi.x && ny === sim.taxi.y);
  });

  if (validDirs.length === 0) {
    // Only consider taxi tile or reverse if completely boxed in
    const fallbackDirs = ALL_DIRECTIONS.filter((d) => {
      const { dx, dy } = DIR_VECTORS[d];
      return canEnter(car.x + dx, car.y + dy);
    });
    if (fallbackDirs.length === 0) return;
    validDirs.push(...fallbackDirs);
  }

  let chosenDir: Direction;
  const nonReverse = validDirs.filter((d) => d !== opposite[car.dir]);
  const pool = nonReverse.length > 0 ? nonReverse : validDirs;

  // 65% chance to continue straight if possible, else pick a turn at intersection
  if (pool.includes(car.dir) && rng() < 0.65) {
    chosenDir = car.dir;
  } else {
    chosenDir = pool[Math.floor(rng() * pool.length)];
  }

  const { dx, dy } = DIR_VECTORS[chosenDir];
  const nx = car.x + dx;
  const ny = car.y + dy;

  // If NPC car drives into the player's taxi tile -> car collision!
  if (nx === sim.taxi.x && ny === sim.taxi.y) {
    if (car.hitCooldownMs <= 0 && sim.taxi.hitCooldownMs <= 0) {
      const penalty = PENALTY_HIT_CAR[sim.taxi.color];
      sim.score += penalty;
      sim.collisions += 1;
      sim.taxi.hitCooldownMs = 500;
      car.hitCooldownMs = 600;
      sim.hitFlashMs = 220;
      sim.shakeTrauma = Math.min(1, sim.shakeTrauma + 0.55);
      addFloatingText(sim, nx, ny, `${penalty} CAR`, '#EF4444');
      events.push({ type: 'hit_car', pointsDelta: penalty });
    }
    // Turn around instead of overlapping taxi
    car.dir = opposite[chosenDir];
    return;
  }

  car.prevX = car.x;
  car.prevY = car.y;
  car.x = nx;
  car.y = ny;
  car.dir = chosenDir;
}

export function directionBetween(from: GridPos, to: GridPos): Direction | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 1 && dy === 0) return 'right';
  if (dx === -1 && dy === 0) return 'left';
  if (dx === 0 && dy === 1) return 'down';
  if (dx === 0 && dy === -1) return 'up';
  return null;
}

/**
 * Advances simulation by clamped `dtSec` (<= 0.05s).
 * Returns whether the 3-minute shift has ended and any events triggered.
 */
export function stepSimulation(
  sim: GameSimulation,
  dtSec: number,
  heldDir: Direction | null,
  options: { countDownTimer?: boolean } = { countDownTimer: true },
  rng: () => number = Math.random
): { shiftEnded: boolean; events: SimEvent[] } {
  const clampedDtSec = Math.min(Math.max(dtSec, 0), 0.05);
  const dtMs = clampedDtSec * 1000;
  const events: SimEvent[] = [];

  // Timer countdown
  if (options.countDownTimer !== false) {
    sim.timeRemainingSec = Math.max(0, sim.timeRemainingSec - clampedDtSec);
  }

  // Visual timers & cooldowns
  sim.hitFlashMs = Math.max(0, sim.hitFlashMs - dtMs);
  sim.shakeTrauma = Math.max(0, sim.shakeTrauma - clampedDtSec * 2.2);
  sim.taxi.hitCooldownMs = Math.max(0, sim.taxi.hitCooldownMs - dtMs);
  sim.taxi.moveTimerMs = Math.max(0, sim.taxi.moveTimerMs - dtMs);

  const stepInterval = TAXI_STEP_INTERVAL_MS[sim.taxi.color];
  sim.taxi.moveProgress = Math.min(1, sim.taxi.moveProgress + dtMs / stepInterval);

  if (sim.statusBannerMs > 0) {
    sim.statusBannerMs = Math.max(0, sim.statusBannerMs - dtMs);
    if (sim.statusBannerMs === 0) {
      sim.statusBanner = null;
    }
  }

  // Floating text updates
  for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
    sim.floatingTexts[i].elapsedMs += dtMs;
    if (sim.floatingTexts[i].elapsedMs >= sim.floatingTexts[i].durationMs) {
      sim.floatingTexts.splice(i, 1);
    }
  }

  // Update NPC cars (they never stop moving!)
  for (const car of sim.npcCars) {
    car.overtakeCooldownMs = Math.max(0, car.overtakeCooldownMs - dtMs);
    car.hitCooldownMs = Math.max(0, car.hitCooldownMs - dtMs);
    car.moveTimerMs += dtMs;
    if (car.moveTimerMs >= sim.npcStepIntervalMs) {
      car.moveTimerMs -= sim.npcStepIntervalMs;
      stepNpcCar(sim, car, events, rng);
    }
  }

  // Player or Auto-Mode taxi movement
  if (sim.autoMode && options.countDownTimer !== false) {
    if (sim.taxi.moveTimerMs <= 0 || sim.autoPath.length === 0) {
      const autoPlan = computeAutoPath(sim);
      sim.autoPath = autoPlan.path;

      if (autoPlan.action === 'pickup' || autoPlan.action === 'dropoff') {
        handleSpaceAction(sim, events, rng);
        sim.autoPath = [];
      } else if (autoPlan.path.length > 0 && sim.taxi.moveTimerMs <= 0) {
        const nextStep = autoPlan.path[0];
        const carInFront = sim.npcCars.some(
          (c) => c.x === nextStep.x && c.y === nextStep.y
        );
        if (!carInFront) {
          const dir = directionBetween({ x: sim.taxi.x, y: sim.taxi.y }, nextStep);
          if (dir) {
            attemptTaxiStep(sim, dir, events, rng);
          }
        }
      }
    }
  } else {
    sim.autoPath = [];
    if (heldDir && sim.taxi.moveTimerMs <= 0 && options.countDownTimer !== false) {
      attemptTaxiStep(sim, heldDir, events, rng);
    }
  }

  return {
    shiftEnded: options.countDownTimer !== false && sim.timeRemainingSec <= 0,
    events,
  };
}

export function didPlayerWin(score: number): boolean {
  return score >= WIN_SCORE_TARGET;
}

export function extractHudState(sim: GameSimulation): HudState {
  const adjacentPassenger =
    !sim.onboard &&
    sim.passengers.some(
      (p) => Math.abs(p.x - sim.taxi.x) + Math.abs(p.y - sim.taxi.y) <= 1
    );
  const atDestination =
    sim.onboard !== null &&
    sim.taxi.x === sim.onboard.destX &&
    sim.taxi.y === sim.onboard.destY;

  const npcSpeedLevel = 1 + Math.floor(sim.passengersDropped / 2);

  return {
    score: sim.score,
    timeRemainingSec: Math.ceil(sim.timeRemainingSec),
    passengersDropped: sim.passengersDropped,
    overtakes: sim.overtakes,
    taxiColor: sim.taxi.color,
    hasPassenger: sim.onboard !== null,
    adjacentPassenger,
    atDestination,
    autoMode: sim.autoMode,
    npcCarCount: sim.npcCars.length,
    npcSpeedLevel,
    targetReached: sim.score >= WIN_SCORE_TARGET,
    statusBanner: sim.statusBanner,
  };
}
