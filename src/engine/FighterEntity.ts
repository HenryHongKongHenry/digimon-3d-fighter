import * as THREE from 'three';
import { getActiveDigimonForm } from '../data/digimonRoster';
import type {
  DigimonFormConfig,
  DigimonSpec,
  FighterAction,
  FighterHudState,
  FighterInputState,
  FighterSlot,
  ProjectileAppearance,
} from '../types/game';
import { ARENA_RADIUS } from './ArenaBuilder';
import { createDigimonModelRig, type DigimonModelRig } from './DigimonModelFactory';

const GRAVITY = -34;
const FIGHTER_RADIUS = 0.9;
const MAX_EP = 100;
const MEGA_DURATION = 15.0; // seconds while EP drains 100 -> 0

export interface MeleeAttackEvent {
  attackerSlot: FighterSlot;
  comboStep: 1 | 2 | 3;
  damage: number;
  range: number;
  knockback: number;
  origin: THREE.Vector3;
  facingDir: THREE.Vector3;
  color: string;
}

export interface SpecialAttackEvent {
  attackerSlot: FighterSlot;
  origin: THREE.Vector3;
  direction: THREE.Vector3;
  damage: number;
  appearance: ProjectileAppearance;
  isMega: boolean;
}

export interface FighterTickCallbacks {
  onMeleeStrike: (evt: MeleeAttackEvent) => void;
  onSpecialFire: (evt: SpecialAttackEvent) => void;
  onDash: (pos: THREE.Vector3, color: string) => void;
  onMegaEvolve: (slot: FighterSlot, spec: DigimonSpec, pos: THREE.Vector3) => void;
  onBoundaryHit: (pos: THREE.Vector3) => void;
}

export class FighterEntity {
  public readonly slot: FighterSlot;
  public readonly spec: DigimonSpec;
  public readonly rig: DigimonModelRig;

  public readonly position = new THREE.Vector3();
  public readonly velocity = new THREE.Vector3();
  public facingYaw = 0;

  public hp: number;
  public readonly maxHp: number;
  public ep = 25;
  public isMega = false;

  public action: FighterAction = 'idle';
  private actionTimer = 0;
  private actionDuration = 0.1;
  private meleeHitEmitted = false;
  private specialFired = false;
  private queuedCombo = false;

  public comboCount = 0;
  private comboResetTimer = 0;

  public specialCooldown = 0;
  private dashCooldown = 0;
  private invulnTimer = 0;
  private hitFlashTimer = 0;
  private boundaryPulseCooldown = 0;
  private airDashUsed = false;

  public isGrounded = true;

  constructor(slot: FighterSlot, spec: DigimonSpec, scene: THREE.Scene, startPos: THREE.Vector3, facingYaw: number) {
    this.slot = slot;
    this.spec = spec;
    this.maxHp = spec.maxHp;
    this.hp = this.maxHp;
    this.position.copy(startPos);
    this.facingYaw = facingYaw;

    this.rig = createDigimonModelRig(spec, slot);
    this.rig.root.position.copy(startPos);
    this.rig.root.rotation.y = facingYaw;
    scene.add(this.rig.root);
  }

  public get activeForm(): DigimonFormConfig {
    return getActiveDigimonForm(this.spec, this.isMega);
  }

  public get displayName(): string {
    return this.activeForm.name;
  }

  public get activeSpecialName(): string {
    return this.activeForm.special.name;
  }

  public get isInvulnerable(): boolean {
    return this.invulnTimer > 0 || this.action === 'evolve' || this.action === 'ko';
  }

  public get isGuarding(): boolean {
    return this.action === 'guard';
  }

  public getForwardDir(): THREE.Vector3 {
    return new THREE.Vector3(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw));
  }

  public faceTowards(targetPos: THREE.Vector3, dt?: number): void {
    const dx = targetPos.x - this.position.x;
    const dz = targetPos.z - this.position.z;
    if (dx * dx + dz * dz < 0.0001) return;
    const desiredYaw = Math.atan2(dx, dz);
    if (dt === undefined) {
      this.facingYaw = desiredYaw;
    } else {
      let diff = desiredYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, dt * 14);
    }
  }

  public addEp(amount: number): void {
    if (this.isMega || this.action === 'ko') return;
    this.ep = THREE.MathUtils.clamp(this.ep + amount, 0, MAX_EP);
  }

  public registerComboHit(): void {
    this.comboCount += 1;
    this.comboResetTimer = 2.0;
  }

  public takeDamage(
    rawDamage: number,
    knockbackDir: THREE.Vector3,
    knockbackForce: number
  ): { appliedDamage: number; blocked: boolean; evaded: boolean; koTriggered: boolean } {
    if (this.isInvulnerable) {
      return { appliedDamage: 0, blocked: false, evaded: true, koTriggered: false };
    }

    const blocked = this.action === 'guard';
    const multiplier = blocked ? 0.25 : 1.0;
    const appliedDamage = Math.max(1, Math.round(rawDamage * multiplier));

    this.hp = Math.max(0, this.hp - appliedDamage);
    this.addEp(blocked ? 5 : 8);

    if (this.hp <= 0) {
      this.action = 'ko';
      this.actionTimer = 0;
      this.actionDuration = 1.0;
      this.velocity.set(knockbackDir.x * 7, 6.5, knockbackDir.z * 7);
      this.isGrounded = false;
      this.hitFlashTimer = 0.25;
      return { appliedDamage, blocked, evaded: false, koTriggered: true };
    }

    if (blocked) {
      this.velocity.x = knockbackDir.x * knockbackForce * 0.32;
      this.velocity.z = knockbackDir.z * knockbackForce * 0.32;
    } else {
      this.action = 'hitstun';
      this.actionTimer = 0;
      this.actionDuration = knockbackForce > 9 ? 0.34 : 0.22;
      this.queuedCombo = false;
      this.hitFlashTimer = 0.16;
      this.velocity.x = knockbackDir.x * knockbackForce;
      this.velocity.z = knockbackDir.z * knockbackForce;
      if (knockbackForce > 10) {
        this.velocity.y = 5.2;
        this.isGrounded = false;
      }
    }

    return { appliedDamage, blocked, evaded: false, koTriggered: false };
  }

  public update(
    dt: number,
    elapsed: number,
    input: FighterInputState | null,
    cameraForward: THREE.Vector3,
    cameraRight: THREE.Vector3,
    opponentPos: THREE.Vector3,
    callbacks: FighterTickCallbacks
  ): void {
    if (this.specialCooldown > 0) this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.boundaryPulseCooldown > 0) this.boundaryPulseCooldown = Math.max(0, this.boundaryPulseCooldown - dt);

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboCount = 0;
    }

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      this.rig.setHitFlash(this.hitFlashTimer / 0.18);
    } else {
      this.rig.setHitFlash(0);
    }

    if (this.action !== 'ko' && input !== null) {
      if (this.isMega) {
        this.ep = Math.max(0, this.ep - (MAX_EP / MEGA_DURATION) * dt);
        if (this.ep <= 0) {
          this.isMega = false;
          this.rig.setMega(false);
        }
      } else {
        this.addEp(3.2 * dt);
      }
    }

    const form = this.activeForm;

    const moveDir = new THREE.Vector3();
    if (input) {
      moveDir
        .addScaledVector(cameraRight, input.moveX)
        .addScaledVector(cameraForward, input.moveZ);
      if (moveDir.lengthSq() > 0.001) {
        moveDir.normalize();
      }
    }

    if (this.action === 'ko') {
      this.velocity.x *= Math.exp(-4.5 * dt);
      this.velocity.z *= Math.exp(-4.5 * dt);
    } else if (input === null) {
      this.action = 'idle';
      this.velocity.x *= Math.exp(-10 * dt);
      this.velocity.z *= Math.exp(-10 * dt);
      this.faceTowards(opponentPos, dt);
    } else {
      const canActFreely =
        this.action === 'idle' ||
        this.action === 'move' ||
        this.action === 'jump' ||
        this.action === 'guard';

      if (input.evolvePressed && !this.isMega && this.ep >= MAX_EP - 0.5 && this.action !== 'hitstun' && this.action !== 'evolve') {
        this.isMega = true;
        this.ep = MAX_EP;
        this.action = 'evolve';
        this.actionTimer = 0;
        this.actionDuration = 0.65;
        this.invulnTimer = 0.9;
        this.velocity.set(0, 0, 0);
        this.faceTowards(opponentPos);
        this.rig.setMega(true);
        callbacks.onMegaEvolve(this.slot, this.spec, this.position.clone());
      } else if (this.action === 'evolve') {
        this.actionTimer += dt;
        if (this.actionTimer >= this.actionDuration) {
          this.action = 'idle';
        }
      } else if (this.action === 'hitstun') {
        this.actionTimer += dt;
        this.velocity.x *= Math.exp(-7 * dt);
        this.velocity.z *= Math.exp(-7 * dt);
        if (this.actionTimer >= this.actionDuration) {
          this.action = 'idle';
        }
      } else if (this.action === 'dash') {
        this.actionTimer += dt;
        if (this.actionTimer >= this.actionDuration) {
          this.action = this.isGrounded ? 'idle' : 'jump';
        }
      } else if (this.action === 'attack1' || this.action === 'attack2' || this.action === 'attack3') {
        this.actionTimer += dt;
        this.velocity.x *= Math.exp(-11 * dt);
        this.velocity.z *= Math.exp(-11 * dt);

        if (input.lightAttackPressed && this.action !== 'attack3' && this.actionTimer > this.actionDuration * 0.25) {
          this.queuedCombo = true;
        }

        const hitMoment = this.actionDuration * 0.42;
        if (!this.meleeHitEmitted && this.actionTimer >= hitMoment) {
          this.meleeHitEmitted = true;
          const comboStep: 1 | 2 | 3 =
            this.action === 'attack1' ? 1 : this.action === 'attack2' ? 2 : 3;
          const stepMult = comboStep === 1 ? 1.0 : comboStep === 2 ? 1.15 : 1.55;
          const knockback = comboStep === 3 ? 13.5 : comboStep === 2 ? 5.2 : 3.8;
          callbacks.onMeleeStrike({
            attackerSlot: this.slot,
            comboStep,
            damage: Math.round(form.baseAttack * stepMult),
            range: 2.85 * form.scale + (comboStep === 3 ? 0.45 : 0),
            knockback,
            origin: this.position.clone(),
            facingDir: this.getForwardDir(),
            color: this.isMega ? form.colorTheme.aura : form.colorTheme.accent,
          });
        }

        if (this.actionTimer >= this.actionDuration) {
          if (this.queuedCombo && this.action === 'attack1') {
            this.startMeleeAttack('attack2', opponentPos);
          } else if (this.queuedCombo && this.action === 'attack2') {
            this.startMeleeAttack('attack3', opponentPos);
          } else {
            this.action = this.isGrounded ? 'idle' : 'jump';
            this.queuedCombo = false;
          }
        }
      } else if (this.action === 'special') {
        this.actionTimer += dt;
        this.velocity.x *= Math.exp(-10 * dt);
        this.velocity.z *= Math.exp(-10 * dt);
        this.faceTowards(opponentPos, dt * 2);

        if (!this.specialFired && this.actionTimer >= this.actionDuration * 0.35) {
          this.specialFired = true;
          const launchY = 1.35 * form.scale;
          const dir = new THREE.Vector3(
            opponentPos.x - this.position.x,
            opponentPos.y + 1.2 - (this.position.y + launchY),
            opponentPos.z - this.position.z
          );
          if (dir.lengthSq() < 0.01) dir.copy(this.getForwardDir());
          dir.normalize();
          const origin = this.position
            .clone()
            .add(new THREE.Vector3(0, launchY, 0))
            .addScaledVector(this.getForwardDir(), 1.1 * form.scale);

          callbacks.onSpecialFire({
            attackerSlot: this.slot,
            origin,
            direction: dir,
            damage: form.special.damage,
            appearance: form.special.projectile,
            isMega: this.isMega,
          });
        }

        if (this.actionTimer >= this.actionDuration) {
          this.action = this.isGrounded ? 'idle' : 'jump';
        }
      } else if (canActFreely) {
        if (input.dashPressed && this.dashCooldown <= 0 && (this.isGrounded || !this.airDashUsed)) {
          const dashDir = moveDir.lengthSq() > 0.01 ? moveDir.clone() : this.getForwardDir();
          const dashSpeed = form.moveSpeed * 2.45;
          this.velocity.x = dashDir.x * dashSpeed;
          this.velocity.z = dashDir.z * dashSpeed;
          if (!this.isGrounded) {
            this.velocity.y = Math.max(this.velocity.y, 2.5);
            this.airDashUsed = true;
          }
          this.facingYaw = Math.atan2(dashDir.x, dashDir.z);
          this.action = 'dash';
          this.actionTimer = 0;
          this.actionDuration = 0.23;
          this.invulnTimer = 0.28;
          this.dashCooldown = 0.55;
          callbacks.onDash(this.position.clone(), form.colorTheme.aura);
        } else if (input.guardHeld && this.isGrounded) {
          this.action = 'guard';
          this.velocity.x *= Math.exp(-14 * dt);
          this.velocity.z *= Math.exp(-14 * dt);
          this.faceTowards(opponentPos, dt);
        } else if (input.lightAttackPressed) {
          this.startMeleeAttack('attack1', opponentPos);
        } else if (input.specialPressed && this.canUseSpecial()) {
          if (!this.isMega && form.special.epCost > 0) {
            this.ep = Math.max(0, this.ep - form.special.epCost);
          }
          this.specialCooldown = form.special.cooldown;
          this.action = 'special';
          this.actionTimer = 0;
          this.actionDuration = 0.42;
          this.specialFired = false;
          this.faceTowards(opponentPos);
        } else {
          if (input.jumpPressed && this.isGrounded) {
            this.velocity.y = form.jumpForce;
            this.isGrounded = false;
            this.action = 'jump';
          }

          const targetSpeed = form.moveSpeed;
          const accel = this.isGrounded ? 16 : 6.5;
          this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, moveDir.x * targetSpeed, 1 - Math.exp(-accel * dt));
          this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, moveDir.z * targetSpeed, 1 - Math.exp(-accel * dt));

          if (moveDir.lengthSq() > 0.04) {
            const moveYaw = Math.atan2(moveDir.x, moveDir.z);
            let diff = moveYaw - this.facingYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            this.facingYaw += diff * Math.min(1, dt * 12);
            if (this.isGrounded) this.action = 'move';
          } else {
            this.faceTowards(opponentPos, dt * 0.75);
            if (this.isGrounded) this.action = 'idle';
          }
        }
      }
    }

    if (!this.isGrounded) {
      this.velocity.y += GRAVITY * dt;
    }

    this.position.addScaledVector(this.velocity, dt);

    if (this.position.y <= 0) {
      this.position.y = 0;
      this.velocity.y = 0;
      this.isGrounded = true;
      this.airDashUsed = false;
      if (this.action === 'jump') {
        this.action = 'idle';
      }
    }

    const maxAllowedRadius = ARENA_RADIUS - FIGHTER_RADIUS;
    const flatDist = Math.hypot(this.position.x, this.position.z);
    if (flatDist > maxAllowedRadius) {
      const nx = this.position.x / flatDist;
      const nz = this.position.z / flatDist;
      this.position.x = nx * maxAllowedRadius;
      this.position.z = nz * maxAllowedRadius;

      const radialVel = this.velocity.x * nx + this.velocity.z * nz;
      if (radialVel > 0) {
        this.velocity.x -= nx * radialVel * 1.15;
        this.velocity.z -= nz * radialVel * 1.15;
        if (radialVel > 3.5 && this.boundaryPulseCooldown <= 0) {
          this.boundaryPulseCooldown = 0.25;
          callbacks.onBoundaryHit(this.position.clone());
        }
      }
    }

    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.facingYaw;

    const flatSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const progress = this.actionDuration > 0 ? Math.min(1, this.actionTimer / this.actionDuration) : 0;
    this.rig.updateAnimation(
      dt,
      elapsed,
      this.action,
      progress,
      flatSpeed / form.moveSpeed,
      this.isGrounded,
      this.isMega
    );
  }

  public canUseSpecial(): boolean {
    const form = this.activeForm;
    if (this.specialCooldown > 0) return false;
    if (!this.isMega && this.ep < form.special.epCost) return false;
    return true;
  }

  private startMeleeAttack(step: 'attack1' | 'attack2' | 'attack3', opponentPos: THREE.Vector3): void {
    this.action = step;
    this.actionTimer = 0;
    this.actionDuration = step === 'attack1' ? 0.26 : step === 'attack2' ? 0.28 : 0.4;
    this.meleeHitEmitted = false;
    this.queuedCombo = false;
    this.faceTowards(opponentPos);

    const dist = this.position.distanceTo(opponentPos);
    if (dist > 1.8 && dist < 5.5) {
      const fwd = this.getForwardDir();
      const lunge = step === 'attack3' ? 11.5 : 8.5;
      this.velocity.x = fwd.x * lunge;
      this.velocity.z = fwd.z * lunge;
    }
  }

  public toHudState(isAI: boolean): FighterHudState {
    const form = this.activeForm;
    const maxCd = form.special.cooldown;
    return {
      slot: this.slot,
      digimonId: this.spec.id,
      displayName: form.name,
      baseName: this.spec.rookie.name,
      megaName: this.spec.mega.name,
      specialName: form.special.name,
      crestName: this.spec.crestName,
      portraitPath: form.portraitPath,
      avatarSvg: this.spec.avatarSvg,
      accentColor: this.isMega ? form.colorTheme.aura : form.colorTheme.primary,
      hp: this.hp,
      maxHp: this.maxHp,
      ep: Math.round(this.ep),
      maxEp: MAX_EP,
      isMega: this.isMega,
      megaTimeRatio: this.isMega ? this.ep / MAX_EP : 0,
      specialCooldownRatio: maxCd > 0 ? Math.min(1, this.specialCooldown / maxCd) : 0,
      action: this.action,
      comboCount: this.comboCount,
      isGuarding: this.isGuarding,
      isAI,
    };
  }

  public dispose(scene: THREE.Scene): void {
    this.rig.dispose();
    scene.remove(this.rig.root);
    this.rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }
}
