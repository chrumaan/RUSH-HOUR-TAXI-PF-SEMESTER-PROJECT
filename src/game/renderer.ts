import { GRID_SIZE } from './constants';
import type { Direction, GameSimulation } from './types';

function dirToAngle(dir: Direction): number {
  switch (dir) {
    case 'right':
      return 0;
    case 'down':
      return Math.PI / 2;
    case 'left':
      return Math.PI;
    case 'up':
      return -Math.PI / 2;
  }
}

function drawTree(ctx: CanvasRenderingContext2D, cx: number, cy: number, cell: number) {
  const r = cell * 0.32;
  // Trunk
  ctx.fillStyle = '#78350F';
  ctx.fillRect(cx - cell * 0.06, cy + cell * 0.08, cell * 0.12, cell * 0.28);

  // Outer foliage silhouette
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.arc(cx, cy - cell * 0.06, r, 0, Math.PI * 2);
  ctx.fill();

  // Inner canopy highlight
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.arc(cx - r * 0.22, cy - cell * 0.12, r * 0.58, 0, Math.PI * 2);
  ctx.fill();
}

function drawBox(ctx: CanvasRenderingContext2D, cx: number, cy: number, cell: number) {
  const s = cell * 0.62;
  const x = cx - s / 2;
  const y = cy - s / 2;

  ctx.fillStyle = '#D97706';
  ctx.fillRect(x, y, s, s);

  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(x + 2, y + 2, s - 4, s - 4);

  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = Math.max(1.2, cell * 0.05);
  ctx.strokeRect(x, y, s, s);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + s, y + s);
  ctx.moveTo(x + s, y);
  ctx.lineTo(x, y + s);
  ctx.stroke();
}

function drawStickPassenger(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cell: number,
  shirtColor: string,
  adjacentToTaxi: boolean,
  timeMs: number
) {
  const wave = Math.sin(timeMs * 0.008) * cell * 0.06;

  // Highlight ring if taxi is right next to this passenger
  if (adjacentToTaxi) {
    const pulse = 0.5 + 0.5 * Math.sin(timeMs * 0.01);
    ctx.strokeStyle = `rgba(16, 185, 129, ${0.55 + pulse * 0.45})`;
    ctx.lineWidth = Math.max(2, cell * 0.08);
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.44, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + cell * 0.34, cell * 0.18, cell * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = Math.max(1.8, cell * 0.065);
  ctx.lineCap = 'round';

  // Head
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(cx, cy - cell * 0.24, cell * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Torso
  ctx.strokeStyle = shirtColor;
  ctx.lineWidth = Math.max(2.2, cell * 0.085);
  ctx.beginPath();
  ctx.moveTo(cx, cy - cell * 0.13);
  ctx.lineTo(cx, cy + cell * 0.12);
  ctx.stroke();

  // Arms (one raised waving for taxi)
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = Math.max(1.6, cell * 0.06);
  ctx.beginPath();
  ctx.moveTo(cx - cell * 0.18, cy - cell * 0.02 + wave);
  ctx.lineTo(cx, cy - cell * 0.08);
  ctx.lineTo(cx + cell * 0.18, cy - cell * 0.22 - wave);
  ctx.stroke();

  // Legs
  ctx.beginPath();
  ctx.moveTo(cx, cy + cell * 0.12);
  ctx.lineTo(cx - cell * 0.12, cy + cell * 0.32);
  ctx.moveTo(cx, cy + cell * 0.12);
  ctx.lineTo(cx + cell * 0.12, cy + cell * 0.32);
  ctx.stroke();
}

function drawCar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cell: number,
  dir: Direction,
  bodyColor: string,
  isTaxi: boolean,
  hasPassenger: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(dirToAngle(dir));

  const w = cell * 0.72;
  const h = cell * 0.46;

  // Drop shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 1.5, -h / 2 + 2, w, h, cell * 0.1);
  ctx.fill();

  // Two/Four dark wheels (rectangle + circles silhouette)
  const wheelR = cell * 0.085;
  ctx.fillStyle = '#0F172A';
  const wheelOffsets = [
    [-w * 0.27, -h * 0.52],
    [w * 0.27, -h * 0.52],
    [-w * 0.27, h * 0.52],
    [w * 0.27, h * 0.52],
  ];
  for (const [wx, wy] of wheelOffsets) {
    ctx.beginPath();
    ctx.arc(wx, wy, wheelR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Car rectangle chassis
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = Math.max(1.4, cell * 0.05);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, cell * 0.09);
  ctx.fill();
  ctx.stroke();

  // Windshield (front right in local coords)
  ctx.fillStyle = '#BAE6FD';
  ctx.beginPath();
  ctx.roundRect(w * 0.08, -h * 0.34, w * 0.22, h * 0.68, cell * 0.03);
  ctx.fill();

  // Rear window
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(-w * 0.36, -h * 0.3, w * 0.14, h * 0.6, cell * 0.02);
  ctx.fill();

  // Headlights
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(w * 0.45, -h * 0.34, w * 0.06, h * 0.18);
  ctx.fillRect(w * 0.45, h * 0.16, w * 0.06, h * 0.18);

  // Taxi roof checkered sign
  if (isTaxi) {
    ctx.fillStyle = hasPassenger ? '#10B981' : '#0F172A';
    ctx.fillRect(-w * 0.14, -h * 0.26, w * 0.18, h * 0.52);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-w * 0.11, -h * 0.18, w * 0.06, h * 0.16);
    ctx.fillRect(-w * 0.05, 0, w * 0.06, h * 0.16);
  }

  ctx.restore();
}

let cachedGridRef: unknown = null;
let cachedCanvasSize = 0;
let cachedBgCanvas: HTMLCanvasElement | null = null;

function getStaticBoardLayer(
  sim: GameSimulation,
  canvasSize: number
): HTMLCanvasElement {
  if (
    cachedBgCanvas &&
    cachedGridRef === sim.grid &&
    cachedCanvasSize === canvasSize
  ) {
    return cachedBgCanvas;
  }

  const offscreen =
    cachedBgCanvas ?? document.createElement('canvas');
  offscreen.width = canvasSize;
  offscreen.height = canvasSize;
  const bctx = offscreen.getContext('2d');

  if (bctx) {
    const cell = canvasSize / GRID_SIZE;

    // Base white road surface (matches specification: roads in white)
    bctx.fillStyle = '#FFFFFF';
    bctx.fillRect(0, 0, canvasSize, canvasSize);

    // Subtle road grid lines
    bctx.strokeStyle = '#CBD5E1';
    bctx.lineWidth = 1;
    bctx.beginPath();
    for (let i = 0; i <= GRID_SIZE; i++) {
      const pos = Math.round(i * cell) + 0.5;
      bctx.moveTo(pos, 0);
      bctx.lineTo(pos, canvasSize);
      bctx.moveTo(0, pos);
      bctx.lineTo(canvasSize, pos);
    }
    bctx.stroke();

    // Black buildings (matches specification: buildings in black)
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (sim.grid[y][x] === 1) {
          const bx = x * cell;
          const by = y * cell;
          bctx.fillStyle = '#0B0D12';
          bctx.fillRect(bx, by, cell + 0.4, cell + 0.4);

          bctx.fillStyle = '#181C24';
          bctx.fillRect(bx + cell * 0.12, by + cell * 0.12, cell * 0.76, cell * 0.76);
        }
      }
    }
  }

  cachedGridRef = sim.grid;
  cachedCanvasSize = canvasSize;
  cachedBgCanvas = offscreen;
  return offscreen;
}

export function renderSimulation(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  canvasSize: number,
  timeMs: number
) {
  const cell = canvasSize / GRID_SIZE;

  ctx.save();

  // Camera shake on impact
  if (sim.shakeTrauma > 0) {
    const mag = sim.shakeTrauma * sim.shakeTrauma * cell * 0.35;
    const ox = Math.sin(timeMs * 0.09) * mag;
    const oy = Math.cos(timeMs * 0.11) * mag;
    ctx.translate(ox, oy);
  }

  // Blit cached static 20x20 white roads + grid + black buildings
  const bgLayer = getStaticBoardLayer(sim, canvasSize);
  ctx.drawImage(bgLayer, 0, 0, canvasSize, canvasSize);

  // Desired destination highlight in GREEN once passenger is picked up
  if (sim.onboard) {
    const dx = sim.onboard.destX * cell;
    const dy = sim.onboard.destY * cell;
    const pulse = 0.5 + 0.5 * Math.sin(timeMs * 0.008);

    ctx.fillStyle = `rgba(16, 185, 129, ${0.32 + pulse * 0.25})`;
    ctx.fillRect(dx + 1, dy + 1, cell - 2, cell - 2);

    ctx.strokeStyle = '#059669';
    ctx.lineWidth = Math.max(2, cell * 0.09);
    ctx.strokeRect(dx + 2, dy + 2, cell - 4, cell - 4);

    // Target beacon inside green destination
    ctx.fillStyle = '#047857';
    ctx.beginPath();
    ctx.arc(dx + cell / 2, dy + cell / 2, cell * (0.16 + pulse * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }

  // Auto-Mode shortest path visualization
  if (sim.autoMode && sim.autoPath.length > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.72)';
    ctx.lineWidth = Math.max(2.5, cell * 0.12);
    ctx.setLineDash([cell * 0.18, cell * 0.14]);
    ctx.beginPath();
    ctx.moveTo((sim.taxi.x + 0.5) * cell, (sim.taxi.y + 0.5) * cell);
    for (const step of sim.autoPath) {
      ctx.lineTo((step.x + 0.5) * cell, (step.y + 0.5) * cell);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Obstacles (trees and boxes)
  for (const obs of sim.obstacles) {
    const cx = (obs.x + 0.5) * cell;
    const cy = (obs.y + 0.5) * cell;
    if (obs.kind === 'tree') {
      drawTree(ctx, cx, cy, cell);
    } else {
      drawBox(ctx, cx, cy, cell);
    }
  }

  // Waiting passengers (stick figures)
  for (const pax of sim.passengers) {
    const adjacent =
      !sim.onboard &&
      Math.abs(pax.x - sim.taxi.x) + Math.abs(pax.y - sim.taxi.y) <= 1;
    drawStickPassenger(
      ctx,
      (pax.x + 0.5) * cell,
      (pax.y + 0.5) * cell,
      cell,
      pax.shirtColor,
      adjacent,
      timeMs
    );
  }

  // Moving NPC cars (non-red, non-yellow)
  for (const car of sim.npcCars) {
    const t = Math.min(1, car.moveTimerMs / Math.max(1, sim.npcStepIntervalMs));
    const ix = car.prevX + (car.x - car.prevX) * t;
    const iy = car.prevY + (car.y - car.prevY) * t;
    drawCar(
      ctx,
      (ix + 0.5) * cell,
      (iy + 0.5) * cell,
      cell,
      car.dir,
      car.color,
      false,
      false
    );
  }

  // Player Taxi (Yellow or Red)
  const tTaxi = sim.taxi.moveProgress;
  const tx = sim.taxi.prevX + (sim.taxi.x - sim.taxi.prevX) * tTaxi;
  const ty = sim.taxi.prevY + (sim.taxi.y - sim.taxi.prevY) * tTaxi;
  const taxiHex = sim.taxi.color === 'yellow' ? '#FACC15' : '#EF4444';

  drawCar(
    ctx,
    (tx + 0.5) * cell,
    (ty + 0.5) * cell,
    cell,
    sim.taxi.dir,
    taxiHex,
    true,
    sim.onboard !== null
  );

  // Brief hit flash overlay
  if (sim.hitFlashMs > 0) {
    const alpha = (sim.hitFlashMs / 240) * 0.28;
    ctx.fillStyle = `rgba(239, 68, 68, ${alpha})`;
    ctx.fillRect(0, 0, canvasSize, canvasSize);
  }

  // Floating score delta texts
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(11, Math.round(cell * 0.4))}px "JetBrains Mono", monospace`;

  for (const ft of sim.floatingTexts) {
    const progress = ft.elapsedMs / ft.durationMs;
    const alpha = Math.max(0, 1 - progress);
    const fx = (ft.x + 0.5) * cell;
    const fy = (ft.y + 0.25) * cell - progress * cell * 0.9;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0F172A';
    ctx.strokeText(ft.text, fx, fy);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, fx, fy);
    ctx.restore();
  }

  ctx.restore();
}
