import { cn } from '@frozik/components/components/cn';
import type { ComponentProps } from 'react';

/** The game's own button: cut corners and a neon edge; `primary` is filled with light. */
export const NeonButton = ({
  tone = 'secondary',
  size = 'md',
  className,
  ...props
}: ComponentProps<'button'> & {
  readonly tone?: 'primary' | 'secondary';
  readonly size?: 'md' | 'sm';
}) => (
  <button
    type="button"
    className={cn(
      'font-bold uppercase transition-[background-color,box-shadow,color] focus-visible:outline-none disabled:opacity-40',
      size === 'md'
        ? 'px-5 py-2.5 text-xs tracking-[0.25em] [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]'
        : 'px-3 py-1.5 text-[10px] tracking-[0.18em] [clip-path:polygon(6px_0,100%_0,100%_calc(100%-6px),calc(100%-6px)_100%,0_100%,0_6px)]',
      tone === 'primary'
        ? 'bg-cyan-300 text-cyan-950 shadow-[0_0_18px_rgb(56_240_255/0.55)] hover:bg-cyan-200 focus-visible:bg-cyan-200'
        : 'bg-cyan-300/10 text-cyan-100 shadow-[inset_0_0_0_1px_rgb(56_240_255/0.45)] hover:bg-cyan-300/20 focus-visible:bg-cyan-300/20',
      className
    )}
    {...props}
  />
);
