import { useSyncExternalStore } from 'react';
import { Temporal } from 'temporal-polyfill';

import { isFestiveSeason } from '../../domain/festive-season';

function readFestiveSeason(): boolean {
  return isFestiveSeason(Temporal.Now.plainDateISO());
}

/** The prerendered page cannot know the visitor's date, so it is never festive there. */
function readServerFestiveSeason(): boolean {
  return false;
}

function subscribe(): VoidFunction {
  return () => undefined;
}

/** Whether the visitor's own calendar is in the festive season; `false` until hydration. */
export function useFestiveSeason(): boolean {
  return useSyncExternalStore(subscribe, readFestiveSeason, readServerFestiveSeason);
}
