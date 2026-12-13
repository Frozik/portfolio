import type { BossSpec } from './boss-definition';
import { CHAMELEON } from './chameleon';
import { CITADEL } from './citadel';
import { DEVOURER } from './devourer';
import { DUST_BORER } from './dust-borer';
import { FLAGSHIP } from './flagship';
import { FOREMAN } from './foreman';
import { FOREST_MOTHER } from './forest-mother';
import { GOLEM } from './golem';
import { HARVESTER } from './harvester';
import { HIVE } from './hive';
import { HUNTER } from './hunter';
import { ICEBERG } from './iceberg';
import { ICEBREAKER } from './icebreaker';
import { MOTHER_JELLY } from './mother-jelly';
import { RAM } from './ram';
import { ROOT_HIVE } from './root-hive';
import { SENTINEL } from './sentinel';
import { TWINS } from './twins';
import { VOLCANO } from './volcano';
import { WARDEN } from './warden';

export const BOSSES = {
  hive: HIVE,
  sentinel: SENTINEL,
  ram: RAM,
  hunter: HUNTER,
  chameleon: CHAMELEON,
  'dust-borer': DUST_BORER,
  'mother-jelly': MOTHER_JELLY,
  citadel: CITADEL,
  iceberg: ICEBERG,
  icebreaker: ICEBREAKER,
  foreman: FOREMAN,
  harvester: HARVESTER,
  golem: GOLEM,
  volcano: VOLCANO,
  'root-hive': ROOT_HIVE,
  'forest-mother': FOREST_MOTHER,
  twins: TWINS,
  flagship: FLAGSHIP,
  warden: WARDEN,
  devourer: DEVOURER,
} as const satisfies Record<string, BossSpec>;

export type BossId = keyof typeof BOSSES;
