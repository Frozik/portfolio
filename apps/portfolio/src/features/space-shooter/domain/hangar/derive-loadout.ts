import { FRONT_WEAPONS, MAX_WEAPON_LEVEL } from './front-weapons';
import { type Loadout, MAX_SPECIAL_POWER } from './loadout';
import type { SaveData } from './save-data';

const BASE = {
  hull: 100,
  barrier: 25,
  speed: 230,
  magnet: 50,
} as const;
const PER_LEVEL = { hull: 25, barrier: 12, speed: 18, magnet: 14 } as const;
const SHIELD_SECONDS = { base: 2, perPower: 0.6 } as const;
const MISSILE_DAMAGE = { base: 14, perPower: 5 } as const;
const RING_SHOTS = { base: 16, perPower: 4 } as const;

export function deriveLoadout(save: SaveData): Loadout {
  const { modules, specials } = save;
  const chargesOf = (owned: { readonly power: number; readonly capacity: number }): number =>
    owned.power > 0 ? owned.capacity : 0;
  return {
    hull: BASE.hull + PER_LEVEL.hull * modules.hull,
    barrier: BASE.barrier + PER_LEVEL.barrier * modules.barrier,
    speed: BASE.speed + PER_LEVEL.speed * modules.engine,
    magnetRadius: BASE.magnet + PER_LEVEL.magnet * modules.magnet,
    front: { kind: save.equipped, level: save.weapons[save.equipped] ?? 1 },
    arsenal: FRONT_WEAPONS.flatMap(kind => {
      const level = save.weapons[kind] ?? 0;
      return level > 0 ? [{ kind, level }] : [];
    }),
    charges: {
      shield: chargesOf(specials.shield),
      missiles: chargesOf(specials.missiles),
      ring: chargesOf(specials.ring),
    },
    ...specialStrength(specials.shield.power, specials.missiles.power, specials.ring.power),
  };
}

function specialStrength(
  shield: number,
  missiles: number,
  ring: number
): Pick<Loadout, 'shieldDuration' | 'missileDamage' | 'ringShots'> {
  return {
    shieldDuration: SHIELD_SECONDS.base + SHIELD_SECONDS.perPower * Math.max(shield - 1, 0),
    missileDamage: MISSILE_DAMAGE.base + MISSILE_DAMAGE.perPower * Math.max(missiles - 1, 0),
    ringShots: RING_SHOTS.base + RING_SHOTS.perPower * Math.max(ring - 1, 0),
  };
}

/** The same ship carrying every front weapon and every special at their top levels. */
export function fullyArmed(loadout: Loadout): Loadout {
  return {
    ...loadout,
    front: { kind: loadout.front.kind, level: MAX_WEAPON_LEVEL },
    arsenal: FRONT_WEAPONS.map(kind => ({ kind, level: MAX_WEAPON_LEVEL })),
    ...specialStrength(MAX_SPECIAL_POWER, MAX_SPECIAL_POWER, MAX_SPECIAL_POWER),
  };
}
