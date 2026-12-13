export const FRONT_WEAPONS = ['impulse', 'fan', 'beam', 'plasma', 'vortex'] as const;

export type FrontWeaponKind = (typeof FRONT_WEAPONS)[number];

export const MAX_WEAPON_LEVEL = 11;

/** One shot of the starter impulse gun: the weakest hit in the game. */
export const IMPULSE_DAMAGE = 1;
