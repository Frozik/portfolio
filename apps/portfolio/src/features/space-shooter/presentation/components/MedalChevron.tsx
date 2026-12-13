import { cn } from '@frozik/components/components/cn';
import { assertNever } from '@frozik/utils/assert/assertNever';
import { useId } from 'react';

import type { MedalId } from '../../domain/hangar/save-data';

/** Each medal's metal: the light and dark ends of its plate and its rim. */
const METAL: Readonly<
  Record<MedalId, { readonly light: string; readonly dark: string; readonly rim: string }>
> = {
  'kills-all': { light: '#ffe9a6', dark: '#a8741a', rim: '#ffd24a' },
  'no-damage': { light: '#d6f6ff', dark: '#2a7896', rim: '#38f0ff' },
  'rescue-all': { light: '#d9ffe6', dark: '#2a8a52', rim: '#59ff9c' },
};

const PLATE = 'M4 3 H36 V30 L20 45 L4 30 Z';
const SINGLE = 'M9 25 L20 33 L31 25';
const DOUBLE = ['M9 18 L20 26 L31 18', 'M9 26 L20 34 L31 26'] as const;

/** The insignia struck into the plate: chevrons under an emblem of what the medal is for. */
const Insignia = ({ medal }: { readonly medal: MedalId }) => {
  switch (medal) {
    case 'kills-all':
      return (
        <>
          <polygon points="20,6 21.6,10.2 26,10.4 22.5,13.1 23.8,17.4 20,14.9 16.2,17.4 17.5,13.1 14,10.4 18.4,10.2" />
          {DOUBLE.map(path => (
            <path key={path} d={path} fill="none" strokeWidth={3.6} strokeLinejoin="miter" />
          ))}
        </>
      );
    case 'no-damage':
      return (
        <>
          <path d="M20 6 L26.5 8.5 V13.5 C26.5 17 23.5 19.3 20 20.3 C16.5 19.3 13.5 17 13.5 13.5 V8.5 Z" />
          <path d={SINGLE} fill="none" strokeWidth={3.6} strokeLinejoin="miter" />
        </>
      );
    case 'rescue-all':
      return (
        <>
          <path d="M17.6 6 H22.4 V10.6 H27 V15.4 H22.4 V20 H17.6 V15.4 H13 V10.6 H17.6 Z" />
          <path d={SINGLE} fill="none" strokeWidth={3.6} strokeLinejoin="miter" />
        </>
      );
    default:
      return assertNever(medal);
  }
};

/**
 * A medal as a chevron patch: a pointed plate with chevrons and an emblem struck into it. An
 * earned one is lit metal with a glowing rim; a missing one is a dim outline.
 */
export const MedalChevron = ({
  medal,
  earned,
  size,
}: {
  readonly medal: MedalId;
  readonly earned: boolean;
  readonly size: 'sm' | 'lg';
}) => {
  const gradient = useId();
  const metal = METAL[medal];
  return (
    <svg
      viewBox="0 0 40 48"
      aria-hidden
      className={cn(
        size === 'sm' ? 'h-6 w-5' : 'h-16 w-14',
        earned && 'drop-shadow-[0_0_6px_var(--rim)]'
      )}
      style={{ ['--rim' as string]: metal.rim }}
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={metal.light} />
          <stop offset="1" stopColor={metal.dark} />
        </linearGradient>
      </defs>
      <path
        d={PLATE}
        fill={earned ? `url(#${gradient})` : 'rgba(255,255,255,0.04)'}
        stroke={earned ? metal.rim : 'rgba(255,255,255,0.22)'}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <g
        fill={earned ? 'rgba(10,14,20,0.78)' : 'rgba(255,255,255,0.18)'}
        stroke={earned ? 'rgba(10,14,20,0.78)' : 'rgba(255,255,255,0.18)'}
      >
        <Insignia medal={medal} />
      </g>
    </svg>
  );
};
