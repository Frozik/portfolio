import type { LucideIcon } from 'lucide-react';
import {
  Box,
  Brain,
  Bug,
  CandlestickChart,
  Gamepad2,
  Grid3x3,
  KeyRound,
  LandPlot,
  LineChart,
  Map,
  Network,
  Orbit,
  Rocket,
  Rows3,
  Shapes,
  SlidersHorizontal,
  StickyNote,
  Sun,
  Video,
} from 'lucide-react';
import type { appT } from './translations';

type TPageTitleKey = keyof typeof appT.pageTitles;

export type TProjectGroup = keyof typeof appT.projectGroups;

/** The order of the project subsections, in the navigation menu and on the landing. */
export const PROJECT_GROUPS: readonly TProjectGroup[] = ['experiments', 'inFlight'];

/**
 * Single source of truth for route-level metadata shared by the router
 * (`Application.tsx`), the navigation menu (`TopNav.tsx`), and the document
 * title hook (`useDocumentTitle.ts`).
 *
 * The router still owns the JSX route tree (nested routes, param variants,
 * lazy-loaded elements) — code-splitting must not be flattened into this
 * registry. This holds only the flat per-feature metadata those three
 * consumers were duplicating: path segment → title key, and the menu glyph.
 */
export interface IRouteMetadata {
  /** First path segment, e.g. `pendulum`. Empty string is the landing index. */
  readonly segment: string;
  /** Key into `appT.pageTitles` from which the display title / nav label reads. */
  readonly titleKey: TPageTitleKey;
  /** Lucide glyph shown in the navigation menu. Absent for non-nav routes. */
  readonly icon?: LucideIcon;
  /** Whether the route appears as a project entry in the navigation menu. */
  readonly navVisible: boolean;
  /** The project subsection the route is listed under. Absent for non-nav routes. */
  readonly group?: TProjectGroup;
}

/**
 * Ordered to match the navigation-menu project listing. The landing index
 * (`cv`) is title-only (`navVisible: false`) — it is reached via the brand
 * link, not the project list.
 */
export const ROUTE_METADATA: readonly IRouteMetadata[] = [
  { segment: '', titleKey: 'cv', navVisible: false },
  {
    segment: 'pendulum',
    titleKey: 'pendulum',
    icon: Brain,
    navVisible: true,
    group: 'experiments',
  },
  { segment: 'sun', titleKey: 'sun', icon: Sun, navVisible: true, group: 'experiments' },
  {
    segment: 'graphics',
    titleKey: 'graphics',
    icon: Shapes,
    navVisible: true,
    group: 'experiments',
  },
  {
    segment: 'timeseries',
    titleKey: 'timeseries',
    icon: LineChart,
    navVisible: true,
    group: 'experiments',
  },
  {
    segment: 'binance',
    titleKey: 'binance',
    icon: CandlestickChart,
    navVisible: true,
    group: 'experiments',
  },
  { segment: 'sudoku', titleKey: 'sudoku', icon: Grid3x3, navVisible: true, group: 'inFlight' },
  { segment: 'tanks', titleKey: 'tanks', icon: Gamepad2, navVisible: true, group: 'inFlight' },
  {
    segment: 'stereometry',
    titleKey: 'stereometry',
    icon: Box,
    navVisible: true,
    group: 'inFlight',
  },
  {
    segment: 'space-golf',
    titleKey: 'spaceGolf',
    icon: Orbit,
    navVisible: true,
    group: 'inFlight',
  },
  {
    segment: 'space-shooter',
    titleKey: 'spaceShooter',
    icon: Rocket,
    navVisible: true,
    group: 'inFlight',
  },
  {
    segment: 'site-planner',
    titleKey: 'sitePlanner',
    icon: LandPlot,
    navVisible: true,
    group: 'experiments',
  },
  { segment: 'osm-map', titleKey: 'osmMap', icon: Map, navVisible: true, group: 'experiments' },
  { segment: 'retro', titleKey: 'retro', icon: StickyNote, navVisible: true, group: 'experiments' },
  { segment: 'conf', titleKey: 'conf', icon: Video, navVisible: true, group: 'experiments' },
  {
    segment: 'controls',
    titleKey: 'controls',
    icon: SlidersHorizontal,
    navVisible: true,
    group: 'experiments',
  },
  { segment: 'table', titleKey: 'table', icon: Rows3, navVisible: true, group: 'experiments' },
  {
    segment: 'bug-reporter',
    titleKey: 'bugReporter',
    icon: Bug,
    navVisible: true,
    group: 'experiments',
  },
  { segment: 'vault', titleKey: 'vault', icon: KeyRound, navVisible: true, group: 'experiments' },
  {
    segment: 'transport',
    titleKey: 'transport',
    icon: Network,
    navVisible: true,
    group: 'experiments',
  },
  { segment: 'webmcp', titleKey: 'webmcp', navVisible: false },
];
