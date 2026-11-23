import type { ITexts } from './texts';

/** The words of updating the number ranges from a site: progress, pause, failures. */
export const EN_NUMBERING_UPDATE: ITexts['numberingUpdate'] = {
  title: 'Number ranges',
  what: 'Which operator and region a number belongs to, and the range it came from — the pool a call centre rings from. Each site answers for its own part of the numbers; the app reads it one page every two seconds, you can pause and resume, and that part changes only once every page is in.',
  scope: (source, prefixes) => `${source} · ${prefixes.map(prefix => `+${prefix}…`).join(', ')}`,
  updated: moment => `Updated ${moment}`,
  never: 'As shipped with the app',
  update: 'Update',
  pause: 'Pause',
  resume: 'Resume',
  discard: 'Discard the download',
  listing: 'Asking for the list of codes…',
  running: (done, total) => `Page ${done} of ${total}`,
  paused: (done, total) => `Paused at page ${done} of ${total}`,
  failure: {
    offline: 'No network — resume when it is back',
    http: status => `The site answered ${status} — resume a bit later`,
    unreadable: source => `${source} changed its pages; the app needs an update to read them`,
  },
};
