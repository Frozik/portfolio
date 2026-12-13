import { countBy, isNil } from 'lodash-es';

import { isTuningValid } from '../content/weapon';
import { type BossMove, type BossSpec, moveDuration } from './boss-definition';

type BossRule =
  | 'single-core'
  | 'unique-parts'
  | 'known-parts'
  | 'phase-thresholds'
  | 'program-not-empty'
  | 'positive-durations'
  | 'detach-once'
  | 'part-phases'
  | 'weapon-tuning';

export interface BossViolation {
  readonly rule: BossRule;
  readonly message: string;
}

function referencedParts(boss: BossSpec): readonly string[] {
  return [
    ...boss.parts.flatMap(part => part.shieldedBy ?? []),
    ...boss.parts.flatMap(part => (isNil(part.covers) ? [] : [part.covers])),
    ...boss.phases.flatMap(phase => [
      ...phase.weapons.map(weapon => weapon.part),
      ...phase.actions.flatMap(action => (action.kind === 'detach' ? action.parts : [])),
    ]),
  ];
}

function programs(boss: BossSpec): readonly (readonly BossMove[])[] {
  return boss.phases.flatMap(phase => [
    phase.program,
    ...phase.actions.flatMap(action => (action.kind === 'detach' ? [action.program] : [])),
  ]);
}

function thresholdsDescendToZero(boss: BossSpec): boolean {
  const thresholds = boss.phases.map(phase => phase.untilHp);
  const descending = thresholds.every(
    (value, index) => index === 0 || value < thresholds[index - 1]
  );
  return (
    descending && thresholds.at(-1) === 0 && thresholds.every(value => value >= 0 && value < 1)
  );
}

export function validateBoss(boss: BossSpec): readonly BossViolation[] {
  const violations: BossViolation[] = [];
  const report = (rule: BossRule, message: string): void => {
    violations.push({ rule, message });
  };
  const partIds = new Set(boss.parts.map(part => part.id));
  const cores = boss.parts.filter(part => part.role === 'core');

  if (cores.length !== 1) {
    report('single-core', `expected one core, found ${cores.length}`);
  }
  for (const [id, count] of Object.entries(countBy(boss.parts, part => part.id))) {
    if (count > 1) {
      report('unique-parts', `part ${id} is declared ${count} times`);
    }
  }
  for (const id of referencedParts(boss)) {
    if (!partIds.has(id)) {
      report('known-parts', `unknown part ${id}`);
    }
  }
  if (!thresholdsDescendToZero(boss)) {
    report('phase-thresholds', 'phase thresholds must fall strictly and end at 0');
  }
  for (const program of programs(boss)) {
    if (program.length === 0) {
      report('program-not-empty', 'a phase or detach program has no moves');
    }
    for (const move of program) {
      if (moveDuration(move) <= 0) {
        report('positive-durations', `a ${move.kind} move lasts ${moveDuration(move)} s`);
      }
    }
  }
  const detached = boss.phases.flatMap(phase =>
    phase.actions.flatMap(action => (action.kind === 'detach' ? action.parts : []))
  );
  for (const [id, count] of Object.entries(countBy(detached))) {
    if (count > 1) {
      report('detach-once', `part ${id} detaches ${count} times`);
    }
  }
  for (const core of cores) {
    if (detached.includes(core.id)) {
      report('detach-once', 'the core cannot detach');
    }
  }

  const weapons = boss.phases.flatMap(phase => [
    ...phase.weapons.map(item => item.weapon),
    ...phase.actions.flatMap(action => (action.kind === 'detach' ? action.weapons : [])),
  ]);
  for (const weapon of weapons) {
    if (!isNil(weapon.tuning) && !isTuningValid(weapon.tuning)) {
      report('weapon-tuning', `a ${weapon.pattern} gun has a non-positive damage, speed or homing`);
    }
  }
  for (const part of boss.parts) {
    const phases = [part.deploysIn, part.shedIn].filter(phase => !isNil(phase));
    if (phases.some(phase => phase < 1 || phase >= boss.phases.length)) {
      report('part-phases', `part ${part.id} deploys or sheds outside the boss's phases`);
    }
    if (part.role === 'core' && phases.length > 0) {
      report('part-phases', 'the core is always there');
    }
  }

  return violations;
}
