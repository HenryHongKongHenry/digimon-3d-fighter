import * as THREE from 'three';

export const ARENA_RADIUS = 16;

interface BoundaryPulse {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
}

export class ArenaBuilder {
  public readonly group = new THREE.Group();
  private readonly floatingRings: THREE.Object3D[] = [];
  private readonly floatingBlocks: Array<{ mesh: THREE.Mesh; baseY: number; speed: number; phase: number }> = [];
  private readonly pulses: BoundaryPulse[] = [];
  private readonly barrierRing: THREE.Mesh;

  constructor(scene: THREE.Scene) {
    scene.background = new THREE.Color('#0c1e38');
    scene.fog = new THREE.FogExp2('#0e2544', 0.0085);

    this.setupLighting(scene);
    this.buildSkyBackdrop();
    this.buildArenaPlatform();
    this.barrierRing = this.buildBoundaryFence();
    this.buildOuterDigitalWorld();

    scene.add(this.group);
  }

  private setupLighting(scene: THREE.Scene): void {
    const hemi = new THREE.HemisphereLight('#bae6fd', '#1e3a5f', 1.15);
    hemi.position.set(0, 40, 0);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff7ed', 1.8);
    sun.position.set(18, 32, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    const d = 22;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.85);
    rimLight.position.set(-20, 14, -18);
    scene.add(rimLight);
  }

  private buildSkyBackdrop(): void {
    const skyGeo = new THREE.SphereGeometry(120, 32, 20);
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, '#091930');
      grad.addColorStop(0.35, '#133763');
      grad.addColorStop(0.55, '#1e5788');
      grad.addColorStop(0.68, '#38bdf8');
      grad.addColorStop(0.75, '#0c2440');
      grad.addColorStop(1.0, '#061121');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 16, 256);
    }
    const skyTex = new THREE.CanvasTexture(canvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      fog: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(skyDome);
  }

  private createArenaFloorTexture(): THREE.CanvasTexture {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const cx = size / 2;
      const cy = size / 2;
      const r = size / 2;

      const radGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, r);
      radGrad.addColorStop(0, '#1e3a5f');
      radGrad.addColorStop(0.6, '#172d4a');
      radGrad.addColorStop(0.88, '#102138');
      radGrad.addColorStop(1.0, '#0a1626');
      ctx.fillStyle = radGrad;
      ctx.fillRect(0, 0, size, size);

      // Subtle concentric digital rings
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.lineWidth = 3;
      for (const ratio of [0.22, 0.45, 0.68, 0.88]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * ratio, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Radial sector lines
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * r * 0.22, cy + Math.sin(angle) * r * 0.22);
        ctx.lineTo(cx + Math.cos(angle) * r * 0.94, cy + Math.sin(angle) * r * 0.94);
        ctx.stroke();
      }

      // Center crest emblem
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.14, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const x = cx + Math.cos(angle) * r * 0.2;
        const y = cy + Math.sin(angle) * r * 0.2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();

      // Clear warning edge band
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.955, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.setLineDash([28, 18]);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.915, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  private buildArenaPlatform(): void {
    const floorTex = this.createArenaFloorTexture();
    const topGeo = new THREE.CylinderGeometry(ARENA_RADIUS + 0.4, ARENA_RADIUS + 1.2, 1.8, 48);
    const sideMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.6,
      roughness: 0.35,
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      metalness: 0.25,
      roughness: 0.55,
    });
    const platform = new THREE.Mesh(topGeo, [sideMat, topMat, sideMat]);
    platform.position.y = -0.9;
    platform.receiveShadow = true;
    this.group.add(platform);

    // Underside glowing core base
    const baseGeo = new THREE.CylinderGeometry(ARENA_RADIUS * 0.82, ARENA_RADIUS * 0.45, 3.6, 24);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#0369a1',
      emissiveIntensity: 0.35,
      metalness: 0.7,
      roughness: 0.3,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -3.6;
    this.group.add(baseMesh);

    // Rim bevel ring
    const trimGeo = new THREE.TorusGeometry(ARENA_RADIUS + 0.35, 0.24, 12, 64);
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.75,
      metalness: 0.5,
      roughness: 0.2,
    });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.02;
    this.group.add(trim);
  }

  private buildBoundaryFence(): THREE.Mesh {
    const pillarCount = 12;
    const pillarGeo = new THREE.BoxGeometry(0.65, 3.0, 0.65);
    const capGeo = new THREE.OctahedronGeometry(0.45, 0);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      metalness: 0.75,
      roughness: 0.25,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 1.1,
    });

    for (let i = 0; i < pillarCount; i++) {
      const angle = (i / pillarCount) * Math.PI * 2;
      const dist = ARENA_RADIUS + 0.55;
      const px = Math.cos(angle) * dist;
      const pz = Math.sin(angle) * dist;

      const pylonGroup = new THREE.Group();
      pylonGroup.position.set(px, 0, pz);
      pylonGroup.lookAt(0, 0, 0);

      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.y = 1.45;
      pillar.castShadow = true;
      pylonGroup.add(pillar);

      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 3.35;
      pylonGroup.add(cap);

      this.group.add(pylonGroup);
    }

    // Translucent circular energy wall so players clearly see the no-fall boundary
    const barrierGeo = new THREE.CylinderGeometry(
      ARENA_RADIUS + 0.35,
      ARENA_RADIUS + 0.35,
      2.3,
      64,
      1,
      true
    );
    const barrierMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const barrier = new THREE.Mesh(barrierGeo, barrierMat);
    barrier.position.y = 1.15;
    this.group.add(barrier);

    // Upper holographic rail ring
    const upperRailGeo = new THREE.TorusGeometry(ARENA_RADIUS + 0.35, 0.06, 8, 64);
    const upperRailMat = new THREE.MeshBasicMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.65,
    });
    const upperRail = new THREE.Mesh(upperRailGeo, upperRailMat);
    upperRail.rotation.x = Math.PI / 2;
    upperRail.position.y = 2.3;
    this.group.add(upperRail);

    return barrier;
  }

  private buildOuterDigitalWorld(): void {
    // Rotating giant data rings around the colosseum
    const ringConfigs = [
      { radius: 26, tube: 0.18, y: 8, tiltX: 0.16, tiltZ: 0.08, color: '#38bdf8' },
      { radius: 34, tube: 0.22, y: -3, tiltX: -0.12, tiltZ: 0.18, color: '#f59e0b' },
      { radius: 44, tube: 0.24, y: 15, tiltX: 0.22, tiltZ: -0.14, color: '#22d3ee' },
    ];

    for (const cfg of ringConfigs) {
      const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 10, 96);
      const mat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.35,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.position.y = cfg.y;
      ring.rotation.x = Math.PI / 2 + cfg.tiltX;
      ring.rotation.z = cfg.tiltZ;
      this.floatingRings.push(ring);
      this.group.add(ring);
    }

    // Floating Digital World data monoliths/cubes in the distance
    const cubeMatA = new THREE.MeshStandardMaterial({
      color: '#1e3a5f',
      emissive: '#0284c7',
      emissiveIntensity: 0.35,
      metalness: 0.5,
      roughness: 0.4,
    });
    const cubeMatB = new THREE.MeshStandardMaterial({
      color: '#334155',
      emissive: '#d97706',
      emissiveIntensity: 0.25,
      metalness: 0.6,
      roughness: 0.35,
    });

    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2 + (i % 3) * 0.1;
      const dist = 28 + (i % 5) * 6.5;
      const scale = 1.2 + (i % 4) * 0.9;
      const geo =
        i % 3 === 0
          ? new THREE.OctahedronGeometry(scale, 0)
          : new THREE.BoxGeometry(scale, scale * (1.4 + (i % 3) * 0.6), scale);
      const mesh = new THREE.Mesh(geo, i % 4 === 0 ? cubeMatB : cubeMatA);
      const baseY = -4 + (i % 6) * 3.8;
      mesh.position.set(Math.cos(angle) * dist, baseY, Math.sin(angle) * dist);
      mesh.rotation.y = angle;
      this.floatingBlocks.push({
        mesh,
        baseY,
        speed: 0.5 + (i % 4) * 0.22,
        phase: i * 0.7,
      });
      this.group.add(mesh);
    }
  }

  public triggerBoundaryPulse(position: THREE.Vector3): void {
    const geo = new THREE.RingGeometry(0.3, 1.1, 20);
    const mat = new THREE.MeshBasicMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const radial = new THREE.Vector3(position.x, 0, position.z).normalize();
    mesh.position.set(
      radial.x * (ARENA_RADIUS + 0.25),
      Math.max(0.8, position.y + 0.8),
      radial.z * (ARENA_RADIUS + 0.25)
    );
    mesh.lookAt(0, mesh.position.y, 0);
    this.group.add(mesh);
    this.pulses.push({ mesh, age: 0, maxAge: 0.35 });
  }

  public update(dt: number, elapsed: number): void {
    this.floatingRings.forEach((ring, index) => {
      ring.rotation.z += dt * (index % 2 === 0 ? 0.08 : -0.06);
    });

    for (const block of this.floatingBlocks) {
      block.mesh.position.y = block.baseY + Math.sin(elapsed * block.speed + block.phase) * 0.8;
      block.mesh.rotation.y += dt * 0.15;
    }

    const barrierMat = this.barrierRing.material as THREE.MeshBasicMaterial;
    barrierMat.opacity = 0.08 + Math.sin(elapsed * 2.4) * 0.025;

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.age += dt;
      const t = p.age / p.maxAge;
      if (t >= 1) {
        this.group.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.pulses.splice(i, 1);
      } else {
        const s = 1 + t * 2.2;
        p.mesh.scale.set(s, s, 1);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.8;
      }
    }
  }
}
