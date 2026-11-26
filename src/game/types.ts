export type CellType = 0 | 1; // 0 = road (white), 1 = building (black)

export type TaxiColor = 'yellow' | 'red';
export type TaxiChoice = TaxiColor | 'random';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface GridPos {
  x: number;
  y: number;
}

export type ObstacleKind = 'tree' | 'box';

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  kind: ObstacleKind;
}

export interface WaitingPassenger {
  id: string;
  x: number;
  y: number;
  shirtColor: string;
}

export interface OnboardPassenger {
  id: string;
  pickupX: number;
  pickupY: number;
  destX: number;
  destY: number;
  shirtColor: string;
}

export interface NpcCar {
  id: string;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  dir: Direction;
  color: string;
  moveTimerMs: number;
  overtakeCooldownMs: number;
  hitCooldownMs: number;
}

export interface TaxiEntity {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  dir: Direction;
  color: TaxiColor;
  moveTimerMs: number;
  moveProgress: number; // 0..1 interpolation for smooth rendering
  hitCooldownMs: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  elapsedMs: number;
  durationMs: number;
}

export interface HighScoreEntry {
  name: string;
  score: number;
  taxiColor: TaxiColor;
  drops: number;
  date: string;
}

export interface GameSimulation {
  grid: CellType[][]; // 20x20
  taxi: TaxiEntity;
  passengers: WaitingPassenger[];
  onboard: OnboardPassenger | null;
  obstacles: Obstacle[];
  npcCars: NpcCar[];
  score: number;
  passengersDropped: number;
  overtakes: number;
  collisions: number;
  timeRemainingSec: number;
  npcStepIntervalMs: number;
  autoMode: boolean;
  autoPath: GridPos[];
  floatingTexts: FloatingText[];
  hitFlashMs: number;
  shakeTrauma: number;
  statusBanner: string | null;
  statusBannerMs: number;
  nextEntityId: number;
}

export interface GameSnapshot {
  playerName: string;
  taxiColor: TaxiColor;
  score: number;
  passengersDropped: number;
  overtakes: number;
  collisions: number;
  won: boolean;
  timeRemainingSec: number;
  rank: number | null;
}

export interface HudState {
  score: number;
  timeRemainingSec: number;
  passengersDropped: number;
  overtakes: number;
  taxiColor: TaxiColor;
  hasPassenger: boolean;
  adjacentPassenger: boolean;
  atDestination: boolean;
  autoMode: boolean;
  npcCarCount: number;
  npcSpeedLevel: number;
  targetReached: boolean;
  statusBanner: string | null;
}
