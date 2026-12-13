const MUSIC_THEMES = [
  'sector-1',
  'sector-2',
  'sector-3',
  'sector-4',
  'sector-5',
  'sector-6',
  'sector-7',
  'sector-8',
  'sector-9',
  'sector-10',
  'mini-boss',
  'boss',
  'secret',
] as const;

export type MusicId = (typeof MUSIC_THEMES)[number];
