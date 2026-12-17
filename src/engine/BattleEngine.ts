import * as THREE from 'three';
import { getDigimonSpec } from '../data/digimonRoster';
import { AIController } from '../controllers/AIController';
import {
  KeyboardFighterController,
  P1_KEY_BINDINGS,
  P2_KEY_BINDINGS,
} from '../controllers/KeyboardController';
import type {
  BattleEventBanner,
  BattleHudSnapshot,
  ControllerContext,
  DigimonId,
  DigimonSpec,
  FighterController,
  FighterSlot,
  MatchConfig,
  MatchPhase,
  MatchResult,
  ProjectileAppearance,
} from '../types/game';
import { ARENA_RADIUS, ArenaBuilder } from './ArenaBuilder';
import { DynamicCamera } from './DynamicCamera';
import { FighterEntity, type FighterTickCallbacks } from './FighterEntity';
import { ProjectileSystem } from './ProjectileSystem';
import { VfxSystem } from './VfxSystem';

const MATCH_TIME_SECONDS = 99;
const MIN_FIGHTER_SEPARATION = 1.65;

export class BattleEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly arena: ArenaBuilder;
  private readonly dynamicCamera: DynamicCamera;
  private readonly vfx: VfxSystem;
  private readonly projectiles: ProjectileSystem;

  private p1: FighterEntity | null = null;
  private p2: FighterEntity | null = null;
  private p1Controller: FighterController | null = null;
  private p2Controller: FighterController | null = null;

  private isPreviewMode = true;
  private activeConfig: MatchConfig = {
    mode: '1p_vs_ai',
    p1Id: 'agumon',
    p2Id: 'gabumon',
  };

  private phase: MatchPhase = 'intro';
  private introTimer = 0;
  private matchTimer = MATCH_TIME_SECONDS;
  private result: MatchResult | null = null;
  private banner: BattleEventBanner | null = null;
  private bannerRemaining = 0;
  private bannerIdSeq = 1;

  private rafId = 0;
  private lastTimestamp = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;

  private readonly onHudUpdate: (snapshot: BattleHudSnapshot) => void;
  private readonly onResizeBound: () => void;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: BattleHudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    this.scene = new THREE.Scene();

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.dynamicCamera = new DynamicCamera(aspect);
    this.arena = new ArenaBuilder(this.scene);
    this.vfx = new VfxSystem(this.scene);
    this.projectiles = new ProjectileSystem(this.scene);

    this.onResizeBound = this.handleResize.bind(this);
    window.addEventListener('resize', this.onResizeBound);

    this.setPreviewFighters(this.activeConfig.p1Id, this.activeConfig.p2Id);
    this.startLoop();
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.dynamicCamera.resize(w / h);
  }

  private clearFightersAndControllers(): void {
    if (this.p1) {
      this.p1.dispose(this.scene);
      this.p1 = null;
    }
    if (this.p2) {
      this.p2.dispose(this.scene);
      this.p2 = null;
    }
    if (this.p1Controller) {
      this.p1Controller.dispose();
      this.p1Controller = null;
    }
    if (this.p2Controller) {
      this.p2Controller.dispose();
      this.p2Controller = null;
    }
    this.projectiles.clear();
    this.vfx.clear();
  }

  /**
   * Renders the selected 1P and Opponent Digimon live on the 3D arena while on the Character Select screen.
   */
  public setPreviewFighters(p1Id: DigimonId, p2Id: DigimonId): void {
    this.isPreviewMode = true;
    this.activeConfig = { ...this.activeConfig, p1Id, p2Id };
    this.clearFightersAndControllers();

    const p1Spec = getDigimonSpec(p1Id);
    const p2Spec = getDigimonSpec(p2Id);

    this.p1 = new FighterEntity('p1', p1Spec, this.scene, new THREE.Vector3(-4.2, 0, 1.2), Math.PI * 0.42);
    this.p2 = new FighterEntity('p2', p2Spec, this.scene, new THREE.Vector3(4.2, 0, -1.2), -Math.PI * 0.58);
  }

  public startMatch(config: MatchConfig): void {
    this.activeConfig = { ...config };
    this.isPreviewMode = false;
    this.clearFightersAndControllers();

    const p1Spec = getDigimonSpec(config.p1Id);
    const p2Spec = getDigimonSpec(config.p2Id);

    this.p1 = new FighterEntity('p1', p1Spec, this.scene, new THREE.Vector3(-5.8, 0, 0), Math.PI / 2);
    this.p2 = new FighterEntity('p2', p2Spec, this.scene, new THREE.Vector3(5.8, 0, 0), -Math.PI / 2);

    this.p1Controller = new KeyboardFighterController('1P', P1_KEY_BINDINGS);
    this.p2Controller =
      config.mode === '1p_vs_2p'
        ? new KeyboardFighterController('2P', P2_KEY_BINDINGS)
        : new AIController();

    this.dynamicCamera.setMode(config.mode);
    this.dynamicCamera.snapToFighters(this.p1.position, this.p2.position);

    this.phase = 'intro';
    this.introTimer = 1.65;
    this.matchTimer = MATCH_TIME_SECONDS;
    this.result = null;
    this.banner = null;
    this.bannerRemaining = 0;

    this.emitHud();
  }

  public rematch(): void {
    this.startMatch(this.activeConfig);
  }

  public returnToSelectPreview(): void {
    this.setPreviewFighters(this.activeConfig.p1Id, this.activeConfig.p2Id);
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number): void => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;
      this.elapsed += dt;

      this.update(dt);
      this.renderer.render(this.scene, this.dynamicCamera.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    this.arena.update(dt, this.elapsed);
    this.vfx.update(dt);

    if (this.isPreviewMode) {
      this.updatePreview(dt);
      return;
    }

    if (!this.p1 || !this.p2 || !this.p1Controller || !this.p2Controller) return;

    if (this.bannerRemaining > 0) {
      this.bannerRemaining -= dt;
      if (this.bannerRemaining <= 0) {
        this.banner = null;
      }
    }

    if (this.phase === 'intro') {
      this.introTimer -= dt;
      if (this.introTimer <= 0) {
        this.phase = 'fighting';
      }
    } else if (this.phase === 'fighting') {
      this.matchTimer = Math.max(0, this.matchTimer - dt);
      if (this.matchTimer <= 0) {
        this.finishMatchByTimeUp();
      }
    }

    const basis = this.dynamicCamera.getBasis();
    const fightingActive = this.phase === 'fighting';

    const p1Ctx = this.buildControllerContext(this.p1, this.p2, basis.forward, basis.right);
    const p2Ctx = this.buildControllerContext(this.p2, this.p1, basis.forward, basis.right);

    const p1Input = fightingActive ? this.p1Controller.update(dt, p1Ctx) : null;
    const p2Input = fightingActive ? this.p2Controller.update(dt, p2Ctx) : null;

    const callbacks: FighterTickCallbacks = {
      onMeleeStrike: (evt) => this.resolveMeleeStrike(evt),
      onSpecialFire: (evt) => this.handleSpecialFire(evt),
      onDash: (pos, color) => this.vfx.spawnDashRing(pos, color),
      onMegaEvolve: (slot, spec, pos) => this.handleMegaEvolve(slot, spec, pos),
      onBoundaryHit: (pos) => this.arena.triggerBoundaryPulse(pos),
    };

    this.p1.update(dt, this.elapsed, p1Input, basis.forward, basis.right, this.p2.position, callbacks);
    this.p2.update(dt, this.elapsed, p2Input, basis.forward, basis.right, this.p1.position, callbacks);

    // Prevent fighters from clipping through one another
    this.resolveBodyOverlap(this.p1, this.p2);

    // Update ranged projectiles
    this.projectiles.update(dt, this.p1.position, this.p2.position, (proj, targetSlot) => {
      if (this.phase !== 'fighting' || !this.p1 || !this.p2) return;
      const attacker = proj.owner === 'p1' ? this.p1 : this.p2;
      const defender = targetSlot === 'p1' ? this.p1 : this.p2;

      const knockDir = new THREE.Vector3(proj.velocity.x, 0, proj.velocity.z);
      if (knockDir.lengthSq() < 0.01) {
        knockDir.subVectors(defender.position, attacker.position).setY(0);
      }
      knockDir.normalize();

      const res = defender.takeDamage(proj.damage, knockDir, proj.isMega ? 12.5 : 8.5);
      const hitPos = new THREE.Vector3(defender.position.x, defender.position.y + 1.25, defender.position.z);

      if (res.evaded) {
        this.vfx.spawnDashRing(defender.position, '#f8fafc');
        return;
      }

      if (res.blocked) {
        this.vfx.spawnGuardFlash(hitPos);
        this.dynamicCamera.addShake(0.16, 0.14);
      } else {
        attacker.registerComboHit();
        attacker.addEp(8);
        this.vfx.spawnHitSparks(hitPos, proj.color, proj.isMega);
        this.dynamicCamera.addShake(proj.isMega ? 0.52 : 0.3, 0.22);
      }

      if (res.koTriggered) {
        this.finishMatchByKo(attacker, defender);
      }
    });

    this.dynamicCamera.update(dt, this.p1.position, this.p2.position);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 1 / 30) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updatePreview(dt: number): void {
    const orbitAngle = this.elapsed * 0.24;
    const camRadius = 12.8;
    this.dynamicCamera.camera.position.set(
      Math.sin(orbitAngle) * camRadius,
      5.2 + Math.sin(this.elapsed * 0.5) * 0.45,
      Math.cos(orbitAngle) * camRadius
    );
    this.dynamicCamera.camera.lookAt(0, 1.5, 0);

    if (this.p1 && this.p2) {
      this.p1.rig.updateAnimation(dt, this.elapsed, 'idle', 0, 0, true, false);
      this.p2.rig.updateAnimation(dt, this.elapsed + 1.1, 'idle', 0, 0, true, false);
    }
  }

  private buildControllerContext(
    self: FighterEntity,
    opponent: FighterEntity,
    cameraForward: THREE.Vector3,
    cameraRight: THREE.Vector3
  ): ControllerContext {
    return {
      selfPosition: self.position.clone(),
      opponentPosition: opponent.position.clone(),
      cameraForward: cameraForward.clone(),
      cameraRight: cameraRight.clone(),
      selfHpRatio: self.hp / self.maxHp,
      selfEp: self.ep,
      selfAction: self.action,
      selfSpecialCooldown: self.specialCooldown,
      selfIsMega: self.isMega,
      opponentAction: opponent.action,
      incomingProjectileDist: this.projectiles.getNearestIncomingDistance(self.slot, self.position),
      arenaRadius: ARENA_RADIUS,
    };
  }

  private resolveMeleeStrike(evt: {
    attackerSlot: FighterSlot;
    comboStep: 1 | 2 | 3;
    damage: number;
    range: number;
    knockback: number;
    origin: THREE.Vector3;
    facingDir: THREE.Vector3;
    color: string;
  }): void {
    if (this.phase !== 'fighting' || !this.p1 || !this.p2) return;
    const attacker = evt.attackerSlot === 'p1' ? this.p1 : this.p2;
    const defender = evt.attackerSlot === 'p1' ? this.p2 : this.p1;

    const toDef = new THREE.Vector3().subVectors(defender.position, attacker.position);
    const verticalDiff = Math.abs(toDef.y);
    const flatDist = Math.hypot(toDef.x, toDef.z);

    if (flatDist > evt.range || verticalDiff > 2.3) return;

    // Require opponent to be broadly in front of attacker
    if (flatDist > 0.35) {
      const flatDir = new THREE.Vector3(toDef.x / flatDist, 0, toDef.z / flatDist);
      if (flatDir.dot(evt.facingDir) < 0.22) return;
    }

    const knockDir =
      flatDist > 0.1
        ? new THREE.Vector3(toDef.x / flatDist, 0, toDef.z / flatDist)
        : evt.facingDir.clone();

    const res = defender.takeDamage(evt.damage, knockDir, evt.knockback);
    const impactPos = new THREE.Vector3(
      (attacker.position.x + defender.position.x) * 0.5,
      defender.position.y + 1.25,
      (attacker.position.z + defender.position.z) * 0.5
    );

    if (res.evaded) {
      this.vfx.spawnDashRing(defender.position, '#f8fafc');
      return;
    }

    if (res.blocked) {
      this.vfx.spawnGuardFlash(impactPos);
      this.dynamicCamera.addShake(0.14, 0.12);
    } else {
      attacker.registerComboHit();
      attacker.addEp(evt.comboStep === 3 ? 16 : 11);
      this.vfx.spawnHitSparks(impactPos, evt.color, evt.comboStep === 3);
      this.dynamicCamera.addShake(evt.comboStep === 3 ? 0.45 : 0.2, evt.comboStep === 3 ? 0.22 : 0.12);
    }

    if (res.koTriggered) {
      this.finishMatchByKo(attacker, defender);
    }
  }

  private handleSpecialFire(evt: {
    attackerSlot: FighterSlot;
    origin: THREE.Vector3;
    direction: THREE.Vector3;
    damage: number;
    appearance: ProjectileAppearance;
    isMega: boolean;
  }): void {
    if (!this.p1 || !this.p2) return;
    this.projectiles.spawn({
      owner: evt.attackerSlot,
      origin: evt.origin,
      direction: evt.direction,
      appearance: evt.appearance,
      damage: evt.damage,
      isMega: evt.isMega,
    });
  }

  private handleMegaEvolve(slot: FighterSlot, spec: DigimonSpec, pos: THREE.Vector3): void {
    this.vfx.spawnEvolutionBurst(pos, spec.mega.colorTheme.aura);
    this.dynamicCamera.triggerFocusZoom(pos, 0.85);
    this.dynamicCamera.addShake(0.55, 0.35);

    this.banner = {
      id: this.bannerIdSeq++,
      title: `究極進化！${spec.mega.name}`,
      subtitle: `${slot === 'p1' ? '1P' : this.activeConfig.mode === '1p_vs_2p' ? '2P' : 'AI'}・${spec.rookie.name} ➔ ${spec.mega.name}（${spec.mega.special.name} 解鎖）`,
      accentColor: spec.mega.colorTheme.aura,
      duration: 2.3,
    };
    this.bannerRemaining = 2.3;
    this.emitHud();
  }

  private resolveBodyOverlap(a: FighterEntity, b: FighterEntity): void {
    const dx = b.position.x - a.position.x;
    const dz = b.position.z - a.position.z;
    const dy = Math.abs(b.position.y - a.position.y);
    if (dy > 2.2) return;

    const dist = Math.hypot(dx, dz);
    if (dist < MIN_FIGHTER_SEPARATION) {
      const push = (MIN_FIGHTER_SEPARATION - dist) * 0.5;
      const nx = dist > 0.001 ? dx / dist : 1;
      const nz = dist > 0.001 ? dz / dist : 0;
      a.position.x -= nx * push;
      a.position.z -= nz * push;
      b.position.x += nx * push;
      b.position.z += nz * push;
    }
  }

  private finishMatchByKo(winner: FighterEntity, loser: FighterEntity): void {
    this.phase = 'ko';
    this.dynamicCamera.addShake(0.7, 0.45);
    this.result = {
      reason: 'ko',
      winnerSlot: winner.slot,
      winnerName: winner.displayName,
      loserName: loser.displayName,
    };
    this.emitHud();
  }

  private finishMatchByTimeUp(): void {
    if (!this.p1 || !this.p2) return;
    this.phase = 'timeup';
    const p1Ratio = this.p1.hp / this.p1.maxHp;
    const p2Ratio = this.p2.hp / this.p2.maxHp;
    if (Math.abs(p1Ratio - p2Ratio) < 0.001) {
      this.result = {
        reason: 'timeup',
        winnerSlot: 'draw',
        winnerName: '平手',
        loserName: '',
      };
    } else if (p1Ratio > p2Ratio) {
      this.result = {
        reason: 'timeup',
        winnerSlot: 'p1',
        winnerName: this.p1.displayName,
        loserName: this.p2.displayName,
      };
    } else {
      this.result = {
        reason: 'timeup',
        winnerSlot: 'p2',
        winnerName: this.p2.displayName,
        loserName: this.p1.displayName,
      };
    }
    this.emitHud();
  }

  private emitHud(): void {
    if (!this.p1 || !this.p2 || !this.p1Controller || !this.p2Controller) return;
    let introText = '';
    if (this.phase === 'intro') {
      introText = this.introTimer > 0.55 ? 'READY...' : 'FIGHT!';
    }
    this.onHudUpdate({
      phase: this.phase,
      timerSeconds: Math.ceil(this.matchTimer),
      introText,
      p1: this.p1.toHudState(this.p1Controller.isAI),
      p2: this.p2.toHudState(this.p2Controller.isAI),
      result: this.result,
      banner: this.banner,
    });
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    this.clearFightersAndControllers();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
