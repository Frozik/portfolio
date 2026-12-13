import { assertNever } from '@frozik/utils/assert/assertNever';

import type { PickupId } from '../../domain/content/pickups';
import { glowFill, glowStroke, PALETTE, regularPolygon, TAU, withAlpha } from './neon';

type Coin = 'credit-bronze' | 'credit-silver' | 'credit-gold';

const COINS: Readonly<Record<Coin, readonly [color: string, radius: number]>> = {
  'credit-bronze': [PALETTE.bronze, 3.6],
  'credit-silver': [PALETTE.silver, 4.5],
  'credit-gold': [PALETTE.gold, 5.5],
};

const TOKEN_HALF = 10;
const ORANGE = PALETTE.elite;
const CYAN = '#7fe9ff';
const MAGNET_RED = '#ff5a5a';
const STEEL = '#d6dee6';

const isCoin = (pickup: PickupId): pickup is Coin => pickup in COINS;

function coin(ctx: CanvasRenderingContext2D, color: string, radius: number, time: number): void {
  ctx.scale(Math.max(0.18, Math.abs(Math.cos(time * 3))), 1);
  const gradient = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 0, 0, 0, radius);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.35, color);
  gradient.addColorStop(1, withAlpha(color, 0.5));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  glowFill(ctx, color, 8);
}

/** The dark rounded token every non-coin pickup sits on, rimmed with its colour. */
function token(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.beginPath();
  ctx.roundRect(-TOKEN_HALF, -TOKEN_HALF, TOKEN_HALF * 2, TOKEN_HALF * 2, 5);
  ctx.fillStyle = 'rgba(8,12,18,0.85)';
  ctx.fill();
  ctx.fillStyle = withAlpha(color, 0.14);
  ctx.fill();
  glowStroke(ctx, color, 1.3, 8);
}

/** A generic gun with a double chevron over it: the weapon is about to get stronger. */
function boostGlyph(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = STEEL;
  ctx.beginPath();
  ctx.roundRect(-6.5, 1.5, 6.5, 3.8, 1);
  ctx.fill();
  ctx.fillRect(-0.5, 2.3, 7.5, 2.2);
  ctx.fillRect(-5.8, 4.5, 2.4, 3.6);
  ctx.beginPath();
  ctx.moveTo(-3.8, -1.5);
  ctx.lineTo(0, -4.6);
  ctx.lineTo(3.8, -1.5);
  ctx.moveTo(-3.8, -4.8);
  ctx.lineTo(0, -7.9);
  ctx.lineTo(3.8, -4.8);
  ctx.lineJoin = 'miter';
  glowStroke(ctx, ORANGE, 1.7, 4);
}

/** An accumulator with its terminal and three lit charge bars. */
function cellGlyph(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = STEEL;
  ctx.fillRect(-2, -8, 4, 2);
  ctx.beginPath();
  ctx.roundRect(-4.5, -6.2, 9, 13.5, 1.8);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = STEEL;
  ctx.stroke();
  for (let bar = 0; bar < 3; bar++) {
    ctx.beginPath();
    ctx.rect(-2.8, 3 - bar * 3.6, 5.6, 2.4);
    ctx.fillStyle = CYAN;
    glowFill(ctx, CYAN, 4);
  }
}

/** A horseshoe magnet, red with bright steel poles, opening upwards. */
function magnetGlyph(ctx: CanvasRenderingContext2D): void {
  ctx.lineCap = 'butt';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-4.3, -2.5);
  ctx.lineTo(-4.3, 1);
  ctx.arc(0, 1, 4.3, Math.PI, 0, true);
  ctx.lineTo(4.3, -2.5);
  ctx.strokeStyle = MAGNET_RED;
  ctx.stroke();
  ctx.fillStyle = STEEL;
  ctx.fillRect(-6, -6.5, 3.4, 4);
  ctx.fillRect(2.6, -6.5, 3.4, 4);
}

function shieldGlyph(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5.5, -4.8);
  ctx.lineTo(5.5, 0);
  ctx.quadraticCurveTo(5.5, 5, 0, 7.5);
  ctx.quadraticCurveTo(-5.5, 5, -5.5, 0);
  ctx.lineTo(-5.5, -4.8);
  ctx.closePath();
  glowStroke(ctx, PALETTE.player, 1.6, 5);
}

function missilesGlyph(ctx: CanvasRenderingContext2D): void {
  for (const x of [-3, 3]) {
    ctx.fillStyle = STEEL;
    ctx.fillRect(x - 1.3, -4, 2.6, 9);
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.moveTo(x - 1.3, -4);
    ctx.lineTo(x, -7);
    ctx.lineTo(x + 1.3, -4);
    ctx.fill();
  }
}

function ringGlyph(ctx: CanvasRenderingContext2D): void {
  for (let dot = 0; dot < 8; dot++) {
    const angle = (dot / 8) * TAU;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 5.5, Math.sin(angle) * 5.5, 1.3, 0, TAU);
    ctx.fillStyle = '#a8fbff';
    glowFill(ctx, '#a8fbff', 3);
  }
}

function chipGlyph(color: string) {
  return (ctx: CanvasRenderingContext2D): void => {
    regularPolygon(ctx, 0, 0, 5, 6, Math.PI / 6);
    ctx.fillStyle = color;
    ctx.fill();
  };
}

/** The colour of a pickup's token and the glyph struck on it. */
function tokenOf(
  pickup: Exclude<PickupId, Coin>
): readonly [color: string, glyph: (ctx: CanvasRenderingContext2D) => void] {
  switch (pickup) {
    case 'boost':
      return [ORANGE, boostGlyph];
    case 'barrier-cell':
      return [CYAN, cellGlyph];
    case 'magnet':
      return [MAGNET_RED, magnetGlyph];
    case 'charge:shield':
      return [PALETTE.player, shieldGlyph];
    case 'charge:missiles':
      return ['#ffb066', missilesGlyph];
    case 'charge:ring':
      return ['#a8fbff', ringGlyph];
    case 'tech-fragment':
      return ['#4fffd8', chipGlyph('#4fffd8')];
    case 'blueprint':
      return ['#7fb0ff', chipGlyph('#7fb0ff')];
    default:
      return assertNever(pickup);
  }
}

export function drawPickup(
  ctx: CanvasRenderingContext2D,
  pickup: PickupId,
  x: number,
  y: number,
  time: number,
  fading: boolean
): void {
  if (fading && Math.sin(time * 20) < 0) {
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  if (isCoin(pickup)) {
    const [color, radius] = COINS[pickup];
    coin(ctx, color, radius, time + x);
  } else {
    const [color, glyph] = tokenOf(pickup);
    token(ctx, color);
    glyph(ctx);
  }
  ctx.restore();
}
