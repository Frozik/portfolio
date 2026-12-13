import { cn } from '@frozik/components/components/cn';
import type { ReactNode } from 'react';

const CORNERS = [
  'left-0 top-0 border-l-2 border-t-2',
  'right-0 top-0 border-r-2 border-t-2',
  'bottom-0 left-0 border-b-2 border-l-2',
  'bottom-0 right-0 border-b-2 border-r-2',
] as const;

/** A translucent instrument panel framed by corner brackets, with a caption on its top edge. */
export const HudPanel = ({
  caption,
  className,
  children,
}: {
  readonly caption: string;
  readonly className?: string;
  readonly children: ReactNode;
}) => (
  <section
    className={cn(
      'relative flex flex-col gap-4 bg-cyan-950/20 px-5 pb-5 pt-6 shadow-[inset_0_0_32px_rgb(56_240_255/0.06)]',
      className
    )}
  >
    {CORNERS.map(corner => (
      <span
        key={corner}
        aria-hidden
        className={cn('pointer-events-none absolute size-3 border-cyan-300/70', corner)}
      />
    ))}
    <h2 className="absolute -top-2 left-5 bg-[#03060c] px-2 text-[10px] font-semibold uppercase tracking-[0.35em] text-cyan-300/80">
      {caption}
    </h2>
    {children}
  </section>
);
