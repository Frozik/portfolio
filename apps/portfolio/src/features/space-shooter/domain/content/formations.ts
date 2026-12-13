import type { DurationSeconds, FieldUnits } from '../units';

export type FormationRef =
  | { readonly type: 'chain'; readonly spacing: DurationSeconds }
  | { readonly type: 'line'; readonly gap: FieldUnits }
  | { readonly type: 'wedge'; readonly gap: FieldUnits }
  | { readonly type: 'pair' }
  | { readonly type: 'single' };
