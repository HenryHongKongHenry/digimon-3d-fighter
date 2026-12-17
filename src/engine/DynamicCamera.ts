import * as THREE from 'three';
import type { GameMode } from '../types/game';

export interface CameraBasis {
  forward: THREE.Vector3;
  right: THREE.Vector3;
}

/**
 * Dynamic 3D arena camera inspired by Naruto Ultimate Ninja Storm & Dragon Ball Z:
 * - Tracks both fighters smoothly and adjusts zoom distance automatically.
 * - In 1P vs AI mode, follows behind P1 at an angled combat perspective.
 * - In 1P vs 2P mode, maintains a fair dynamic side-broadcast angle so both players share equal visibility.
 */
export class DynamicCamera {
  public readonly camera: THREE.PerspectiveCamera;
  private mode: GameMode = '1p_vs_ai';
  private readonly currentPos = new THREE.Vector3(0, 7, 15);
  private readonly currentLookAt = new THREE.Vector3(0, 1.5, 0);
  private readonly forwardVec = new THREE.Vector3(0, 0, -1);
  private readonly rightVec = new THREE.Vector3(1, 0, 0);

  private shakeTimer = 0;
  private shakeIntensity = 0;

  private focusTarget: THREE.Vector3 | null = null;
  private focusTimer = 0;

  private preferredSideSign = 1;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(48, aspect, 0.1, 260);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
  }

  public resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public addShake(intensity: number, duration = 0.22): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  public triggerFocusZoom(target: THREE.Vector3, duration = 0.85): void {
    this.focusTarget = target.clone();
    this.focusTimer = duration;
  }

  public snapToFighters(p1Pos: THREE.Vector3, p2Pos: THREE.Vector3): void {
    const { desiredPos, desiredLook } = this.computeTargets(p1Pos, p2Pos);
    this.currentPos.copy(desiredPos);
    this.currentLookAt.copy(desiredLook);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
    this.updateBasis();
  }

  private computeTargets(
    p1Pos: THREE.Vector3,
    p2Pos: THREE.Vector3
  ): { desiredPos: THREE.Vector3; desiredLook: THREE.Vector3 } {
    const mid = new THREE.Vector3().addVectors(p1Pos, p2Pos).multiplyScalar(0.5);
    const toOpponent = new THREE.Vector3(p2Pos.x - p1Pos.x, 0, p2Pos.z - p1Pos.z);
    const flatDist = toOpponent.length();

    const dir = flatDist > 0.05 ? toOpponent.clone().normalize() : new THREE.Vector3(0, 0, -1);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(this.preferredSideSign);

    const maxY = Math.max(p1Pos.y, p2Pos.y);
    const desiredLook = new THREE.Vector3(mid.x, 1.5 + maxY * 0.42, mid.z);

    let desiredPos: THREE.Vector3;

    if (this.mode === '1p_vs_ai') {
      // Naruto Storm / DBZ style angled behind-P1 camera keeping both fighters framed
      const backDist = THREE.MathUtils.clamp(6.8 + flatDist * 0.56, 7.2, 16.5);
      const sideOffset = THREE.MathUtils.clamp(4.6 + flatDist * 0.34, 4.8, 11.5);
      const height = THREE.MathUtils.clamp(4.1 + flatDist * 0.2 + maxY * 0.5, 4.4, 10.5);

      desiredPos = new THREE.Vector3()
        .copy(p1Pos)
        .addScaledVector(dir, -backDist * 0.65)
        .addScaledVector(perp, sideOffset);
      desiredPos.y = height;

      // Bias look slightly toward opponent so P1 sits cleanly in foreground-left
      desiredLook.lerp(new THREE.Vector3(p2Pos.x, p2Pos.y + 1.4, p2Pos.z), 0.18);
    } else {
      // 1P vs 2P symmetric side-view dynamic camera
      const sideDist = THREE.MathUtils.clamp(9.5 + flatDist * 0.85, 10.5, 22.5);
      const height = THREE.MathUtils.clamp(4.8 + flatDist * 0.22 + maxY * 0.5, 5.0, 11.5);
      desiredPos = new THREE.Vector3()
        .copy(mid)
        .addScaledVector(perp, sideDist);
      desiredPos.y = height;
    }

    return { desiredPos, desiredLook };
  }

  public update(dt: number, p1Pos: THREE.Vector3, p2Pos: THREE.Vector3): void {
    let desiredPos: THREE.Vector3;
    let desiredLook: THREE.Vector3;

    if (this.focusTimer > 0 && this.focusTarget) {
      this.focusTimer -= dt;
      const toCam = new THREE.Vector3().subVectors(this.currentPos, this.focusTarget);
      toCam.y = 0;
      if (toCam.lengthSq() < 0.01) toCam.set(0, 0, 1);
      toCam.normalize();
      desiredLook = new THREE.Vector3(this.focusTarget.x, this.focusTarget.y + 1.9, this.focusTarget.z);
      desiredPos = new THREE.Vector3(
        this.focusTarget.x + toCam.x * 6.5,
        this.focusTarget.y + 3.2,
        this.focusTarget.z + toCam.z * 6.5
      );
      if (this.focusTimer <= 0) {
        this.focusTarget = null;
      }
    } else {
      const targets = this.computeTargets(p1Pos, p2Pos);
      desiredPos = targets.desiredPos;
      desiredLook = targets.desiredLook;
    }

    const posAlpha = 1 - Math.exp(-5.4 * dt);
    const lookAlpha = 1 - Math.exp(-7.5 * dt);

    this.currentPos.lerp(desiredPos, posAlpha);
    this.currentLookAt.lerp(desiredLook, lookAlpha);

    // Apply hit camera shake
    const finalPos = this.currentPos.clone();
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer > 0 ? this.shakeIntensity * (this.shakeTimer / 0.25) : 0;
      finalPos.x += (Math.random() - 0.5) * 2 * decay;
      finalPos.y += (Math.random() - 0.5) * 2 * decay;
      finalPos.z += (Math.random() - 0.5) * 2 * decay;
      if (this.shakeTimer <= 0) {
        this.shakeIntensity = 0;
      }
    }

    this.camera.position.copy(finalPos);
    this.camera.lookAt(this.currentLookAt);
    this.updateBasis();
  }

  private updateBasis(): void {
    this.camera.getWorldDirection(this.forwardVec);
    this.forwardVec.y = 0;
    if (this.forwardVec.lengthSq() < 0.0001) {
      this.forwardVec.set(0, 0, -1);
    } else {
      this.forwardVec.normalize();
    }
    this.rightVec.crossVectors(this.forwardVec, THREE.Object3D.DEFAULT_UP).normalize();
  }

  public getBasis(): CameraBasis {
    return {
      forward: this.forwardVec.clone(),
      right: this.rightVec.clone(),
    };
  }
}
