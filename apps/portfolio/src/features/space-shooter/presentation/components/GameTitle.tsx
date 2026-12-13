import { cn } from '@frozik/components/components/cn';

/** A screen's neon headline that draws its letters together as it appears, with a kicker above. */
export const GameTitle = ({
  kicker,
  title,
  tone = 'cyan',
}: {
  readonly kicker?: string;
  readonly title: string;
  readonly tone?: 'cyan' | 'rose';
}) => (
  <header className="flex flex-col items-center gap-2 text-center">
    {kicker !== undefined && (
      <span className="text-[11px] font-semibold uppercase tracking-[0.4em] text-white/50">
        {kicker}
      </span>
    )}
    <h1
      className={cn(
        'bg-gradient-to-b from-white bg-clip-text text-3xl font-black uppercase tracking-[0.18em] text-transparent transition-[opacity,letter-spacing] duration-700 starting:tracking-[0.6em] starting:opacity-0 sm:text-4xl',
        tone === 'cyan'
          ? 'to-cyan-300 [filter:drop-shadow(0_0_14px_rgb(56_240_255/0.55))]'
          : 'to-rose-400 [filter:drop-shadow(0_0_14px_rgb(255_59_107/0.55))]'
      )}
    >
      {title}
    </h1>
  </header>
);
