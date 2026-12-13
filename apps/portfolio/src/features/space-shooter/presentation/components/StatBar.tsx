import { cn } from '@frozik/components/components/cn';

/** A segmented neon gauge that fills up when it appears. */
export const StatBar = ({
  label,
  value,
  total,
  tone,
}: {
  readonly label: string;
  readonly value: number;
  readonly total: number;
  readonly tone: 'cyan' | 'emerald';
}) => {
  const share = total === 0 ? 1 : Math.min(1, value / total);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">
          {label}
        </span>
        <span className="font-mono text-sm tabular-nums text-white">
          {value}
          <span className="text-white/40"> / {total}</span>
        </span>
      </div>
      <div className="relative h-2.5 bg-white/[0.06]">
        <div
          className={cn(
            'h-full origin-left transition-transform delay-150 duration-1000 ease-out starting:scale-x-0',
            tone === 'cyan'
              ? 'bg-cyan-300 shadow-[0_0_12px_rgb(56_240_255/0.7)]'
              : 'bg-emerald-400 shadow-[0_0_12px_rgb(89_255_156/0.6)]'
          )}
          style={{ width: `${share * 100}%` }}
        />
        <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0,transparent_9px,#03060c_9px,#03060c_11px)]" />
      </div>
    </div>
  );
};
