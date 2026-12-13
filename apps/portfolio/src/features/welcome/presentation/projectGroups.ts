import type { TProjectGroup } from '../../../app/routeMetadata';
import { PROJECT_GROUPS, ROUTE_METADATA } from '../../../app/routeMetadata';
import type { IProjectRoute } from './contentData';
import { PROJECT_ROUTES } from './contentData';

const GROUP_BY_SEGMENT = new Map(ROUTE_METADATA.map(route => [route.segment, route.group]));

/** The landing's cards of one subsection: a demo is listed where its route's metadata puts it. */
export function projectsOf(group: TProjectGroup): readonly IProjectRoute[] {
  return PROJECT_ROUTES.filter(entry => GROUP_BY_SEGMENT.get(entry.id) === group);
}

/** Cards are numbered through every subsection, in their order. */
export const PROJECT_CARD_ORDER: readonly IProjectRoute[] = PROJECT_GROUPS.flatMap(projectsOf);
