import type { LucideIcon } from 'lucide-react';

import type { TProjectGroup } from '../routeMetadata';

export const PROJECT_ICON_SIZE_PX = 16;

export interface INavProject {
  readonly id: string;
  readonly label: string;
  readonly route: string;
  readonly icon: LucideIcon;
}

export interface INavProjectGroup {
  readonly id: TProjectGroup;
  readonly title: string;
  readonly projects: readonly INavProject[];
}
