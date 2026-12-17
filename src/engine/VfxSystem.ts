import * as THREE from 'three';

interface ParticleItem {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
  spin: number;
}

interface PillarEffect {
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  age: number;
  maxAge: number;
}

export class VfxSystem {
  private readonly group = new THREE.Group();
  private readonly particles: ParticleItem[] = [];
  private readonly pillars: PillarEffect[] = [];

  private readonly sparkGeo = new THREE.OctahedronGeometry(0.18, 0);
  private readonly ringGeo = new THREE.TorusGeometry(1.1, 0.08, 8, 28);

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  public spawnHitSparks(position: THREE.Vector3, colorHex: string, heavy = false): void {
    const count = heavy ? 16 : 9;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? '#ffffff' : colorHex,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(position);
      const speed = (heavy ? 8.5 : 5.5) * (0.5 + Math.random() * 0.8);
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.3) * Math.PI * 0.8;
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi) * speed,
        Math.abs(Math.sin(phi)) * speed + 1.5,
        Math.sin(theta) * Math.cos(phi) * speed
      );
      this.group.add(mesh);
      this.particles.push({
        mesh,
        velocity: vel,
        age: 0,
        maxAge: heavy ? 0.42 : 0.28,
        startScale: heavy ? 1.35 : 0.9,
        endScale: 0.08,
        spin: 8 + Math.random() * 6,
      });
    }
  }

  public spawnGuardFlash(position: THREE.Vector3): void {
    const mat = new THREE.MeshBasicMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.copy(position);
    mesh.rotation.x = Math.random() * Math.PI;
    mesh.rotation.y = Math.random() * Math.PI;
    this.group.add(mesh);
    this.particles.push({
      mesh,
      velocity: new THREE.Vector3(0, 0.3, 0),
      age: 0,
      maxAge: 0.26,
      startScale: 0.55,
      endScale: 1.85,
      spin: 4,
    });
  }

  public spawnDashRing(position: THREE.Vector3, colorHex: string): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.78,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.set(position.x, position.y + 0.9, position.z);
    mesh.rotation.x = Math.PI / 2;
    this.group.add(mesh);
    this.particles.push({
      mesh,
      velocity: new THREE.Vector3(0, 0.4, 0),
      age: 0,
      maxAge: 0.3,
      startScale: 0.5,
      endScale: 1.65,
      spin: 2,
    });
  }

  public spawnEvolutionBurst(position: THREE.Vector3, colorHex: string): void {
    const pillarGeo = new THREE.CylinderGeometry(1.5, 2.2, 16, 20, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(pillarGeo, pillarMat);
    mesh.position.set(position.x, 8, position.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.95,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(position.x, 0.25, position.z);

    this.group.add(mesh, ring);
    this.pillars.push({ mesh, ring, age: 0, maxAge: 0.95 });
    this.spawnHitSparks(new THREE.Vector3(position.x, position.y + 1.5, position.z), colorHex, true);
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      const t = p.age / p.maxAge;
      if (t >= 1) {
        this.group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      } else {
        p.mesh.position.addScaledVector(p.velocity, dt);
        p.velocity.y -= 9.5 * dt;
        const s = THREE.MathUtils.lerp(p.startScale, p.endScale, t);
        p.mesh.scale.setScalar(s);
        p.mesh.rotation.y += dt * p.spin;
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
      }
    }

    for (let i = this.pillars.length - 1; i >= 0; i--) {
      const e = this.pillars[i];
      e.age += dt;
      const t = e.age / e.maxAge;
      if (t >= 1) {
        this.group.remove(e.mesh, e.ring);
        e.mesh.geometry.dispose();
        (e.mesh.material as THREE.Material).dispose();
        (e.ring.material as THREE.Material).dispose();
        this.pillars.splice(i, 1);
      } else {
        const radialScale = 1 + t * 1.4;
        e.mesh.scale.set(radialScale, 1, radialScale);
        e.mesh.rotation.y += dt * 4.5;
        (e.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.65;

        const ringScale = 1 + t * 5.2;
        e.ring.scale.setScalar(ringScale);
        (e.ring.material as THREE.MeshBasicMaterial).opacity = 1 - t;
      }
    }
  }

  public clear(): void {
    for (const p of this.particles) {
      this.group.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.particles.length = 0;

    for (const e of this.pillars) {
      this.group.remove(e.mesh, e.ring);
      e.mesh.geometry.dispose();
      (e.mesh.material as THREE.Material).dispose();
      (e.ring.material as THREE.Material).dispose();
    }
    this.pillars.length = 0;
  }
}
