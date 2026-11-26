import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRID_SIZE,
  INITIAL_NPC_CARS,
  MAX_PASSENGERS,
  MIN_PASSENGERS,
  NPC_CAR_COLORS,
  TARGET_BUILDING_COUNT,
  TARGET_ROAD_COUNT,
} from './constants';
import {
  areAllCornersAndRoadsReachable,
  generateCityBoard,
  spawnInitialNpcCars,
  spawnInitialPassengers,
  spawnObstacles,
} from './boardGenerator';

test('generated 20x20 board has exact 35% buildings and 65% roads with all 4 corners reachable', () => {
  for (let seed = 1; seed <= 15; seed++) {
    let s = seed * 9301 + 49297;
    const rng = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };

    const grid = generateCityBoard(rng);
    assert.equal(grid.length, GRID_SIZE);

    let buildings = 0;
    let roads = 0;
    for (let y = 0; y < GRID_SIZE; y++) {
      assert.equal(grid[y].length, GRID_SIZE);
      for (let x = 0; x < GRID_SIZE; x++) {
        if (grid[y][x] === 1) buildings++;
        else roads++;
      }
    }

    assert.equal(buildings, TARGET_BUILDING_COUNT);
    assert.equal(roads, TARGET_ROAD_COUNT);
    assert.equal(grid[0][0], 0);
    assert.equal(grid[0][GRID_SIZE - 1], 0);
    assert.equal(grid[GRID_SIZE - 1][0], 0);
    assert.equal(grid[GRID_SIZE - 1][GRID_SIZE - 1], 0);
    assert.equal(areAllCornersAndRoadsReachable(grid), true);
  }
});

test('spawns valid obstacles, 3-5 passengers, and non-red/non-yellow NPC cars', () => {
  const grid = generateCityBoard();
  const obstacles = spawnObstacles(grid);
  const passengers = spawnInitialPassengers(grid, obstacles);
  const cars = spawnInitialNpcCars(grid, obstacles, passengers, INITIAL_NPC_CARS);

  assert.ok(obstacles.length > 0);
  assert.ok(passengers.length >= MIN_PASSENGERS && passengers.length <= MAX_PASSENGERS);
  assert.equal(cars.length, INITIAL_NPC_CARS);

  for (const car of cars) {
    assert.ok(NPC_CAR_COLORS.includes(car.color));
    assert.notEqual(car.color.toLowerCase(), '#ff0000');
    assert.notEqual(car.color.toLowerCase(), '#ffff00');
    assert.equal(grid[car.y][car.x], 0);
  }

  for (const pax of passengers) {
    assert.equal(grid[pax.y][pax.x], 0);
    assert.equal(obstacles.some((o) => o.x === pax.x && o.y === pax.y), false);
    assert.equal(cars.some((c) => c.x === pax.x && c.y === pax.y), false);
  }
});
