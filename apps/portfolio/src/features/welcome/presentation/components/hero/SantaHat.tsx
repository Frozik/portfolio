import { cn } from '@frozik/components/components/cn';
import { memo } from 'react';

import { useFestiveSeason } from '../../hooks/useFestiveSeason';

// Each flake starts at its own place around the hat and its own moment of the fall.
const SNOWFLAKES: readonly string[] = [
  'left-[-0.09em] top-[-0.17em] size-[0.05em] [animation-delay:0s]',
  'left-[0.15em] top-[-0.35em] size-[0.035em] [animation-delay:1.1s]',
  'left-[0.39em] top-[-0.43em] size-[0.045em] [animation-delay:2.3s]',
  'left-[0.64em] top-[-0.29em] size-[0.03em] [animation-delay:0.6s]',
  'left-[0.79em] top-[-0.03em] size-[0.05em] [animation-delay:1.7s]',
  'left-[0.03em] top-[0.07em] size-[0.03em] [animation-delay:2.9s]',
  'left-[0.51em] top-[-0.11em] size-[0.035em] [animation-delay:3.4s]',
];

const SantaHatArtwork = () => (
  <svg
    viewBox="0 0 100 80"
    className="absolute top-[-0.23em] left-[-0.04em] w-[0.72em] origin-[20%_85%] -rotate-[10deg] drop-shadow-[0_0.02em_0.03em_rgb(0_0_0/0.45)] motion-safe:animate-hat-sway"
  >
    <path
      d="M14 60 C 22 36, 42 15, 68 12 C 80 11, 88 16, 90 23 C 80 21, 71 25, 67 34 C 63 44, 70 52, 80 58 Z"
      className="fill-red-600"
    />
    <path
      d="M50 58 C 58 48, 60 36, 67 30 C 64 40, 68 50, 80 58 Z"
      className="fill-red-800 opacity-60"
    />
    <rect x="5" y="53" width="82" height="17" rx="8.5" className="fill-slate-50" />
    <circle cx="90" cy="23" r="8.5" className="fill-slate-50" />
  </svg>
);

/**
 * A Santa hat on the first letter of the headline, with snow falling around it, for the
 * festive season of the visitor's own calendar. Decoration only: hidden from assistive
 * technology, from print, and its motion from visitors who ask for less.
 */
const SantaHatComponent = () => {
  const festive = useFestiveSeason();
  if (!festive) {
    return null;
  }

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none print:hidden"
    >
      <SantaHatArtwork />
      {SNOWFLAKES.map(flake => (
        <span
          key={flake}
          className={cn(
            'absolute rounded-full bg-white opacity-0 shadow-[0_0_0.04em_rgb(255_255_255/0.9)] motion-safe:animate-hat-snow motion-reduce:hidden',
            flake
          )}
        />
      ))}
    </span>
  );
};

export const SantaHat = memo(SantaHatComponent);
