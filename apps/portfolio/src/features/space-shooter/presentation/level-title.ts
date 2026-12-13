import { isNil } from 'lodash-es';

import type { LevelDefinition, SectorNumber } from '../domain/level/level-definition';
import { spaceShooterT } from './translations';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'] as const;

/** «Sector II · Mars». */
export function sectorTitle(sector: SectorNumber): string {
  return `${spaceShooterT.sector} ${ROMAN[sector - 1]} · ${spaceShooterT.sectors[String(sector)] ?? ''}`;
}

/** A level's name: its own, or the sector and slot, with the boss's name on the boss levels. */
export function levelTitle(level: LevelDefinition): string {
  const own = spaceShooterT.levels[level.titleKey];
  if (!isNil(own)) {
    return own;
  }
  const subject = isNil(level.boss)
    ? spaceShooterT.sectors[String(level.sector)]
    : spaceShooterT.bosses[level.boss.boss];
  return `${spaceShooterT.sector} ${ROMAN[level.sector - 1]} · ${level.slot} — ${subject ?? ''}`;
}
