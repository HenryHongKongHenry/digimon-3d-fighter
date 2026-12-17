import * as THREE from 'three';
import type { FighterSlot, ProjectileAppearance } from '../types/game';
import { ARENA_RADIUS } from './ArenaBuilder';

export interface ActiveProjectile {
  id: number;
  owner: FighterSlot;
  mesh: THREE.Group;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  speed: number;
  homingStrength: number;
  damage: number;
  radius: number;
  color: string;
  age: number;
  maxAge: number;
  isMega: boolean;
}

export interface ProjectileSpawnParams {
  owner: FighterSlot;
  origin: THREE.Vector3;
  direction: THREE.Vector3;
  appearance: ProjectileAppearance;
  damage: number;
  isMega: boolean;
}

export class ProjectileSystem {
  private readonly group = new THREE.Group();
  public readonly items: ActiveProjectile[] = [];
  private nextId = 1;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  private buildProjectileMesh(appearance: ProjectileAppearance): THREE.Group {
    const root = new THREE.Group();

    const coreMat = new THREE.MeshBasicMaterial({ color: appearance.coreColor });
    const glowMat = new THREE.MeshBasicMaterial({
      color: appearance.color,
      transparent: true,
      opacity: 0.85,
    });

    switch (appearance.style) {
      case 'fireball':
      case 'frost_flame': {
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), coreMat);
        const outer = new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 1), glowMat);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.15, 8), glowMat);
        tail.rotation.x = -Math.PI / 2;
        tail.position.z = -0.58;
        root.add(core, outer, tail);
        break;
      }
      case 'spiral_flame': {
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), coreMat);
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.1, 8, 20), glowMat);
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.08, 8, 20), glowMat);
        ring2.rotation.y = Math.PI / 2;
        root.add(core, ring1, ring2);
        break;
      }
      case 'lightning': {
        const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), coreMat);
        bolt.scale.set(0.7, 0.7, 1.85);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.07, 6, 12), glowMat);
        root.add(bolt, halo);
        break;
      }
      case 'vine_orb': {
        const orb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), glowMat);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 6, 18), coreMat);
        ring.rotation.x = Math.PI / 3;
        root.add(orb, ring);
        break;
      }
      case 'aqua_wave': {
        const main = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), glowMat);
        const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), coreMat);
        s1.position.set(-0.42, 0.12, -0.2);
        const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), coreMat);
        s2.position.set(0.42, -0.1, -0.2);
        root.add(main, s1, s2);
        break;
      }
      case 'air_bubble': {
        const bubble = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 14, 14),
          new THREE.MeshBasicMaterial({
            color: appearance.coreColor,
            wireframe: true,
            transparent: true,
            opacity: 0.9,
          })
        );
        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), glowMat);
        root.add(bubble, inner);
        break;
      }
      case 'light_beam': {
        const lance = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 1.5, 8), glowMat);
        lance.rotation.x = Math.PI / 2;
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), coreMat);
        core.position.z = 0.45;
        root.add(lance, core);
        break;
      }
    }

    root.scale.setScalar(appearance.scale);
    return root;
  }

  public spawn(params: ProjectileSpawnParams): void {
    const { appearance } = params;
    const mesh = this.buildProjectileMesh(appearance);
    const dir = params.direction.clone().normalize();
    mesh.position.copy(params.origin);
    mesh.lookAt(params.origin.clone().add(dir));

    this.group.add(mesh);
    this.items.push({
      id: this.nextId++,
      owner: params.owner,
      mesh,
      position: params.origin.clone(),
      velocity: dir.multiplyScalar(appearance.speed),
      speed: appearance.speed,
      homingStrength: appearance.homingStrength,
      damage: params.damage,
      radius: appearance.radius,
      color: appearance.color,
      age: 0,
      maxAge: 2.6,
      isMega: params.isMega,
    });
  }

  public getNearestIncomingDistance(targetSlot: FighterSlot, targetPos: THREE.Vector3): number {
    let minDist = Infinity;
    for (const p of this.items) {
      if (p.owner !== targetSlot) {
        const d = p.position.distanceTo(targetPos);
        if (d < minDist) minDist = d;
      }
    }
    return minDist;
  }

  public update(
    dt: number,
    p1Pos: THREE.Vector3,
    p2Pos: THREE.Vector3,
    onHit: (proj: ActiveProjectile, targetSlot: FighterSlot) => void
  ): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.age += dt;

      const targetSlot: FighterSlot = p.owner === 'p1' ? 'p2' : 'p1';
      const targetPos = targetSlot === 'p1' ? p1Pos : p2Pos;
      const aimPoint = new THREE.Vector3(targetPos.x, targetPos.y + 1.25, targetPos.z);

      // Gentle homing steering controlled by each form's projectile appearance config
      const toTarget = aimPoint.clone().sub(p.position);
      const dist = toTarget.length();
      if (dist > 0.2 && p.age < 1.35) {
        const desiredDir = toTarget.normalize();
        const currentDir = p.velocity.clone().normalize();
        currentDir.lerp(desiredDir, Math.min(1, dt * p.homingStrength)).normalize();
        p.velocity.copy(currentDir).multiplyScalar(p.speed);
      }

      p.position.addScaledVector(p.velocity, dt);
      p.mesh.position.copy(p.position);
      p.mesh.lookAt(p.position.clone().add(p.velocity));
      p.mesh.rotation.z += dt * 7;

      const flatRadius = Math.hypot(p.position.x, p.position.z);
      const hitDist = p.radius + 0.85;

      if (dist <= hitDist) {
        onHit(p, targetSlot);
        this.removeAt(i);
      } else if (p.age >= p.maxAge || flatRadius > ARENA_RADIUS + 2.5 || p.position.y < -1) {
        this.removeAt(i);
      }
    }
  }

  private removeAt(index: number): void {
    const item = this.items[index];
    this.group.remove(item.mesh);
    item.mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.items.splice(index, 1);
  }

  public clear(): void {
    while (this.items.length > 0) {
      this.removeAt(this.items.length - 1);
    }
  }
}
