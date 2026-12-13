/** The pilot's credits, in glowing gold digits. */
export const CreditsBadge = ({ credits }: { readonly credits: number }) => (
  <span
    className="font-mono text-2xl font-semibold tabular-nums text-amber-200 [text-shadow:0_0_10px_rgb(255_210_74/0.6)]"
    data-testid="credits"
  >
    {credits.toLocaleString()} ₵
  </span>
);
