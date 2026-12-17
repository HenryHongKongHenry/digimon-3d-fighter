import type { ControllerContext, FighterController, FighterInputState } from '../types/game';

export interface KeyBindingMap {
  up: string[];
  down: string[];
  left: string[];
  right: string[];
  jumpOrDash: string[];
  dashDirect: string[];
  lightAttack: string[];
  special: string[];
  guard: string[];
  evolve: string[];
}

export const P1_KEY_BINDINGS: KeyBindingMap = {
  up: ['KeyW'],
  down: ['KeyS'],
  left: ['KeyA'],
  right: ['KeyD'],
  jumpOrDash: ['Space'],
  dashDirect: ['ShiftLeft'],
  lightAttack: ['KeyJ'],
  special: ['KeyK'],
  guard: ['KeyL'],
  evolve: ['KeyE'],
};

/**
 * Reserved local 2P keybindings so 1P vs 2P mode plugs directly into the same FighterController architecture.
 */
export const P2_KEY_BINDINGS: KeyBindingMap = {
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jumpOrDash: ['ShiftRight', 'Numpad0'],
  dashDirect: ['ControlRight'],
  lightAttack: ['Numpad1', 'KeyU'],
  special: ['Numpad2', 'KeyI'],
  guard: ['Numpad3', 'KeyO'],
  evolve: ['Numpad4', 'KeyP'],
};

const DOUBLE_TAP_WINDOW_MS = 260;

export class KeyboardFighterController implements FighterController {
  public readonly label: string;
  public readonly isAI = false;

  private readonly bindings: KeyBindingMap;
  private readonly held = new Set<string>();
  private readonly handledCodes = new Set<string>();

  private jumpQueued = false;
  private dashQueued = false;
  private lightQueued = false;
  private specialQueued = false;
  private evolveQueued = false;

  private lastSpaceTapTime = 0;

  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onBlurBound: () => void;

  constructor(label: string, bindings: KeyBindingMap) {
    this.label = label;
    this.bindings = bindings;

    const allCodes = [
      ...bindings.up,
      ...bindings.down,
      ...bindings.left,
      ...bindings.right,
      ...bindings.jumpOrDash,
      ...bindings.dashDirect,
      ...bindings.lightAttack,
      ...bindings.special,
      ...bindings.guard,
      ...bindings.evolve,
    ];
    allCodes.forEach((c) => this.handledCodes.add(c));

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onBlurBound = this.reset.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  private matches(code: string, list: string[]): boolean {
    return list.includes(code);
  }

  private isAnyHeld(list: string[]): boolean {
    return list.some((c) => this.held.has(c));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (!this.handledCodes.has(e.code)) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) {
      e.preventDefault();
    }
    if (e.repeat) return;

    this.held.add(e.code);

    if (this.matches(e.code, this.bindings.jumpOrDash)) {
      const now = performance.now();
      const guarding = this.isAnyHeld(this.bindings.guard);
      if (guarding || now - this.lastSpaceTapTime <= DOUBLE_TAP_WINDOW_MS) {
        this.dashQueued = true;
        this.lastSpaceTapTime = 0;
      } else {
        this.jumpQueued = true;
        this.lastSpaceTapTime = now;
      }
    } else if (this.matches(e.code, this.bindings.dashDirect)) {
      this.dashQueued = true;
    } else if (this.matches(e.code, this.bindings.lightAttack)) {
      this.lightQueued = true;
    } else if (this.matches(e.code, this.bindings.special)) {
      this.specialQueued = true;
    } else if (this.matches(e.code, this.bindings.evolve)) {
      this.evolveQueued = true;
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.held.delete(e.code);
  }

  public update(_dt: number, _ctx: ControllerContext): FighterInputState {
    const moveX = (this.isAnyHeld(this.bindings.right) ? 1 : 0) - (this.isAnyHeld(this.bindings.left) ? 1 : 0);
    const moveZ = (this.isAnyHeld(this.bindings.up) ? 1 : 0) - (this.isAnyHeld(this.bindings.down) ? 1 : 0);

    const state: FighterInputState = {
      moveX,
      moveZ,
      jumpPressed: this.jumpQueued,
      dashPressed: this.dashQueued,
      lightAttackPressed: this.lightQueued,
      specialPressed: this.specialQueued,
      guardHeld: this.isAnyHeld(this.bindings.guard),
      evolvePressed: this.evolveQueued,
    };

    this.jumpQueued = false;
    this.dashQueued = false;
    this.lightQueued = false;
    this.specialQueued = false;
    this.evolveQueued = false;

    return state;
  }

  public reset(): void {
    this.held.clear();
    this.jumpQueued = false;
    this.dashQueued = false;
    this.lightQueued = false;
    this.specialQueued = false;
    this.evolveQueued = false;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    this.reset();
  }
}
