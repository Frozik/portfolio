import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import type { BossId } from '../bosses/bosses';
import { CHAMELEON } from '../bosses/chameleon';
import { getLevel } from '../campaign/campaign';
import { PROJECTILES } from '../content/projectiles';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { coreOf, isPartPresent, isPartVulnerable } from './boss';
import { createWorld } from './create-world';
import { beamAngle, shotDamage } from './enemy-shots';
import { stepWorld } from './step';
import { collectTargets, hurt } from './targets';
import type { BossState, World } from './world';

const TICK = 1 / 60;
const idle = { moveX: 0, moveY: 0, special: undefined } as const;

function worldWithBoss(boss: BossId): { world: World; boss: BossState } {
  const base = getLevel('S1-L3');
  const level = { ...base, waves: [], ground: [], boss: { boss, at: 5800, outroSeconds: 5 } };
  const world = createWorld(level, deriveLoadout(NEW_PILOT));
  world.scroll = 5800;
  tick(world, TICK);
  if (isNil(world.boss)) {
    throw new Error('the boss did not arrive');
  }
  return { world, boss: world.boss };
}

function tick(world: World, seconds: number): void {
  for (let step = 0; step < Math.round(seconds / TICK); step++) {
    world.player.invulnerable = 1e9;
    stepWorld(world, idle, TICK);
  }
}

function core(boss: BossState): NonNullable<ReturnType<typeof coreOf>> {
  const found = coreOf(boss);
  if (isNil(found)) {
    throw new Error('the boss has no core');
  }
  return found;
}

function enterPhase(world: World, boss: BossState, phase: number): void {
  const share = boss.spec.phases[phase - 1].untilHp;
  core(boss).hp = core(boss).maxHp * share;
  tick(world, TICK);
  expect(boss.phase).toBe(phase);
  boss.invulnerable = 0;
}

describe('the Ram', () => {
  it('fires a beam out of the moving gun, not from where the gun stood when it opened fire', () => {
    const { world, boss } = worldWithBoss('ram');
    const gun = core(boss);
    world.enemyBeams.push({
      owner: { kind: 'boss-part', partId: gun.partId },
      muzzleX: 4,
      muzzleY: 20,
      scarTimer: 0,
      tint: 'laser',
      x: gun.x + 4,
      y: gun.y + 20,
      angle: 0,
      sweep: 0,
      width: 10,
      damagePerSecond: 0,
      telegraph: 5,
      duration: 5,
      age: 0,
    });
    const startX = gun.x;
    const startY = gun.y;
    tick(world, 2);
    expect(Math.hypot(gun.x - startX, gun.y - startY)).toBeGreaterThan(1);
    expect(world.enemyBeams[0]).toMatchObject({ x: gun.x + 4, y: gun.y + 20 });
  });

  it('raises its shield for a ram, letting a third of each hit through', () => {
    const { world, boss } = worldWithBoss('ram');
    enterPhase(world, boss, 1);
    const dealt = (): number => {
      const target = collectTargets(world).find(candidate => candidate.body === core(boss));
      if (isNil(target)) {
        throw new Error('the core cannot be hit');
      }
      const before = core(boss).hp;
      hurt(world, target, 20, false);
      return before - core(boss).hp;
    };
    expect(boss.motion.pose().shielded).toBe(false);
    const open = dealt();
    for (let step = 0; step < 8 * 60 && !boss.motion.pose().shielded; step++) {
      tick(world, TICK);
    }
    expect(boss.motion.pose().shielded).toBe(true);
    expect(dealt()).toBeCloseTo(open * 0.35);
  });

  it('keeps its nose on the player while it sweeps across the top', () => {
    const { world, boss } = worldWithBoss('ram');
    world.player.x = boss.x + 150;
    tick(world, 3);
    const { heading } = boss.motion.pose();
    const toPlayer = -Math.atan2(world.player.x - boss.x, world.player.y - boss.y);
    expect(
      Math.abs(Math.atan2(Math.sin(heading - toPlayer), Math.cos(heading - toPlayer)))
    ).toBeLessThan(0.15);
  });

  it('still faces the player in the breath after a ram', () => {
    const { world, boss } = worldWithBoss('ram');
    enterPhase(world, boss, 1);
    let rammed = false;
    let calmFor = 0;
    let checks = 0;
    for (let step = 0; step < 8 * 60; step++) {
      tick(world, TICK);
      const { shielded, heading } = boss.motion.pose();
      rammed ||= shielded;
      calmFor = rammed && !shielded ? calmFor + TICK : 0;
      if (calmFor > 0.5) {
        const toPlayer = -Math.atan2(world.player.x - boss.x, world.player.y - boss.y);
        const off = Math.atan2(Math.sin(heading - toPlayer), Math.cos(heading - toPlayer));
        expect(Math.abs(off)).toBeLessThan(0.3);
        checks += 1;
      }
    }
    expect(checks).toBeGreaterThan(0);
  });

  it('splits its hull to bare two launchers that fire a rocket each', () => {
    const { world, boss } = worldWithBoss('ram');
    enterPhase(world, boss, 1);
    const hull = () => boss.parts.find(part => part.partId === 'hull-right');
    const restingX = () => (hull()?.x ?? 0) - boss.x;
    let widest = 0;
    let rockets = 0;
    for (let step = 0; step < 12 * 60 && rockets < 2; step++) {
      world.enemyShots = [];
      tick(world, TICK);
      widest = Math.max(widest, boss.motion.pose().split);
      rockets += world.enemyShots.filter(shot => shot.projectile === 'rocket').length;
      if (rockets > 0) {
        expect(
          world.enemyShots.every(shot => shot.projectile !== 'rocket' || shot.homingSeconds === 10)
        ).toBe(true);
      }
    }
    expect(widest).toBeGreaterThan(10);
    expect(rockets).toBe(2);
    expect(Math.abs(restingX())).toBeGreaterThan(0);
  });

  it('keeps a hull section shut once the launcher under it is destroyed', () => {
    const { world, boss } = worldWithBoss('ram');
    enterPhase(world, boss, 1);
    const part = (id: string) => boss.parts.find(candidate => candidate.partId === id);
    const launcher = part('launcher-left');
    if (!isNil(launcher)) {
      launcher.alive = false;
    }
    let leftOut = 0;
    let rightOut = 0;
    for (let step = 0; step < 12 * 60; step++) {
      tick(world, TICK);
      const reach = (id: string) => {
        const section = part(id);
        return isNil(section) ? 0 : Math.hypot(section.x - boss.x, section.y - boss.y);
      };
      leftOut = Math.max(leftOut, reach('hull-left'));
      rightOut = Math.max(rightOut, reach('hull-right'));
    }
    expect(rightOut).toBeGreaterThan(leftOut + 10);
  });

  it('skips splitting once both launchers are destroyed', () => {
    const { world, boss } = worldWithBoss('ram');
    enterPhase(world, boss, 1);
    for (const part of boss.parts) {
      if (part.inside) {
        part.alive = false;
      }
    }
    let widest = 0;
    for (let step = 0; step < 12 * 60; step++) {
      tick(world, TICK);
      widest = Math.max(widest, boss.motion.pose().split);
    }
    expect(widest).toBe(0);
  });

  it('never lets its hull sections be hurt', () => {
    const { world, boss } = worldWithBoss('ram');
    const hull = boss.parts.filter(part => part.role === 'hull');
    expect(hull.some(part => isPartVulnerable(world, boss, part))).toBe(false);
  });

  it('sheds its front plates as the last phase begins', () => {
    const { world, boss } = worldWithBoss('ram');
    const plates = () => boss.parts.filter(part => part.role === 'armor' && part.alive);
    expect(plates()).toHaveLength(3);
    enterPhase(world, boss, 1);
    enterPhase(world, boss, 2);
    expect(plates()).toHaveLength(0);
  });
});

describe('the Hunter', () => {
  it('hits twice as hard as the catalogue gun it carries', () => {
    const { world } = worldWithBoss('hunter');
    let fired: (typeof world.enemyShots)[number] | undefined;
    for (let step = 0; step < 6 * 60 && isNil(fired); step++) {
      world.enemyShots = [];
      tick(world, TICK);
      fired = world.enemyShots.find(shot => shot.projectile === 'clot');
    }
    if (isNil(fired)) {
      throw new Error('the Hunter never fired');
    }
    expect(shotDamage(fired)).toBe(PROJECTILES.clot.damage * 2);
  });

  it('fires its own energy clots and nothing else', () => {
    const { world } = worldWithBoss('hunter');
    const fired = new Set<string>();
    let clots = 0;
    for (let step = 0; step < 6 * 60; step++) {
      world.enemyShots = [];
      world.air = [];
      world.ground = [];
      tick(world, TICK);
      for (const shot of world.enemyShots) {
        fired.add(shot.projectile);
      }
      clots += world.enemyShots.filter(shot => shot.projectile === 'clot').length;
    }
    expect([...fired]).toEqual(['clot']);
    expect(clots).toBeGreaterThanOrEqual(3);
  });

  it.each([0, 1])('sends lensing waves three in a row, each its own front, in phase %i', phase => {
    const { world, boss } = worldWithBoss('hunter');
    if (phase > 0) {
      enterPhase(world, boss, phase);
    }
    for (let step = 0; step < 10 * 60 && world.enemyWaves.length === 0; step++) {
      tick(world, TICK);
    }
    tick(world, 1.5);
    const volley = world.enemyWaves.map(wave => wave.radius).toSorted((a, b) => b - a);
    expect(volley).toHaveLength(3);
    expect(volley[0] - volley[1]).toBeGreaterThanOrEqual(40);
    expect(volley[1] - volley[2]).toBeGreaterThanOrEqual(40);
  });

  it('cannot be hit while warped out and comes out beside the player', () => {
    const { world, boss } = worldWithBoss('hunter');
    let sawGone = false;
    for (let step = 0; step < 8 * 60; step++) {
      tick(world, TICK);
      if (boss.motion.pose().visibility === 0) {
        sawGone = true;
        expect(collectTargets(world).some(target => target.body === core(boss))).toBe(false);
        expect(world.enemyShots).toHaveLength(0);
      }
      world.enemyShots = [];
      world.air = [];
      world.ground = [];
      if (sawGone && boss.motion.pose().visibility === 1) {
        break;
      }
    }
    expect(sawGone).toBe(true);
    expect(Math.abs(boss.y - world.player.y)).toBeLessThan(200);
  });
});

describe('a boss whose phase begins above the window', () => {
  it('comes down into it even when its first move keeps its height', () => {
    const { world, boss } = worldWithBoss('harvester');
    enterPhase(world, boss, 1);
    enterPhase(world, boss, 2);
    tick(world, 2);
    expect(boss.y).toBeGreaterThan(0);
  });
});

describe('a boss shadowing the player', () => {
  it('comes into the window even when its phase began above it', () => {
    const { world, boss } = worldWithBoss('chameleon');
    enterPhase(world, boss, 1);
    enterPhase(world, boss, 2);
    tick(world, 3);
    expect(boss.y).toBeGreaterThan(0);
    const wings = world.air.filter(unit => unit.look.startsWith('boss-part:wing'));
    expect(wings.every(unit => unit.y > 0)).toBe(true);
  });
});

describe('the Chameleon', () => {
  it('hides for a good part of the fight, all but invisible', () => {
    const { world, boss } = worldWithBoss('chameleon');
    tick(world, 2);
    let hidden = 0;
    let total = 0;
    let deepest = 0;
    for (let step = 0; step < 25 * 60; step++) {
      tick(world, TICK);
      boss.invulnerable = 0;
      core(boss).hp = core(boss).maxHp;
      total += 1;
      hidden += boss.camouflage > 0.5 ? 1 : 0;
      deepest = Math.max(deepest, boss.camouflage);
    }
    expect(deepest).toBeGreaterThan(0.9);
    expect(hidden / total).toBeGreaterThan(0.3);
  });

  it.each([0, 1, 2, 3])('never goes more than four seconds without a volley in phase %i', phase => {
    const { world, boss } = worldWithBoss('chameleon');
    tick(world, 2);
    for (let next = 1; next <= phase; next++) {
      enterPhase(world, boss, next);
    }
    const share = core(boss).hp / core(boss).maxHp;
    let last = world.time;
    let longest = 0;
    for (let step = 0; step < 40 * 60; step++) {
      const before = world.enemyShots.length + world.enemyBeams.length;
      tick(world, TICK);
      core(boss).hp = core(boss).maxHp * share;
      if (world.enemyShots.length + world.enemyBeams.length > before) {
        longest = Math.max(longest, world.time - last);
        last = world.time;
      }
      world.enemyShots = [];
    }
    expect(longest).toBeLessThanOrEqual(4);
  });

  it('holds its fire while hidden and shows itself before every volley', () => {
    const { world, boss } = worldWithBoss('chameleon');
    let volleys = 0;
    let fromHiding = 0;
    for (let step = 0; step < 30 * 60; step++) {
      const before = world.enemyShots.length;
      tick(world, TICK);
      core(boss).hp = core(boss).maxHp;
      if (world.enemyShots.length > before) {
        volleys += 1;
        fromHiding += boss.camouflage > 0.2 ? 1 : 0;
      }
      world.enemyShots = [];
    }
    expect(volleys).toBeGreaterThan(5);
    expect(fromHiding).toBe(0);
  });

  it('shows again at once when it darts off', () => {
    const { world, boss } = worldWithBoss('chameleon');
    for (let step = 0; step < 20 * 60 && boss.camouflage < 0.8; step++) {
      tick(world, TICK);
      core(boss).hp = core(boss).maxHp;
    }
    expect(boss.camouflage).toBeGreaterThan(0.8);
    for (let step = 0; step < 10 * 60 && boss.motion.pose().camouflaged; step++) {
      tick(world, TICK);
      core(boss).hp = core(boss).maxHp;
    }
    tick(world, 0.5);
    expect(boss.camouflage).toBeLessThan(0.2);
  });

  it('fires amber shards that crack into splinters in flight', () => {
    const { world } = worldWithBoss('chameleon');
    const seen = new Set<string>();
    for (let step = 0; step < 6 * 60; step++) {
      world.air = [];
      world.ground = [];
      tick(world, TICK);
      for (const shot of world.enemyShots) {
        seen.add(shot.projectile);
      }
    }
    expect([...seen].sort()).toEqual(['shard', 'splinter']);
  });

  it('slides lasers out of its flanks in its third phase, and they shield the core', () => {
    const { world, boss } = worldWithBoss('chameleon');
    const lasers = () => boss.parts.filter(part => part.partId.startsWith('laser-'));
    const reach = () => Math.abs(lasers()[0].x - core(boss).x);
    expect(lasers().some(part => isPartPresent(boss, part))).toBe(false);
    for (const wing of boss.parts.filter(part => part.partId.startsWith('wing-'))) {
      wing.alive = false;
    }
    enterPhase(world, boss, 1);
    expect(isPartVulnerable(world, boss, core(boss))).toBe(true);
    enterPhase(world, boss, 2);
    tick(world, TICK);
    const tucked = reach();
    tick(world, 2);
    expect(reach()).toBeGreaterThan(tucked * 2);
    expect(lasers().every(part => isPartPresent(boss, part))).toBe(true);
    expect(isPartVulnerable(world, boss, core(boss))).toBe(false);
  });

  it('sweeps each laser only on its own side, down to straight down, so the beams never cross', () => {
    const { world, boss } = worldWithBoss('chameleon');
    enterPhase(world, boss, 1);
    enterPhase(world, boss, 2);
    const reach = { 'laser-left': [0, 0], 'laser-right': [0, 0] };
    for (let step = 0; step < 20 * 60; step++) {
      tick(world, TICK);
      core(boss).hp = core(boss).maxHp * 0.3;
      for (const beam of world.enemyBeams) {
        if (beam.owner.kind === 'boss-part' && beam.owner.partId in reach) {
          const range = reach[beam.owner.partId as keyof typeof reach];
          const angle = beamAngle(beam);
          range[0] = Math.min(range[0], angle);
          range[1] = Math.max(range[1], angle);
        }
      }
    }
    expect(reach['laser-left'][0]).toBeLessThan(-1);
    expect(reach['laser-left'][1]).toBeLessThanOrEqual(1e-9);
    expect(reach['laser-right'][0]).toBeGreaterThanOrEqual(-1e-9);
    expect(reach['laser-right'][1]).toBeGreaterThan(1);
  });

  it('falls in four steps: wing guns two fifths, bare a tenth, lasers two fifths, bare a tenth', () => {
    const { world, boss } = worldWithBoss('chameleon');
    const share = () => core(boss).hp / core(boss).maxHp;
    const strike = (partId: string, amount: number) => {
      boss.invulnerable = 0;
      const part = boss.parts.find(candidate => candidate.partId === partId);
      const target = collectTargets(world).find(candidate => candidate.body === part);
      if (isNil(target)) {
        throw new Error(`${partId} cannot be hit`);
      }
      hurt(world, target, amount, false);
    };
    tick(world, 3);
    expect(isPartVulnerable(world, boss, core(boss))).toBe(false);
    strike('wing-left', 1e6);
    strike('wing-right', 1e6);
    expect(share()).toBeCloseTo(0.6, 6);
    tick(world, 1);
    expect(boss.phase).toBe(1);
    expect(isPartVulnerable(world, boss, core(boss))).toBe(true);
    strike('core', core(boss).maxHp * 0.1);
    tick(world, 2);
    expect(boss.phase).toBe(2);
    expect(isPartVulnerable(world, boss, core(boss))).toBe(false);
    strike('laser-left', 1e6);
    strike('laser-right', 1e6);
    expect(share()).toBeCloseTo(0.1, 6);
    tick(world, 1);
    expect(boss.phase).toBe(3);
    expect(isPartVulnerable(world, boss, core(boss))).toBe(true);
  });

  it('keeps its own hull and size through every phase, its wings on', () => {
    const { world, boss } = worldWithBoss('chameleon');
    tick(world, 2);
    const fighterScale = boss.scale;
    for (const phase of [1, 2, 3]) {
      enterPhase(world, boss, phase);
      tick(world, 3);
      expect(boss.scale).toBeCloseTo(fighterScale, 2);
    }
    expect(new Set(CHAMELEON.phases.map(phase => phase.form ?? CHAMELEON.form))).toEqual(
      new Set(['chameleon-fighter'])
    );
    expect(world.air.filter(unit => unit.look.startsWith('boss-part:wing'))).toEqual([]);
  });
});

describe('the boss’s one health', () => {
  function hit(world: World, partId: string, boss: BossState): void {
    const part = boss.parts.find(candidate => candidate.partId === partId);
    const target = collectTargets(world).find(candidate => candidate.body === part);
    if (isNil(target)) {
      throw new Error(`${partId} cannot be hit`);
    }
    hurt(world, target, 20, false);
  }

  it('wears down from hits on any of its parts, not only the core', () => {
    const { world, boss } = worldWithBoss('ram');
    const before = core(boss).hp;
    hit(world, 'plate-1', boss);
    expect(core(boss).hp).toBe(before - 20);
  });

  it('takes hull hits in full, and only a third of them through its shield', () => {
    const { world, boss } = worldWithBoss('ram');
    enterPhase(world, boss, 1);
    const calm = core(boss).hp;
    hit(world, 'hull-left', boss);
    const full = calm - core(boss).hp;
    for (let step = 0; step < 8 * 60 && !boss.motion.pose().shielded; step++) {
      tick(world, TICK);
    }
    const shielded = core(boss).hp;
    hit(world, 'hull-left', boss);
    expect(full).toBe(20);
    expect(shielded - core(boss).hp).toBeCloseTo(full * 0.35);
  });

  it('wears down from hits on a part flying on its own', () => {
    const { world, boss } = worldWithBoss('sentinel');
    enterPhase(world, boss, 1);
    tick(world, 3);
    const before = core(boss).hp;
    const wing = world.air.find(unit => unit.look.startsWith('boss-part:wing'));
    const target = collectTargets(world).find(candidate => candidate.body === wing);
    if (isNil(target)) {
      throw new Error('the wing cannot be hit');
    }
    hurt(world, target, 20, false);
    expect(core(boss).hp).toBe(before - 20);
  });
});
