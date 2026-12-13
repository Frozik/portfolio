import { isNil } from 'lodash-es';

import type { SpecialKind } from '../../domain/hangar/loadout';
import type {
  ControlSnapshot,
  IControlSource,
  QuickMenu,
  ScreenPoint,
} from '../../domain/ports/control-source';
import type { CheatCode } from '../../domain/sim/cheat-code';
import type { WeaponChoice } from '../../domain/sim/world';
import { CheatTyping } from './cheat-typing';
import { EdgeSwipe } from './edge-swipe';

const DIRECTION_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

const SPECIAL_KEYS: Readonly<Record<string, SpecialKind>> = {
  KeyF: 'shield',
  KeyE: 'missiles',
  KeyQ: 'ring',
};

const SLOT_KEY = /^(?:Digit|Numpad)([1-9])$/u;

const PAUSE_KEYS = new Set(['Space', 'Escape', 'KeyP']);
const LETTER = /^[a-z]$/u;
const NEXT_WEAPON_KEYS = new Set(['KeyR', 'Tab']);

/**
 * A finger steers by where it is, the keyboard by direction keys. The mouse never steers: on a
 * desktop it stays free to click the special and weapon buttons.
 */
export class TouchKeyboardControls implements IControlSource {
  private touchId: number | undefined;
  private touchX = 0;
  private touchY = 0;
  private special: SpecialKind | undefined;
  private weapon: WeaponChoice | undefined;
  private cheat: CheatCode | undefined;
  private readonly cheatTyping = new CheatTyping();
  private pauseRequested = false;
  private menuRequested: QuickMenu | undefined;
  private readonly edgeSwipe = new EdgeSwipe();
  /** The current touch began at an edge: it opens a menu and never steers. */
  private touchAtEdge = false;
  private readonly held = new Set<string>();
  private readonly abort = new AbortController();

  constructor(private readonly surface: HTMLElement) {
    const { signal } = this.abort;
    surface.addEventListener('pointerdown', this.handlePointerDown, { signal });
    surface.addEventListener('pointermove', this.handlePointerMove, { signal });
    surface.addEventListener('pointerup', this.handlePointerUp, { signal });
    surface.addEventListener('pointercancel', this.handlePointerUp, { signal });
    surface.addEventListener('contextmenu', event => event.preventDefault(), { signal });
    window.addEventListener('keydown', this.handleKeyDown, { signal });
    window.addEventListener('keyup', this.handleKeyUp, { signal });
    window.addEventListener('blur', () => this.held.clear(), { signal });
  }

  take(): ControlSnapshot {
    let directionX = 0;
    let directionY = 0;
    for (const code of this.held) {
      const direction = DIRECTION_KEYS[code];
      if (isNil(direction)) {
        continue;
      }
      directionX += direction[0];
      directionY += direction[1];
    }
    const length = Math.hypot(directionX, directionY) || 1;
    const snapshot: ControlSnapshot = {
      touch: this.steeringTouch(),
      directionX: directionX / length,
      directionY: directionY / length,
      special: this.special,
      weapon: this.weapon,
      cheat: this.cheat,
      togglePause: this.pauseRequested,
      openMenu: this.menuRequested,
    };
    this.special = undefined;
    this.weapon = undefined;
    this.cheat = undefined;
    this.pauseRequested = false;
    this.menuRequested = undefined;
    return snapshot;
  }

  dispose(): void {
    this.abort.abort();
  }

  private steeringTouch(): ScreenPoint | undefined {
    if (isNil(this.touchId) || this.touchAtEdge) {
      return undefined;
    }
    return { x: this.touchX, y: this.touchY };
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'mouse' || !isNil(this.touchId)) {
      return;
    }
    this.touchId = event.pointerId;
    this.follow(event);
    this.touchAtEdge = this.edgeSwipe.start(
      event.clientX,
      event.clientY,
      this.surface.getBoundingClientRect()
    );
    this.surface.setPointerCapture(event.pointerId);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.touchId) {
      return;
    }
    if (this.touchAtEdge) {
      this.menuRequested = this.edgeSwipe.move(event.clientX, event.clientY) ?? this.menuRequested;
      return;
    }
    this.follow(event);
  };

  private follow(event: PointerEvent): void {
    const bounds = this.surface.getBoundingClientRect();
    this.touchX = event.clientX - bounds.left;
    this.touchY = event.clientY - bounds.top;
  }

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (event.pointerId === this.touchId) {
      this.touchId = undefined;
    }
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.target instanceof HTMLInputElement) {
      return;
    }
    if (this.typesCheat(event)) {
      event.preventDefault();
      return;
    }
    if (!isNil(DIRECTION_KEYS[event.code])) {
      this.held.add(event.code);
      event.preventDefault();
    }
    const special = SPECIAL_KEYS[event.code];
    if (!isNil(special) && !event.repeat) {
      this.special = special;
      event.preventDefault();
    }
    const slot = SLOT_KEY.exec(event.code)?.[1];
    if (!isNil(slot) && !event.repeat) {
      this.weapon = { slot: Number(slot) - 1 };
      event.preventDefault();
    }
    if (NEXT_WEAPON_KEYS.has(event.code) && !event.repeat) {
      this.weapon = 'next';
      event.preventDefault();
    }
    if (PAUSE_KEYS.has(event.code)) {
      event.preventDefault();
      if (!event.repeat) {
        this.pauseRequested = true;
      }
    }
  };

  /** Feeds a letter to the cheat codes; answers whether it was part of one and so not a game key. */
  private typesCheat(event: KeyboardEvent): boolean {
    const letter = event.key.toLowerCase();
    if (event.repeat || !LETTER.test(letter)) {
      return false;
    }
    const { code, swallowed } = this.cheatTyping.type(letter, event.timeStamp);
    this.cheat = code ?? this.cheat;
    return swallowed;
  }

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };
}
