import { isNil } from 'lodash-es';

import {
  borerCore,
  borerFlankLeft,
  borerFlankRight,
  borerMortar,
  borerRailgun,
  drillHead,
} from './rigs/borer';
import {
  boomGun,
  chameleonCore,
  chameleonFighter,
  chameleonFortress,
  hunter,
  launcher,
  plate,
  ram,
  ramLeft,
  ramRight,
} from './rigs/boss-cores';
import { pod, wing } from './rigs/boss-parts';
import { citadelKeep, citadelWallLeft, citadelWallRight, empGun, laserTower } from './rigs/citadel';
import { cloaker, flagshipCore, frigate, interceptor, twinFrigate, twinsLink } from './rigs/fleet';
import {
  chip,
  cryo,
  frostCannon,
  frostGuard,
  generator,
  icebergCore,
  icebreakerHull,
  iceSlab,
  shardling,
} from './rigs/ice';
import { bulb, hornet, motherBloom, motherBud, rootHiveCore, sporer, stalker } from './rigs/jungle';
import { ashMote, golemCore, golemFist, magmaCrab, salamander, volcanoCore } from './rigs/lava';
import { mite, rocketeer, skimmer } from './rigs/mars';
import { bomber, hopper, lander } from './rigs/moon';
import { jelly, motherJelly, sower, spark, tentacle } from './rigs/nebula';
import { iskra } from './rigs/player';
import type { CraftRig } from './rigs/rig';
import { chopper, gunship } from './rigs/rotorcraft';
import { armadillo, carrier, diver, drone, fanner, gunner, miner, shadow } from './rigs/ships';
import {
  drillArm,
  foremanCore,
  harvesterCore,
  hauler,
  medic,
  sawArm,
  welder,
} from './rigs/station';
import {
  claw,
  devourerCore,
  devourerMaw,
  echo,
  phantom,
  prismPart,
  singularity,
  wardenCore,
} from './rigs/void';

import {
  cinder,
  dustMoth,
  fighter,
  gnat,
  mote,
  probe,
  rivet,
  snowflake,
  swift,
  wisp,
} from './rigs/flocks';
import {
  corvette,
  crane,
  duneSkiff,
  frostLancer,
  lancer,
  manta,
  mantis,
  raider,
  scorcher,
  wraith,
} from './rigs/strikers';

const RIGS: Readonly<Record<string, CraftRig>> = {
  swift,
  'dust-moth': dustMoth,
  wisp,
  probe,
  snowflake,
  rivet,
  cinder,
  gnat,
  fighter,
  mote,
  raider,
  'dune-skiff': duneSkiff,
  manta,
  lancer,
  'frost-lancer': frostLancer,
  crane,
  scorcher,
  mantis,
  corvette,
  wraith,
  drone,
  gunner,
  fanner,
  diver,
  shadow,
  miner,
  armadillo,
  carrier,
  chopper,
  gunship,
  'player:iskra': iskra,
  skimmer,
  rocketeer,
  mite,
  jelly,
  spark,
  sower,
  lander,
  bomber,
  hopper,
  shardling,
  chip,
  cryo,
  'frost-guard': frostGuard,
  hauler,
  welder,
  medic,
  salamander,
  'ash-mote': ashMote,
  'magma-crab': magmaCrab,
  hornet,
  sporer,
  stalker,
  interceptor,
  frigate,
  cloaker,
  phantom,
  singularity,
  echo,
  'boss-core:warden': wardenCore,
  'boss-core:devourer': devourerCore,
  'boss-core:devourer-maw': devourerMaw,
  'boss-core:twins': twinsLink,
  'boss-core:flagship': flagshipCore,
  'boss-part:twin-left': twinFrigate,
  'boss-part:twin-right': twinFrigate,
  'boss-core:root-hive': rootHiveCore,
  'boss-core:mother-bud': motherBud,
  'boss-core:mother-bloom': motherBloom,
  'boss-core:golem': golemCore,
  'boss-core:volcano': volcanoCore,
  'boss-core:foreman': foremanCore,
  'boss-core:harvester': harvesterCore,
  'boss-core:iceberg': icebergCore,
  'boss-core:icebreaker': icebreakerHull,
  'boss-core:mother-jelly': motherJelly,
  'boss-core:citadel': citadelKeep,
  'boss-part:wall-left': citadelWallLeft,
  'boss-part:wall-right': citadelWallRight,
  'boss-core:ram': ram,
  'boss-core:hunter': hunter,
  'boss-core:chameleon-fighter': chameleonFighter,
  'boss-core:chameleon-fortress': chameleonFortress,
  'boss-core:chameleon-core': chameleonCore,
  'boss-core:borer': borerCore,
  'boss-part:hull-left': ramLeft,
  'boss-part:hull-right': ramRight,
  'boss-part:flank-left': borerFlankLeft,
  'boss-part:flank-right': borerFlankRight,
  'boss-part:drill': drillHead,
  'boss-part:mortar-left': borerMortar,
  'boss-part:mortar-right': borerMortar,
  'boss-part:railgun-left': borerRailgun,
  'boss-part:railgun-right': borerRailgun,
};

/** Boss parts named by a prefix and a number share one rig. */
const PART_FAMILIES: readonly (readonly [prefix: string, rig: CraftRig])[] = [
  ['boss-part:wing', wing],
  ['boss-part:plate', plate],
  ['boss-part:gun', boomGun],
  ['boss-part:launcher', launcher],
  ['boss-part:tentacle', tentacle],
  ['boss-part:tower', laserTower],
  ['boss-part:empgun', empGun],
  ['boss-part:slab', iceSlab],
  ['boss-part:generator', generator],
  ['boss-part:cannon', frostCannon],
  ['boss-part:arm', drillArm],
  ['boss-part:saw', sawArm],
  ['boss-part:fist', golemFist],
  ['boss-part:bulb', bulb],
  ['boss-part:battery', borerRailgun],
  ['boss-part:prism', prismPart],
  ['boss-part:claw', claw],
  ['boss-part:emitter', laserTower],
  ['boss-part:coil', empGun],
  ['boss-part:', pod],
];

/** The rig of an enemy look; boss parts are told apart by their part id. */
export function rigOf(look: string): CraftRig {
  const named = RIGS[look];
  if (!isNil(named)) {
    return named;
  }
  const family = PART_FAMILIES.find(([prefix]) => look.startsWith(prefix));
  return isNil(family) ? drone : family[1];
}
