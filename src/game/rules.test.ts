import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_NPC_STEP_INTERVAL_MS,
  PENALTY_HIT_CAR,
  PENALTY_HIT_OBSTACLE,
  PENALTY_HIT_PERSON,
  SCORE_DROPOFF,
  TAXI_STEP_INTERVAL_MS,
} from './constants';
import { findShortestPath } from './pathfinding';
import {
  attemptTaxiStep,
  createInitialSimulation,
  didPlayerWin,
  handleSpaceAction,
  stepSimulation,
} from './rules';
import type { CellType } from './types';

function makeOpenGrid(): CellType[][] {
  return Array.from({ length: 20 }, () => Array<CellType>(20).fill(0));
}

test('yellow taxi is faster than red taxi and starts at top-left (0,0)', () => {
  assert.ok(TAXI_STEP_INTERVAL_MS.yellow < TAXI_STEP_INTERVAL_MS.red);
  const sim = createInitialSimulation('yellow');
  assert.equal(sim.taxi.x, 0);
  assert.equal(sim.taxi.y, 0);
});

test('collision penalties match Red vs Yellow taxi matrix and -5 for person', () => {
  const redSim = createInitialSimulation('red');
  redSim.grid = makeOpenGrid();
  redSim.obstacles = [{ id: 'o1', x: 1, y: 0, kind: 'tree' }];
  redSim.passengers = [{ id: 'p1', x: 0, y: 1, shirtColor: '#1D4ED8' }];
  redSim.npcCars = [
    {
      id: 'c1',
      x: 2,
      y: 0,
      prevX: 2,
      prevY: 0,
      dir: 'right',
      color: '#2563EB',
      moveTimerMs: 0,
      overtakeCooldownMs: 0,
      hitCooldownMs: 0,
    },
  ];

  attemptTaxiStep(redSim, 'right');
  assert.equal(redSim.score, PENALTY_HIT_OBSTACLE.red); // -2

  redSim.taxi.hitCooldownMs = 0;
  attemptTaxiStep(redSim, 'down');
  assert.equal(redSim.score, PENALTY_HIT_OBSTACLE.red + PENALTY_HIT_PERSON); // -2 + -5 = -7

  // Yellow taxi hitting obstacle (-4) and car (-2)
  const yellowSim = createInitialSimulation('yellow');
  yellowSim.grid = makeOpenGrid();
  yellowSim.obstacles = [{ id: 'o1', x: 1, y: 0, kind: 'box' }];
  yellowSim.passengers = [];
  yellowSim.npcCars = [
    {
      id: 'c1',
      x: 0,
      y: 1,
      prevX: 0,
      prevY: 1,
      dir: 'down',
      color: '#16A34A',
      moveTimerMs: 0,
      overtakeCooldownMs: 0,
      hitCooldownMs: 0,
    },
  ];

  attemptTaxiStep(yellowSim, 'right');
  assert.equal(yellowSim.score, PENALTY_HIT_OBSTACLE.yellow); // -4

  yellowSim.taxi.hitCooldownMs = 0;
  attemptTaxiStep(yellowSim, 'down');
  assert.equal(yellowSim.score, PENALTY_HIT_OBSTACLE.yellow + PENALTY_HIT_CAR.yellow); // -6
});

test('pickup next to passenger, disallow early dropoff, +10 on destination, and ramp every 2 drops', () => {
  const sim = createInitialSimulation('yellow');
  sim.grid = makeOpenGrid();
  sim.obstacles = [];
  sim.npcCars = [];
  sim.passengers = [
    { id: 'p1', x: 1, y: 0, shirtColor: '#1D4ED8' },
    { id: 'p2', x: 5, y: 5, shirtColor: '#1D4ED8' },
    { id: 'p3', x: 8, y: 8, shirtColor: '#1D4ED8' },
  ];

  // Adjacent at (0,0) -> Space picks up p1
  const picked = handleSpaceAction(sim);
  assert.equal(picked, true);
  assert.ok(sim.onboard !== null);
  assert.notEqual(
    `${sim.onboard.destX},${sim.onboard.destY}`,
    `${sim.onboard.pickupX},${sim.onboard.pickupY}`
  );

  // Attempting dropoff away from destination fails
  const earlyDrop = handleSpaceAction(sim);
  assert.equal(earlyDrop, false);
  assert.ok(sim.onboard !== null);

  // Move to green destination and drop off (+10 pts)
  sim.taxi.x = sim.onboard.destX;
  sim.taxi.y = sim.onboard.destY;
  const dropped1 = handleSpaceAction(sim);
  assert.equal(dropped1, true);
  assert.equal(sim.score, SCORE_DROPOFF);
  assert.equal(sim.passengersDropped, 1);

  // Drop 2nd passenger -> triggers +1 NPC car and faster NPC speed
  const nextPax = sim.passengers[0];
  sim.taxi.x = Math.max(0, nextPax.x - 1);
  sim.taxi.y = nextPax.y;
  handleSpaceAction(sim);
  assert.ok(sim.onboard !== null);
  sim.taxi.x = sim.onboard.destX;
  sim.taxi.y = sim.onboard.destY;
  const carsBefore = sim.npcCars.length;
  const intervalBefore = sim.npcStepIntervalMs;
  handleSpaceAction(sim);

  assert.equal(sim.passengersDropped, 2);
  assert.equal(sim.npcCars.length, carsBefore + 1);
  assert.ok(sim.npcStepIntervalMs < intervalBefore);
  assert.ok(sim.npcStepIntervalMs < INITIAL_NPC_STEP_INTERVAL_MS);
});

test('overtaking an NPC car awards +1 point without colliding', () => {
  const sim = createInitialSimulation('yellow');
  sim.grid = makeOpenGrid();
  sim.obstacles = [];
  sim.passengers = [];
  sim.npcCars = [
    {
      id: 'c1',
      x: 2,
      y: 1,
      prevX: 2,
      prevY: 1,
      dir: 'right',
      color: '#2563EB',
      moveTimerMs: 0,
      overtakeCooldownMs: 0,
      hitCooldownMs: 0,
    },
  ];
  sim.taxi.x = 2;
  sim.taxi.y = 0;

  // Taxi drives past car at x=2,y=1 from x=2,y=0 to x=3,y=0
  attemptTaxiStep(sim, 'right');
  assert.equal(sim.overtakes, 1);
  assert.equal(sim.score, 1);
});

test('shortest path BFS avoids buildings and obstacles', () => {
  const grid = makeOpenGrid();
  // Wall at x=1, y=0..2
  grid[0][1] = 1;
  grid[1][1] = 1;
  grid[2][1] = 1;

  const path = findShortestPath(grid, { x: 0, y: 0 }, { x: 2, y: 0 }, new Set());
  assert.ok(path.length > 0);
  for (const step of path) {
    assert.equal(grid[step.y][step.x], 0);
  }
  assert.deepEqual(path[path.length - 1], { x: 2, y: 0 });
});

test('winning criteria requires 100+ points and timer counts down 3 minutes', () => {
  assert.equal(didPlayerWin(99), false);
  assert.equal(didPlayerWin(100), true);
  assert.equal(didPlayerWin(145), true);

  const sim = createInitialSimulation('red');
  sim.timeRemainingSec = 0.03;
  const res = stepSimulation(sim, 0.05, null);
  assert.equal(res.shiftEnded, true);
  assert.equal(sim.timeRemainingSec, 0);
});
