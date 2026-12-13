const PICKUPS = [
  'credit-bronze',
  'credit-silver',
  'credit-gold',
  'boost',
  'barrier-cell',
  'charge:shield',
  'charge:missiles',
  'charge:ring',
  'magnet',
  'tech-fragment',
  'blueprint',
] as const;

export type PickupId = (typeof PICKUPS)[number];
