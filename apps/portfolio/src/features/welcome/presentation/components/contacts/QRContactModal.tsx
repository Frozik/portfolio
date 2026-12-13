import '../../../../../styles/app.css';

import { cn } from '@frozik/components/components/cn';
import { DialogShell } from '@frozik/components/ui/DialogShell';
import { Check } from 'lucide-react';
import { memo } from 'react';
import { useEventCallback } from 'usehooks-ts';
import { appT } from '../../../../../app/translations';
import { useCopyToClipboard } from '../../../../../shared/hooks/useCopyToClipboard';
import { QRCode } from '../../../../../shared/ui/QRCode';
import { welcomeT } from '../../translations';

const QR_PIXEL_SIZE_PX = 216;
const ICON_SIZE_PX = 12;

const QRContactModalComponent = ({
  open,
  value,
  title,
  onClose,
}: {
  readonly open: boolean;
  readonly value: string;
  readonly title: string;
  readonly onClose: () => void;
}) => {
  const { status, copy } = useCopyToClipboard();
  const handleCopy = useEventCallback(() => {
    void copy(value);
  });

  return (
    <DialogShell
      compact
      open={open}
      onClose={onClose}
      title={title}
      description={welcomeT.contacts.qrLinkLabel}
      closeLabel={appT.nav.closeQR}
    >
      <div className="mb-5 flex justify-center rounded-sm bg-white p-4">
        <QRCode value={value} size={QR_PIXEL_SIZE_PX} className="bg-transparent p-0" />
      </div>
      <div className="mb-4 break-all font-mono text-[12px] leading-[1.5] text-landing-fg-dim">
        {value}
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className={cn(
          'flex w-full items-center justify-center gap-3 rounded-[2px] border px-4 py-3',
          'font-mono text-[11px] uppercase tracking-widest transition-colors',
          'border-landing-accent-dim text-landing-accent',
          'hover:border-landing-accent hover:bg-landing-accent/10'
        )}
      >
        {status === 'copied' ? (
          <>
            <Check size={ICON_SIZE_PX} /> {welcomeT.contacts.copied}
          </>
        ) : (
          welcomeT.contacts.copyLink
        )}
      </button>
    </DialogShell>
  );
};

export const QRContactModal = memo(QRContactModalComponent);
