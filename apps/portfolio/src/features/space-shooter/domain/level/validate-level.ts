import { countBy, isNil } from 'lodash-es';

import { BOSSES } from '../bosses/bosses';
import { MOUNTS } from '../content/mounts';
import { STRUCTURES } from '../content/structures';
import { isTuningValid } from '../content/weapon';
import { footprintOf } from './footprint';
import type { GroundPlacement, LevelDefinition } from './level-definition';
import { fieldSpanAt, fieldWidthAt, themeAt, timeAtDistance } from './track';

type LevelRule =
  | 'unique-ids'
  | 'known-trigger'
  | 'trigger-cycle'
  | 'wave-shape'
  | 'within-track'
  | 'within-field'
  | 'overlap'
  | 'terrain-fit'
  | 'terrain-coverage'
  | 'boss-slot'
  | 'rescue-pods'
  | 'duration'
  | 'lives'
  | 'homing'
  | 'salvo'
  | 'drops'
  | 'charges'
  | 'weapon-tuning'
  | 'toughness'
  | 'view';

export interface LevelViolation {
  readonly rule: LevelRule;
  readonly message: string;
}

const MIN_RESCUE_PODS = 3;
const MIN_DURATION = 150;
const MAX_DURATION = 210;
const MIN_RESPAWN_INVULNERABILITY = 1;
const MAX_RESPAWN_INVULNERABILITY = 5;
const MIN_VIEW_ASPECT = 0.5;
const MAX_VIEW_ASPECT = 0.75;
const MAX_FIELD_TO_VIEW = 2;
const MINI_BOSS_SLOT = 3;
const BOSS_SLOT = 4;

type Report = (rule: LevelRule, message: string) => void;

function checkIds(level: LevelDefinition, report: Report): void {
  const ids = [
    ...level.waves.map(wave => wave.id),
    ...level.ground.flatMap(item => (isNil(item.id) ? [] : [item.id])),
  ];
  for (const [id, count] of Object.entries(countBy(ids))) {
    if (count > 1) {
      report('unique-ids', `id ${id} is used ${count} times`);
    }
  }
}

function checkTriggers(level: LevelDefinition, report: Report): void {
  const known = new Set([
    ...level.waves.map(wave => wave.id),
    ...level.ground.flatMap(item => item.id ?? []),
  ]);
  const parentOf = new Map<string, string>();
  for (const wave of level.waves) {
    if (!('after' in wave.trigger)) {
      continue;
    }
    if (!known.has(wave.trigger.after)) {
      report('known-trigger', `wave ${wave.id} waits for unknown ${wave.trigger.after}`);
    }
    parentOf.set(wave.id, wave.trigger.after);
  }
  for (const start of parentOf.keys()) {
    const seen = new Set([start]);
    for (let current = parentOf.get(start); !isNil(current); current = parentOf.get(current)) {
      if (seen.has(current)) {
        report('trigger-cycle', `wave ${start} waits on itself through ${current}`);
        break;
      }
      seen.add(current);
    }
  }
}

function checkTuning(level: LevelDefinition, report: Report): void {
  const weapons = [
    ...level.waves.flatMap(wave => wave.weapons ?? []),
    ...level.ground.flatMap(item => (item.kind === 'turret' ? (item.weapons ?? []) : [])),
  ];
  for (const weapon of weapons) {
    if (!isNil(weapon.tuning) && !isTuningValid(weapon.tuning)) {
      report('weapon-tuning', `a ${weapon.pattern} gun has a non-positive damage, speed or homing`);
    }
  }
}

function checkWaves(level: LevelDefinition, report: Report): void {
  checkTuning(level, report);
  for (const wave of level.waves) {
    if (wave.count < 1) {
      report('wave-shape', `wave ${wave.id} has no ships`);
    }
    for (const carrier of wave.carriers ?? []) {
      if (carrier < 0 || carrier >= wave.count) {
        report('wave-shape', `wave ${wave.id} has no ship #${carrier}`);
      }
    }
    if (wave.formation.type === 'chain' && wave.formation.spacing <= 0) {
      report('wave-shape', `wave ${wave.id} chain spacing`);
    }
    if ('at' in wave.trigger && (wave.trigger.at < 0 || wave.trigger.at > level.track.length)) {
      report('within-track', `wave ${wave.id} starts outside the track`);
    }
  }
}

function placedObjects(
  level: LevelDefinition
): readonly { readonly at: number; readonly x: number; readonly name: string }[] {
  return [
    ...level.ground.map(item => ({ at: item.at, x: item.x, name: item.id ?? item.kind })),
    ...level.pickups.map(item => ({ at: item.at, x: item.x, name: item.pickup })),
  ];
}

function checkPlacement(level: LevelDefinition, report: Report): void {
  for (const item of placedObjects(level)) {
    if (item.at < 0 || item.at > level.track.length) {
      report('within-track', `${item.name} at ${item.at} is off the track`);
    }
  }
  for (const item of level.ground) {
    const [left, right] = fieldSpanAt(level.field, item.at);
    const radius = footprintOf(item);
    if (item.x - radius < left || item.x + radius > right) {
      report('within-field', `${item.kind} at ${item.at} sticks out of the world`);
    }
  }
  level.ground.forEach((first, index) => {
    for (const second of level.ground.slice(index + 1)) {
      const distance = Math.hypot(first.x - second.x, first.at - second.at);
      if (distance < footprintOf(first) + footprintOf(second)) {
        report('overlap', `${first.kind} at ${first.at} overlaps ${second.kind} at ${second.at}`);
      }
    }
  });
}

function allowedThemes(item: GroundPlacement): readonly string[] | undefined {
  if (item.kind === 'turret') {
    return MOUNTS[item.mount].themes;
  }
  if (item.kind === 'structure') {
    return STRUCTURES[item.structure].themes;
  }
  return undefined;
}

function checkTerrain(level: LevelDefinition, report: Report): void {
  level.terrain.forEach((segment, index) => {
    const expectedFrom = index === 0 ? 0 : level.terrain[index - 1].to;
    if (segment.from !== expectedFrom || segment.to <= segment.from) {
      report('terrain-coverage', `segment ${index} leaves a gap`);
    }
  });
  if (level.terrain.at(-1)?.to !== level.track.length) {
    report('terrain-coverage', 'terrain does not reach the track end');
  }
  for (const item of level.ground) {
    const themes = allowedThemes(item);
    const theme = themeAt(level.terrain, item.at);
    if (!isNil(themes) && !isNil(theme) && !themes.includes(theme)) {
      report('terrain-fit', `${item.kind} at ${item.at} does not fit ${theme}`);
    }
  }
}

function checkCampaignShape(level: LevelDefinition, report: Report): void {
  const tier = isNil(level.boss) ? undefined : BOSSES[level.boss.boss].tier;
  if (level.slot === MINI_BOSS_SLOT && tier !== 'mini-boss') {
    report('boss-slot', 'slot 3 ends with a mini-boss');
  }
  if (level.slot === BOSS_SLOT && tier !== 'boss') {
    report('boss-slot', 'slot 4 ends with the sector boss');
  }
  if (!isNil(level.boss) && level.boss.at >= level.track.length) {
    report('boss-slot', 'the boss arrives after the track ends');
  }
  if (!isNil(level.boss) && level.boss.outroSeconds < 0) {
    report('boss-slot', `the boss outro lasts ${level.boss.outroSeconds} s`);
  }
  const pods = level.ground.filter(item => item.kind === 'rescue-pod').length;
  if (level.practice !== true && pods < MIN_RESCUE_PODS) {
    report('rescue-pods', `${pods} rescue pods, at least ${MIN_RESCUE_PODS} needed`);
  }
  const duration = timeAtDistance(level.track, level.track.length);
  if (duration < MIN_DURATION || duration > MAX_DURATION) {
    report('duration', `the track takes ${Math.round(duration)} s`);
  }
  if (!isNil(level.toughness) && level.toughness <= 0) {
    report('toughness', `toughness ${level.toughness} leaves enemies no health`);
  }
  if (level.lives < 1) {
    report('lives', 'a level needs at least one life');
  }
  if (
    level.respawnInvulnerability < MIN_RESPAWN_INVULNERABILITY ||
    level.respawnInvulnerability > MAX_RESPAWN_INVULNERABILITY
  ) {
    report('lives', `respawn invulnerability ${level.respawnInvulnerability} s`);
  }
  if (level.homingSeconds <= 0) {
    report('homing', `homing missiles home for ${level.homingSeconds} s`);
  }
  for (const [special, count] of Object.entries(level.specialCharges)) {
    if (!Number.isInteger(count) || count < 0) {
      report('charges', `the level hands out ${count} ${special} charges`);
    }
  }
  if (level.specialDropChance < 0 || level.specialDropChance > 1) {
    report('drops', `special drop chance ${level.specialDropChance} is not a probability`);
  }
  if (!Number.isInteger(level.salvoMissiles) || level.salvoMissiles < 1) {
    report('salvo', `the missiles special launches ${level.salvoMissiles} missiles`);
  }
}

function checkView(level: LevelDefinition, report: Report): void {
  const aspect = level.view.width / level.view.height;
  if (aspect < MIN_VIEW_ASPECT || aspect > MAX_VIEW_ASPECT) {
    report('view', `window aspect ${aspect.toFixed(2)}`);
  }
  const widths = [
    level.field.width,
    ...(level.field.widthChanges ?? []).map(change => change.width),
  ];
  if (Math.min(...widths) < level.view.width) {
    report('view', 'the world is narrower than the window');
  }
  if (level.field.width > MAX_FIELD_TO_VIEW * level.view.width) {
    report('view', 'the world is wider than two windows');
  }
  if (fieldWidthAt(level.field, 0) <= 0) {
    report('view', 'the world has no width');
  }
}

export function validateLevel(level: LevelDefinition): readonly LevelViolation[] {
  const violations: LevelViolation[] = [];
  const report: Report = (rule, message) => {
    violations.push({ rule, message: `${level.id}: ${message}` });
  };
  checkIds(level, report);
  checkTriggers(level, report);
  checkWaves(level, report);
  checkPlacement(level, report);
  checkTerrain(level, report);
  checkCampaignShape(level, report);
  checkView(level, report);
  return violations;
}
