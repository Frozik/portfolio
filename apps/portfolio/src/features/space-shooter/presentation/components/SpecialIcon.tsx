import { assertNever } from '@frozik/utils/assert/assertNever';

import type { SpecialKind } from '../../domain/hangar/loadout';

/** A special's symbol, the same one its charge pickup carries, drawn in `currentColor`. */
export const SpecialIcon = ({ special }: { readonly special: SpecialKind }) => (
  <svg viewBox="0 0 24 24" className="size-8" aria-hidden fill="currentColor" stroke="currentColor">
    <SpecialShape special={special} />
  </svg>
);

const SpecialShape = ({ special }: { readonly special: SpecialKind }) => {
  switch (special) {
    case 'shield':
      return (
        <path
          d="M12 3 L19 5.8 V11 C19 15.8 15.8 19 12 21 C8.2 19 5 15.8 5 11 V5.8 Z"
          fill="none"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      );
    case 'missiles':
      return (
        <g stroke="none">
          {[8, 16].map(x => (
            <g key={x}>
              <path d={`M${x - 2} 9 L${x} 4 L${x + 2} 9 Z`} />
              <rect x={x - 2} y={9} width={4} height={10} opacity={0.75} />
              <path
                d={`M${x - 2} 16 L${x - 4} 20 H${x - 2} Z M${x + 2} 16 L${x + 4} 20 H${x + 2} Z`}
              />
            </g>
          ))}
        </g>
      );
    case 'ring':
      return (
        <g stroke="none">
          {Array.from({ length: 8 }, (_, dot) => {
            const angle = (dot / 8) * Math.PI * 2;
            return (
              <circle
                key={dot}
                cx={12 + Math.cos(angle) * 7.5}
                cy={12 + Math.sin(angle) * 7.5}
                r={1.9}
              />
            );
          })}
        </g>
      );
    default:
      return assertNever(special);
  }
};
