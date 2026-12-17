import * as THREE from 'three';
import type { ControllerContext, FighterController, FighterInputState } from '../types/game';

/**
 * Reactive 3D arena fighting AI:
 * - Approaches, circles at combat range, performs 2-3 hit combos, launches specials,
 *   guards/dodges incoming attacks, and activates Mega Evolution when EP hits 100%.
 */
export class AIController implements FighterController {
  public readonly label = 'CPU';
  public readonly isAI = true;

  private decisionTimer = 0;
  private strafeSign = 1;
  private guardTimer = 0;
  private comboBurstRemaining = 0;
  private comboPressCooldown = 0;
  private specialPauseTimer = 0.8;

  public update(dt: number, ctx: ControllerContext): FighterInputState {
    const input: FighterInputState = {
      moveX: 0,
      moveZ: 0,
      jumpPressed: false,
      dashPressed: false,
      lightAttackPressed: false,
      specialPressed: false,
      guardHeld: false,
      evolvePressed: false,
    };

    this.decisionTimer -= dt;
    if (this.guardTimer > 0) this.guardTimer -= dt;
    if (this.comboPressCooldown > 0) this.comboPressCooldown -= dt;
    if (this.specialPauseTimer > 0) this.specialPauseTimer -= dt;

    // 1. Trigger Mega Evolution as soon as EP reaches 100%
    if (!ctx.selfIsMega && ctx.selfEp >= 100 && ctx.selfAction !== 'hitstun') {
      input.evolvePressed = true;
      return input;
    }

    const toOpp = new THREE.Vector3(
      ctx.opponentPosition.x - ctx.selfPosition.x,
      0,
      ctx.opponentPosition.z - ctx.selfPosition.z
    );
    const dist = toOpp.length();
    const dirToOpp = dist > 0.05 ? toOpp.clone().normalize() : new THREE.Vector3(0, 0, 1);

    // Project desired world movement direction onto camera basis
    const desiredWorldDir = new THREE.Vector3();

    // 2. React to incoming projectile (dodge or guard)
    if (ctx.incomingProjectileDist < 6.2) {
      const side = new THREE.Vector3(-dirToOpp.z, 0, dirToOpp.x).multiplyScalar(this.strafeSign);
      desiredWorldDir.copy(side);
      if (ctx.incomingProjectileDist < 4.2 && Math.random() < 0.35) {
        input.dashPressed = true;
      } else {
        this.guardTimer = Math.max(this.guardTimer, 0.35);
      }
    }

    // 3. Periodic tactical decisions
    if (this.decisionTimer <= 0) {
      this.decisionTimer = 0.24 + Math.random() * 0.26;
      if (Math.random() < 0.32) {
        this.strafeSign = -this.strafeSign;
      }

      const oppAttacking =
        ctx.opponentAction === 'attack1' ||
        ctx.opponentAction === 'attack2' ||
        ctx.opponentAction === 'attack3';

      if (oppAttacking && dist < 3.8 && Math.random() < 0.45) {
        this.guardTimer = 0.38 + Math.random() * 0.25;
      } else if (dist <= 3.0 && this.comboBurstRemaining <= 0 && Math.random() < 0.68) {
        this.comboBurstRemaining = Math.random() < 0.55 ? 3 : 2;
      } else if (
        dist > 4.8 &&
        dist < 16 &&
        ctx.selfSpecialCooldown <= 0 &&
        (ctx.selfIsMega || ctx.selfEp >= 20) &&
        this.specialPauseTimer <= 0 &&
        Math.random() < 0.52
      ) {
        input.specialPressed = true;
        this.specialPauseTimer = 1.6 + Math.random() * 1.1;
      } else if (dist > 7.5 && Math.random() < 0.22) {
        input.dashPressed = true;
      } else if (Math.random() < 0.08) {
        input.jumpPressed = true;
      }
    }

    // 4. Execute guard if active
    if (this.guardTimer > 0) {
      input.guardHeld = true;
      return input;
    }

    // 5. Execute melee combo burst
    if (this.comboBurstRemaining > 0 && dist <= 3.5) {
      if (this.comboPressCooldown <= 0) {
        input.lightAttackPressed = true;
        this.comboBurstRemaining -= 1;
        this.comboPressCooldown = 0.22;
      }
    } else if (dist > 4.2) {
      this.comboBurstRemaining = 0;
    }

    // 6. Positioning movement (approach, strafe, avoid crowding edge)
    if (desiredWorldDir.lengthSq() < 0.01) {
      const side = new THREE.Vector3(-dirToOpp.z, 0, dirToOpp.x).multiplyScalar(this.strafeSign);
      if (dist > 3.1) {
        desiredWorldDir.copy(dirToOpp).multiplyScalar(0.85).addScaledVector(side, 0.42);
      } else if (dist < 1.8) {
        desiredWorldDir.copy(dirToOpp).multiplyScalar(-0.45).addScaledVector(side, 0.85);
      } else {
        desiredWorldDir.copy(side).multiplyScalar(0.75).addScaledVector(dirToOpp, 0.25);
      }
    }

    // Gentle nudge back toward center if right on the ring edge
    const radialDist = Math.hypot(ctx.selfPosition.x, ctx.selfPosition.z);
    if (radialDist > ctx.arenaRadius - 2.4) {
      desiredWorldDir.add(
        new THREE.Vector3(-ctx.selfPosition.x, 0, -ctx.selfPosition.z).normalize().multiplyScalar(0.65)
      );
    }

    if (desiredWorldDir.lengthSq() > 0.001) {
      desiredWorldDir.normalize();
      input.moveX = THREE.MathUtils.clamp(desiredWorldDir.dot(ctx.cameraRight), -1, 1);
      input.moveZ = THREE.MathUtils.clamp(desiredWorldDir.dot(ctx.cameraForward), -1, 1);
    }

    return input;
  }

  public reset(): void {
    this.decisionTimer = 0.2;
    this.guardTimer = 0;
    this.comboBurstRemaining = 0;
    this.comboPressCooldown = 0;
    this.specialPauseTimer = 0.9;
  }

  public dispose(): void {
    this.reset();
  }
}
