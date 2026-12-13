import { cn } from '@frozik/components/components/cn';
import { DialogShell } from '@frozik/components/ui/DialogShell';
import { PartyPopper } from 'lucide-react';
import { memo } from 'react';

import { sudokuT } from '../translations';

const ICON_SIZE = 28;
const FOOTER_BUTTON_CLASS =
  'px-4 py-2 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors';

export const SolvedDialog = memo(
  ({
    open,
    onStay,
    onPickAnother,
  }: {
    readonly open: boolean;
    readonly onStay: VoidFunction;
    readonly onPickAnother: VoidFunction;
  }) => (
    <DialogShell
      open={open}
      onClose={onStay}
      kicker={sudokuT.solved.kicker}
      title={sudokuT.solved.title}
      description={sudokuT.solved.description}
      closeLabel={sudokuT.solved.close}
      footer={
        <>
          <button
            type="button"
            onClick={onStay}
            className={cn(FOOTER_BUTTON_CLASS, 'text-landing-fg-dim hover:text-landing-fg')}
          >
            {sudokuT.solved.stay}
          </button>
          <button
            type="button"
            onClick={onPickAnother}
            className={cn(
              FOOTER_BUTTON_CLASS,
              'bg-landing-accent text-landing-bg hover:bg-landing-accent/90'
            )}
          >
            {sudokuT.solved.pickAnother}
          </button>
        </>
      }
    >
      <div className="flex justify-center py-2 text-landing-green" aria-hidden>
        <PartyPopper size={ICON_SIZE} strokeWidth={1.5} />
      </div>
    </DialogShell>
  )
);
