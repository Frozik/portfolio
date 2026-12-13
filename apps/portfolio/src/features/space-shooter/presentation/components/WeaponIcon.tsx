import { assertNever } from '@frozik/utils/assert/assertNever';

import type { FrontWeaponKind } from '../../domain/hangar/front-weapons';

/** Each front weapon's shot colour, as a text colour so its icon takes it through `currentColor`. */
export const WEAPON_TINT: Readonly<Record<FrontWeaponKind, string>> = {
  impulse: 'text-[#38f0ff]',
  fan: 'text-[#d4ff5a]',
  beam: 'text-[#8fb8ff]',
  plasma: 'text-[#7dff9a]',
  vortex: 'text-[#c77dff]',
};

/** A small picture of what a front weapon fires, drawn in its shot colour (`currentColor`). */
export const WeaponIcon = ({ kind }: { readonly kind: FrontWeaponKind }) => (
  <svg viewBox="0 0 24 24" className="size-6" aria-hidden fill="none" stroke="currentColor">
    <WeaponShape kind={kind} />
  </svg>
);

const WeaponShape = ({ kind }: { readonly kind: FrontWeaponKind }) => {
  switch (kind) {
    case 'impulse':
      return (
        <g strokeWidth={3} strokeLinecap="round">
          <path d="M8 6v9M16 6v9" />
          <path d="M8 18v1M16 18v1" strokeWidth={2} opacity={0.6} />
        </g>
      );
    case 'fan':
      return (
        <g strokeWidth={2} strokeLinecap="round">
          <path d="M12 20 4 7M12 20 8 5M12 20V4M12 20l4-15M12 20l8-13" />
        </g>
      );
    case 'beam':
      return (
        <g strokeLinecap="round">
          <path d="M12 3v18" strokeWidth={6} opacity={0.35} />
          <path d="M12 3v18" strokeWidth={2.5} />
        </g>
      );
    case 'plasma':
      return (
        <g>
          <circle cx={12} cy={12} r={7} strokeWidth={2} />
          <circle cx={12} cy={12} r={3} fill="currentColor" stroke="none" />
        </g>
      );
    case 'vortex':
      return (
        <path
          d="M12 12a2 2 0 1 1 2 2 4 4 0 1 1-4-4 6 6 0 1 1-6 6"
          strokeWidth={2}
          strokeLinecap="round"
        />
      );
    default:
      return assertNever(kind);
  }
};
