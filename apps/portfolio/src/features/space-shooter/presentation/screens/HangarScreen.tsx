import { cn } from '@frozik/components/components/cn';
import { isNil } from 'lodash-es';
import {
  BatteryPlus,
  ChevronsUp,
  CircleDot,
  Coins,
  Gauge,
  Layers,
  type LucideIcon,
  Magnet,
  Rocket,
  Shield,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';

import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import {
  FRONT_WEAPONS,
  type FrontWeaponKind,
  MAX_WEAPON_LEVEL,
} from '../../domain/hangar/front-weapons';
import type { SpecialKind } from '../../domain/hangar/loadout';
import { MODULES, type ModuleKind } from '../../domain/hangar/save-data';
import type { Purchase } from '../../domain/hangar/shop';
import { CreditsBadge } from '../components/CreditsBadge';
import { GameTitle } from '../components/GameTitle';
import { HudPanel } from '../components/HudPanel';
import { LevelPips } from '../components/LevelPips';
import { NeonButton } from '../components/NeonButton';
import { WEAPON_TINT, WeaponIcon } from '../components/WeaponIcon';
import { spaceShooterT } from '../translations';

const SPECIALS: readonly SpecialKind[] = ['shield', 'missiles', 'ring'];
const MODULE_MAX = 8;
const SPECIAL_POWER_MAX = 5;

const MODULE_ICONS: Readonly<Record<ModuleKind, LucideIcon>> = {
  hull: Layers,
  engine: Gauge,
  magnet: Magnet,
  barrier: ShieldCheck,
};
const SPECIAL_ICONS: Readonly<Record<SpecialKind, LucideIcon>> = {
  shield: Shield,
  missiles: Rocket,
  ring: CircleDot,
};

/** A purchase as a small neon button: what it does as an icon, then its price; it hides when nothing is on offer. */
const BuyButton = observer(
  ({
    purchase,
    icon: Icon,
    label,
  }: {
    readonly purchase: Purchase;
    readonly icon: LucideIcon;
    readonly label: string;
  }) => {
    const store = useSpaceShooterStore();
    const price = store.priceOf(purchase);
    if (isNil(price)) {
      return null;
    }
    return (
      <NeonButton
        size="sm"
        disabled={!store.canBuy(purchase)}
        onClick={() => store.buy(purchase)}
        aria-label={label}
        title={label}
        className="inline-flex items-center gap-1.5"
        data-testid={`buy-${purchase.kind}`}
      >
        <Icon className="size-3.5" strokeWidth={2.5} aria-hidden />
        <span className="text-amber-200">{price.toLocaleString()} ₵</span>
      </NeonButton>
    );
  }
);

/** One thing on the hangar floor: its badge, its name and how far it is upgraded, and what to do. */
const Item = ({
  icon,
  name,
  progress,
  dim,
  children,
}: {
  readonly icon: ReactNode;
  readonly name: string;
  readonly progress: ReactNode;
  readonly dim?: boolean;
  readonly children: ReactNode;
}) => (
  <li className="flex flex-wrap items-center gap-3 border-b border-cyan-300/10 py-2.5 last:border-b-0">
    <div
      className={cn(
        'flex size-10 shrink-0 items-center justify-center bg-cyan-300/5 shadow-[inset_0_0_0_1px_rgb(56_240_255/0.25)] [clip-path:polygon(6px_0,100%_0,100%_calc(100%-6px),calc(100%-6px)_100%,0_100%,0_6px)]',
        dim && 'opacity-40'
      )}
    >
      {icon}
    </div>
    <div className="flex min-w-32 flex-1 flex-col gap-1">
      <span
        className={cn(
          'text-xs font-semibold uppercase tracking-[0.2em]',
          dim ? 'text-white/45' : 'text-white'
        )}
      >
        {name}
      </span>
      {progress}
    </div>
    <div className="flex flex-wrap justify-end gap-2">{children}</div>
  </li>
);

const NotOwned = () => (
  <span className="text-[10px] uppercase tracking-[0.2em] text-white/35">
    {spaceShooterT.shop.notOwned}
  </span>
);

const WeaponItem = observer(({ weapon }: { readonly weapon: FrontWeaponKind }) => {
  const store = useSpaceShooterStore();
  const level = store.save.weapons[weapon];
  const equipped = store.save.equipped === weapon;
  return (
    <Item
      icon={
        <span className={WEAPON_TINT[weapon]}>
          <WeaponIcon kind={weapon} />
        </span>
      }
      name={spaceShooterT.weapons[weapon]}
      dim={isNil(level)}
      progress={isNil(level) ? <NotOwned /> : <LevelPips level={level} max={MAX_WEAPON_LEVEL} />}
    >
      <BuyButton
        purchase={{ kind: 'weapon', weapon }}
        icon={Coins}
        label={spaceShooterT.shop.buy}
      />
      <BuyButton
        purchase={{ kind: 'weapon-level', weapon }}
        icon={ChevronsUp}
        label={spaceShooterT.shop.upgrade}
      />
      {equipped ? (
        <span
          role="img"
          aria-label={spaceShooterT.shop.equipped}
          title={spaceShooterT.shop.equipped}
          className="flex items-center self-center px-2.5 text-cyan-300 drop-shadow-[0_0_6px_rgb(56_240_255/0.7)]"
          data-testid={`equipped-${weapon}`}
        >
          <Star className="size-4 fill-current" strokeWidth={2} aria-hidden />
        </span>
      ) : (
        <NeonButton
          size="sm"
          tone={isNil(level) ? 'secondary' : 'primary'}
          disabled={isNil(level)}
          aria-label={spaceShooterT.shop.equip}
          title={spaceShooterT.shop.equip}
          className="disabled:grayscale"
          onClick={() => store.equip(weapon)}
        >
          <Star className="size-3.5 fill-current" strokeWidth={2.5} aria-hidden />
        </NeonButton>
      )}
    </Item>
  );
});

const ModuleItem = observer(({ module }: { readonly module: ModuleKind }) => {
  const store = useSpaceShooterStore();
  const Icon = MODULE_ICONS[module];
  return (
    <Item
      icon={<Icon className="size-5 text-cyan-200" strokeWidth={2} />}
      name={spaceShooterT.modules[module]}
      progress={<LevelPips level={store.save.modules[module]} max={MODULE_MAX} />}
    >
      <BuyButton
        purchase={{ kind: 'module', module }}
        icon={ChevronsUp}
        label={spaceShooterT.shop.upgrade}
      />
    </Item>
  );
});

const SpecialItem = observer(({ special }: { readonly special: SpecialKind }) => {
  const store = useSpaceShooterStore();
  const { power, capacity } = store.save.specials[special];
  const Icon = SPECIAL_ICONS[special];
  const owned = power > 0;
  return (
    <Item
      icon={<Icon className="size-5 text-amber-200" strokeWidth={2} />}
      name={spaceShooterT.specials[special]}
      dim={!owned}
      progress={
        owned ? (
          <div className="flex items-center gap-3">
            <LevelPips level={power} max={SPECIAL_POWER_MAX} />
            <span className="font-mono text-[11px] text-white/70">
              {spaceShooterT.shop.capacity} ×{capacity}
            </span>
          </div>
        ) : (
          <NotOwned />
        )
      }
    >
      <BuyButton
        purchase={{ kind: 'special', special }}
        icon={Coins}
        label={spaceShooterT.shop.buy}
      />
      <BuyButton
        purchase={{ kind: 'special-power', special }}
        icon={ChevronsUp}
        label={spaceShooterT.shop.power}
      />
      <BuyButton
        purchase={{ kind: 'special-capacity', special }}
        icon={BatteryPlus}
        label={spaceShooterT.shop.capacity}
      />
    </Item>
  );
});

/** Between sorties: buy and upgrade weapons, modules and specials, all on the game's own panels. */
export const HangarScreen = observer(() => {
  const store = useSpaceShooterStore();
  return (
    <div className="absolute inset-0 overflow-y-auto bg-[radial-gradient(ellipse_at_top,rgb(56_240_255/0.08),transparent_60%)]">
      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-5 py-10" data-testid="hangar">
        <GameTitle title={spaceShooterT.hangar} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <NeonButton onClick={store.openMap}>{spaceShooterT.map}</NeonButton>
          <CreditsBadge credits={store.save.credits} />
        </div>
        <HudPanel caption={spaceShooterT.shop.weapons}>
          <ul>
            {FRONT_WEAPONS.map(weapon => (
              <WeaponItem key={weapon} weapon={weapon} />
            ))}
          </ul>
        </HudPanel>
        <HudPanel caption={spaceShooterT.shop.modules}>
          <ul>
            {MODULES.map(module => (
              <ModuleItem key={module} module={module} />
            ))}
          </ul>
        </HudPanel>
        <HudPanel caption={spaceShooterT.shop.specials}>
          <ul>
            {SPECIALS.map(special => (
              <SpecialItem key={special} special={special} />
            ))}
          </ul>
        </HudPanel>
      </div>
    </div>
  );
});
