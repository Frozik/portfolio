import { cn } from '@frozik/components/components/cn';

/** How far an upgrade has gone: one lit pip per level bought, dim ones for what is left. */
export const LevelPips = ({ level, max }: { readonly level: number; readonly max: number }) => (
  <div
    className="flex gap-0.5"
    role="meter"
    aria-valuenow={level}
    aria-valuemin={0}
    aria-valuemax={max}
  >
    {Array.from({ length: max }, (_, index) => (
      <span
        key={index}
        className={cn(
          'h-2 w-2.5',
          index < level ? 'bg-cyan-300 shadow-[0_0_6px_rgb(56_240_255/0.7)]' : 'bg-white/10'
        )}
      />
    ))}
  </div>
);
