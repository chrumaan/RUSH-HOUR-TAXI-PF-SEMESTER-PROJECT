import type { Direction, TaxiColor } from './types';

export const GRID_SIZE = 20;
export const TOTAL_CELLS = GRID_SIZE * GRID_SIZE; // 400
export const BUILDING_RATIO = 0.35;
export const TARGET_BUILDING_COUNT = Math.round(TOTAL_CELLS * BUILDING_RATIO); // 140
export const TARGET_ROAD_COUNT = TOTAL_CELLS - TARGET_BUILDING_COUNT; // 260

export const SHIFT_DURATION_SECONDS = 180; // 3 minutes
export const WIN_SCORE_TARGET = 100;

export const MIN_PASSENGERS = 3;
export const MAX_PASSENGERS = 5;
export const INITIAL_PASSENGERS = 4;

export const INITIAL_NPC_CARS = 4;
export const INITIAL_OBSTACLES = 12;

export const TAXI_STEP_INTERVAL_MS: Record<TaxiColor, number> = {
  yellow: 95, // Yellow taxi is faster than red taxi
  red: 140,
};

export const INITIAL_NPC_STEP_INTERVAL_MS = 340;
export const MIN_NPC_STEP_INTERVAL_MS = 135;
export const NPC_SPEEDUP_PER_2_DROPS_MS = 35;

export const SCORE_DROPOFF = 10;
export const SCORE_OVERTAKE = 1;
export const PENALTY_HIT_PERSON = -5;

export const PENALTY_HIT_OBSTACLE: Record<TaxiColor, number> = {
  red: -2,
  yellow: -4,
};

export const PENALTY_HIT_CAR: Record<TaxiColor, number> = {
  red: -3,
  yellow: -2,
};

// NPC car colors strictly exclude red and yellow
export const NPC_CAR_COLORS = [
  '#2563EB', // Cobalt Blue
  '#16A34A', // Emerald Green
  '#0D9488', // Teal
  '#7C3AED', // Violet
  '#475569', // Steel Slate
];

export const PASSENGER_SHIRT_COLORS = [
  '#1D4ED8',
  '#0F766E',
  '#7E22CE',
  '#0369A1',
  '#334155',
];

export const DIR_VECTORS: Record<Direction, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

export const ALL_DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];
