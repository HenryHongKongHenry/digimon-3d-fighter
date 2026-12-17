import type * as THREE from 'three';

export type DigimonId =
  | 'agumon'
  | 'gabumon'
  | 'biyomon'
  | 'tentomon'
  | 'palmon'
  | 'gomamon'
  | 'patamon'
  | 'gatomon';

export type GameMode = '1p_vs_ai' | '1p_vs_2p';

export type FighterSlot = 'p1' | 'p2';

export type FighterAction =
  | 'idle'
  | 'move'
  | 'jump'
  | 'dash'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'special'
  | 'guard'
  | 'hitstun'
  | 'evolve'
  | 'ko';

export type ProjectileStyle =
  | 'fireball'
  | 'frost_flame'
  | 'spiral_flame'
  | 'lightning'
  | 'vine_orb'
  | 'aqua_wave'
  | 'air_bubble'
  | 'light_beam';

export type DigimonStage = 'rookie' | 'mega';

export interface DigimonColorTheme {
  primary: string;
  secondary: string;
  accent: string;
  eye: string;
  aura: string;
}

export interface ProjectileAppearance {
  style: ProjectileStyle;
  color: string;
  coreColor: string;
  radius: number;
  speed: number;
  scale: number;
  homingStrength: number;
}

export interface SpecialSkillConfig {
  name: string;
  damage: number;
  epCost: number;
  cooldown: number;
  projectile: ProjectileAppearance;
}

export interface DigimonFormConfig {
  stage: DigimonStage;
  name: string;
  englishName: string;
  colorTheme: DigimonColorTheme;
  scale: number;
  moveSpeed: number;
  jumpForce: number;
  baseAttack: number;
  special: SpecialSkillConfig;
  modelPath: string;
  portraitPath: string;
}

export interface DigimonSpec {
  id: DigimonId;
  crestName: string;
  attribute: '疫苗種' | '資料種' | '病毒種';
  roleTag: string;
  maxHp: number;
  avatarSvg: string;
  rookie: DigimonFormConfig;
  mega: DigimonFormConfig;
}

export interface FighterInputState {
  moveX: number; // -1 (left) to 1 (right), relative to camera right
  moveZ: number; // -1 (back) to 1 (forward), relative to camera forward
  jumpPressed: boolean; // edge-triggered single jump
  dashPressed: boolean; // edge-triggered dash / dodge
  lightAttackPressed: boolean; // edge-triggered J
  specialPressed: boolean; // edge-triggered K
  guardHeld: boolean; // held L
  evolvePressed: boolean; // edge-triggered E
}

export interface ControllerContext {
  selfPosition: THREE.Vector3;
  opponentPosition: THREE.Vector3;
  cameraForward: THREE.Vector3;
  cameraRight: THREE.Vector3;
  selfHpRatio: number;
  selfEp: number;
  selfAction: FighterAction;
  selfSpecialCooldown: number;
  selfIsMega: boolean;
  opponentAction: FighterAction;
  incomingProjectileDist: number;
  arenaRadius: number;
}

export interface FighterController {
  readonly label: string;
  readonly isAI: boolean;
  update(dt: number, ctx: ControllerContext): FighterInputState;
  reset(): void;
  dispose(): void;
}

export interface FighterHudState {
  slot: FighterSlot;
  digimonId: DigimonId;
  displayName: string;
  baseName: string;
  megaName: string;
  specialName: string;
  crestName: string;
  portraitPath: string;
  avatarSvg: string;
  accentColor: string;
  hp: number;
  maxHp: number;
  ep: number;
  maxEp: number;
  isMega: boolean;
  megaTimeRatio: number;
  specialCooldownRatio: number;
  action: FighterAction;
  comboCount: number;
  isGuarding: boolean;
  isAI: boolean;
}

export type MatchPhase = 'intro' | 'fighting' | 'ko' | 'timeup';

export interface MatchResult {
  reason: 'ko' | 'timeup';
  winnerSlot: FighterSlot | 'draw';
  winnerName: string;
  loserName: string;
}

export interface BattleEventBanner {
  id: number;
  title: string;
  subtitle: string;
  accentColor: string;
  duration: number;
}

export interface BattleHudSnapshot {
  phase: MatchPhase;
  timerSeconds: number;
  introText: string;
  p1: FighterHudState;
  p2: FighterHudState;
  result: MatchResult | null;
  banner: BattleEventBanner | null;
}

export interface MatchConfig {
  mode: GameMode;
  p1Id: DigimonId;
  p2Id: DigimonId;
}
