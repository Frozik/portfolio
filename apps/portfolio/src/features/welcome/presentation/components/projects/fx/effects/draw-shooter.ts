import type { IFxDrawContext } from '../types';
import { pseudoRandom } from '../utils';

const STAR_COUNT = 40;
const STAR_SPEED_PX = 26;
const STAR_ALPHA = 0.35;
const STAR_RADIUS_PX = 0.9;
const STAR_SEED_X = 7;
const STAR_SEED_Y = 19;

const SHIP_Y_RATIO = 0.84;
const SHIP_SWAY_RATIO = 0.26;
const SHIP_SWAY_SPEED = 0.9;
const SHIP_HALF_WIDTH_PX = 7;
const SHIP_HEIGHT_PX = 12;
const SHIP_FILL_ALPHA = 0.9;
const FLAME_ALPHA = 0.5;
const FLAME_LENGTH_PX = 5;
const FLAME_FLICKER_SPEED = 30;

const BOLT_INTERVAL_SEC = 0.22;
const BOLT_SPEED_RATIO = 1.4;
const BOLT_LENGTH_PX = 6;
const BOLT_ALPHA = 0.85;
const BOLT_COUNT = 8;

const WAVE_SEC = 4.2;
const ENEMY_COUNT = 5;
const ENEMY_ROW_Y_RATIO = 0.24;
const ENEMY_ENTRY_SHARE = 0.18;
const ENEMY_SPREAD_RATIO = 0.16;
const ENEMY_BOB_PX = 4;
const ENEMY_SIZE_PX = 6;
const ENEMY_FILL_ALPHA = 0.15;
const ENEMY_STROKE_ALPHA = 0.75;
const FIRST_KILL_PHASE = 0.32;
const KILL_STEP_PHASE = 0.11;

const BURST_SEC = 0.35;
const BURST_RADIUS_PX = 14;
const BURST_SPARKS = 8;
const COIN_FALL_PX = 34;
const COIN_SEC = 0.9;
const COIN_RADIUS_PX = 2.4;
const COIN_ALPHA = 0.9;

function shipXAt(time: number, width: number): number {
  return width * (0.5 + SHIP_SWAY_RATIO * Math.sin(time * SHIP_SWAY_SPEED));
}

/** A shooter wave: the ship sways and fires, a row of raiders breaks up one by one and drops coins. */
export function drawShooter({
  ctx,
  width,
  height,
  time,
  accent,
  devicePixelRatio,
}: IFxDrawContext): void {
  const starTravel = time * STAR_SPEED_PX * devicePixelRatio;
  ctx.fillStyle = accent(STAR_ALPHA);
  for (let index = 0; index < STAR_COUNT; index++) {
    const depth = 0.4 + pseudoRandom(index, STAR_SEED_X + STAR_SEED_Y);
    const x = pseudoRandom(index, STAR_SEED_X) * width;
    const y = (pseudoRandom(index, STAR_SEED_Y) * height + starTravel * depth) % height;
    ctx.beginPath();
    ctx.arc(x, y, STAR_RADIUS_PX * depth * devicePixelRatio, 0, Math.PI * 2);
    ctx.fill();
  }

  const shipY = height * SHIP_Y_RATIO;
  const shipTop = shipY - (SHIP_HEIGHT_PX * devicePixelRatio) / 2;
  const boltSpeed = height * BOLT_SPEED_RATIO;
  const lastShot = Math.floor(time / BOLT_INTERVAL_SEC);
  ctx.strokeStyle = accent(BOLT_ALPHA);
  ctx.lineWidth = 1.5 * devicePixelRatio;
  for (let shot = lastShot; shot > lastShot - BOLT_COUNT; shot--) {
    const firedAt = shot * BOLT_INTERVAL_SEC;
    const y = shipTop - (time - firedAt) * boltSpeed;
    if (y < 0) {
      break;
    }
    const x = shipXAt(firedAt, width);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - BOLT_LENGTH_PX * devicePixelRatio);
    ctx.stroke();
  }

  const phase = (time / WAVE_SEC) % 1;
  const waveTime = phase * WAVE_SEC;
  const entry = Math.min(1, phase / ENEMY_ENTRY_SHARE);
  const rowY = height * ENEMY_ROW_Y_RATIO * (1 - (1 - entry) ** 2);
  const size = ENEMY_SIZE_PX * devicePixelRatio;
  for (let index = 0; index < ENEMY_COUNT; index++) {
    const order = (index * 3) % ENEMY_COUNT;
    const killPhase = FIRST_KILL_PHASE + order * KILL_STEP_PHASE;
    const x = width * (0.5 + (index - (ENEMY_COUNT - 1) / 2) * ENEMY_SPREAD_RATIO);
    const y = rowY + Math.sin(time * 2 + index) * ENEMY_BOB_PX * devicePixelRatio;
    const sinceKill = waveTime - killPhase * WAVE_SEC;
    if (sinceKill < 0) {
      ctx.fillStyle = accent(ENEMY_FILL_ALPHA);
      ctx.strokeStyle = accent(ENEMY_STROKE_ALPHA);
      ctx.lineWidth = devicePixelRatio;
      ctx.beginPath();
      ctx.moveTo(x, y + size);
      ctx.lineTo(x + size, y - size * 0.6);
      ctx.lineTo(x, y - size * 0.2);
      ctx.lineTo(x - size, y - size * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      continue;
    }
    if (sinceKill < BURST_SEC) {
      const progress = sinceKill / BURST_SEC;
      const reach = BURST_RADIUS_PX * devicePixelRatio * progress;
      ctx.strokeStyle = accent(1 - progress);
      ctx.lineWidth = devicePixelRatio;
      for (let spark = 0; spark < BURST_SPARKS; spark++) {
        const angle = (spark / BURST_SPARKS) * Math.PI * 2 + index;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * reach * 0.5, y + Math.sin(angle) * reach * 0.5);
        ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
        ctx.stroke();
      }
    }
    if (sinceKill < COIN_SEC) {
      const progress = sinceKill / COIN_SEC;
      const spin = Math.abs(Math.cos(sinceKill * 9));
      ctx.fillStyle = accent(COIN_ALPHA * (1 - progress * progress));
      ctx.beginPath();
      ctx.ellipse(
        x,
        y + COIN_FALL_PX * devicePixelRatio * progress,
        COIN_RADIUS_PX * devicePixelRatio * Math.max(0.25, spin),
        COIN_RADIUS_PX * devicePixelRatio,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  const shipX = shipXAt(time, width);
  const halfWidth = SHIP_HALF_WIDTH_PX * devicePixelRatio;
  const shipBottom = shipY + (SHIP_HEIGHT_PX * devicePixelRatio) / 2;
  const flame =
    FLAME_LENGTH_PX * devicePixelRatio * (0.7 + 0.3 * Math.sin(time * FLAME_FLICKER_SPEED));
  ctx.fillStyle = accent(FLAME_ALPHA);
  ctx.beginPath();
  ctx.moveTo(shipX - halfWidth * 0.35, shipBottom);
  ctx.lineTo(shipX, shipBottom + flame);
  ctx.lineTo(shipX + halfWidth * 0.35, shipBottom);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = accent(SHIP_FILL_ALPHA);
  ctx.beginPath();
  ctx.moveTo(shipX, shipTop);
  ctx.lineTo(shipX + halfWidth, shipBottom);
  ctx.lineTo(shipX, shipBottom - halfWidth * 0.5);
  ctx.lineTo(shipX - halfWidth, shipBottom);
  ctx.closePath();
  ctx.fill();
}
