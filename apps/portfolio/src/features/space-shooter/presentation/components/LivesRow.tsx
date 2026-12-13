import { cn } from '@frozik/components/components/cn';

/** The player's ship in outline, nose up, small enough for a row of lives. */
const SHIP =
  'M12 2 L14 9 L15 14 L21 18 L21 21 L14.5 19.5 L13.5 22 H10.5 L9.5 19.5 L3 21 L3 18 L9 14 L10 9 Z';

/** One ship per life the level gives: the ones left lit, the lost ones a dim outline. */
export const LivesRow = ({
  left,
  total,
  label,
}: {
  readonly left: number;
  readonly total: number;
  readonly label: string;
}) => (
  <div
    className="flex gap-1"
    data-testid="lives"
    data-state={left}
    role="meter"
    aria-label={label}
    aria-valuenow={left}
    aria-valuemin={0}
    aria-valuemax={total}
  >
    {Array.from({ length: total }, (_, index) => {
      const alive = index < left;
      return (
        <svg
          key={index}
          viewBox="0 0 24 24"
          aria-hidden
          className={cn(
            'size-4',
            alive ? 'text-cyan-300 drop-shadow-[0_0_4px_rgb(56_240_255/0.8)]' : 'text-white/20'
          )}
        >
          <path
            d={SHIP}
            fill={alive ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
        </svg>
      );
    })}
  </div>
);
