import * as THREE from 'three';
import type { DigimonSpec, FighterAction, FighterSlot } from '../types/game';
import { loadGlbModelWithFallback } from './AssetLoader';

export interface DigimonModelRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  rookieGroup: THREE.Group;
  megaGroup: THREE.Group;
  guardShield: THREE.Mesh;
  megaAuraGroup: THREE.Group;
  setMega(enabled: boolean): void;
  setHitFlash(amount: number): void;
  updateAnimation(
    dt: number,
    elapsed: number,
    action: FighterAction,
    actionProgress: number,
    moveSpeedRatio: number,
    isGrounded: boolean,
    isMega: boolean
  ): void;
  dispose(): void;
}

function makeMat(color: string, emissive?: string, emissiveIntensity = 0.2, metalness = 0.2, roughness = 0.5): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: emissive ?? '#000000',
    emissiveIntensity: emissive ? emissiveIntensity : 0,
    metalness,
    roughness,
  });
}

function addShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

interface RigParts {
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  head: THREE.Object3D;
  extras: THREE.Object3D[];
}

function buildRookieMesh(spec: DigimonSpec): { group: THREE.Group; parts: RigParts } {
  const form = spec.rookie;
  const group = new THREE.Group();
  group.userData.modelPath = form.modelPath;
  group.scale.setScalar(form.scale);

  const primaryMat = makeMat(form.colorTheme.primary);
  const secondaryMat = makeMat(form.colorTheme.secondary);
  const accentMat = makeMat(form.colorTheme.accent, form.colorTheme.accent, 0.18);
  const eyeMat = makeMat(form.colorTheme.eye, form.colorTheme.eye, 0.45);
  const darkMat = makeMat('#0f172a');
  const whiteMat = makeMat('#f8fafc');

  // Torso
  const torso = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.78), primaryMat));
  torso.position.y = 1.02;
  group.add(torso);

  // Belly patch
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.08), secondaryMat);
  belly.position.set(0, 0.98, 0.39);
  group.add(belly);

  // Head pivot
  const head = new THREE.Group();
  head.position.set(0, 1.85, 0.08);
  const headMesh = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.74, 0.82), primaryMat));
  head.add(headMesh);

  // Eyes
  const eyeGeo = new THREE.BoxGeometry(0.16, 0.18, 0.06);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.22, 0.06, 0.41);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.22, 0.06, 0.41);
  head.add(leftEye, rightEye);

  const pupilGeo = new THREE.BoxGeometry(0.07, 0.1, 0.07);
  const lp = new THREE.Mesh(pupilGeo, darkMat);
  lp.position.set(-0.22, 0.06, 0.42);
  const rp = new THREE.Mesh(pupilGeo, darkMat);
  rp.position.set(0.22, 0.06, 0.42);
  head.add(lp, rp);

  group.add(head);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.62, 1.28, 0.04);
  const laMesh = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 0.32), primaryMat));
  laMesh.position.y = -0.22;
  leftArm.add(laMesh);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.62, 1.28, 0.04);
  const raMesh = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 0.32), primaryMat));
  raMesh.position.y = -0.22;
  rightArm.add(raMesh);
  group.add(rightArm);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.28, 0.52, 0);
  const llMesh = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.54, 0.44), primaryMat));
  llMesh.position.y = -0.24;
  leftLeg.add(llMesh);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.28, 0.52, 0);
  const rlMesh = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.54, 0.44), primaryMat));
  rlMesh.position.y = -0.24;
  rightLeg.add(rlMesh);
  group.add(rightLeg);

  const extras: THREE.Object3D[] = [];

  // Species-specific silhouette features
  switch (spec.id) {
    case 'agumon': {
      // Snout + dino tail + claws
      const snout = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.56), primaryMat));
      snout.position.set(0, -0.08, 0.58);
      head.add(snout);

      const tail = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.15, 6), primaryMat));
      tail.rotation.x = -Math.PI * 0.42;
      tail.position.set(0, 0.68, -0.78);
      group.add(tail);
      extras.push(tail);

      const clawL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 4), whiteMat);
      clawL.rotation.x = Math.PI / 2;
      clawL.position.set(0, -0.42, 0.2);
      leftArm.add(clawL);
      const clawR = clawL.clone();
      rightArm.add(clawR);
      break;
    }
    case 'gabumon': {
      // Pelt hood, yellow horn, striped cloak
      const pelt = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.85, 0.92), secondaryMat));
      pelt.position.set(0, 1.2, -0.05);
      group.add(pelt);

      const horn = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 5), accentMat));
      horn.position.set(0, 0.62, 0.15);
      horn.rotation.x = 0.25;
      head.add(horn);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.94), primaryMat);
      stripe.position.set(0, 1.35, -0.05);
      group.add(stripe);

      const tail = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 6), secondaryMat));
      tail.rotation.x = -Math.PI * 0.4;
      tail.position.set(0, 0.72, -0.72);
      group.add(tail);
      extras.push(tail);
      break;
    }
    case 'biyomon': {
      // Beak, blue crest, pink wings
      const beak = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 4), makeMat('#f59e0b')));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.05, 0.58);
      head.add(beak);

      const crest = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 5), accentMat));
      crest.position.set(0, 0.56, -0.08);
      crest.rotation.x = -0.4;
      head.add(crest);

      const wingGeo = new THREE.BoxGeometry(0.95, 0.14, 0.55);
      const wingL = addShadow(new THREE.Mesh(wingGeo, primaryMat));
      wingL.position.set(-0.45, -0.1, 0);
      leftArm.add(wingL);
      const wingR = addShadow(new THREE.Mesh(wingGeo, primaryMat));
      wingR.position.set(0.45, -0.1, 0);
      rightArm.add(wingR);
      extras.push(wingL, wingR);
      break;
    }
    case 'tentomon': {
      // Red ladybug shell, green compound eyes, antennae
      const shell = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.74, 12, 10), primaryMat));
      shell.scale.set(1, 1.1, 0.85);
      shell.position.set(0, 1.15, -0.25);
      group.add(shell);

      const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 6), makeMat('#f97316'));
      antL.position.set(-0.22, 0.58, 0.15);
      antL.rotation.z = 0.35;
      const antR = antL.clone();
      antR.position.x = 0.22;
      antR.rotation.z = -0.35;
      head.add(antL, antR);

      const wingGeo = new THREE.BoxGeometry(0.8, 0.08, 0.4);
      const wingMat = makeMat('#94a3b8', '#4ade80', 0.25);
      const wL = new THREE.Mesh(wingGeo, wingMat);
      wL.position.set(-0.7, 1.35, -0.45);
      wL.rotation.z = 0.35;
      const wR = wL.clone();
      wR.position.x = 0.7;
      wR.rotation.z = -0.35;
      group.add(wL, wR);
      extras.push(wL, wR);
      break;
    }
    case 'palmon': {
      // Blooming flower on head + leaf collar
      const flowerCenter = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), makeMat('#facc15', '#facc15', 0.3));
      flowerCenter.position.set(0, 0.52, 0);
      head.add(flowerCenter);

      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const petal = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.45), accentMat));
        petal.position.set(Math.cos(angle) * 0.32, 0.54, Math.sin(angle) * 0.32);
        petal.rotation.y = -angle;
        petal.rotation.x = 0.3;
        head.add(petal);
      }

      const vineL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.75, 6), secondaryMat);
      vineL.position.set(0, -0.35, 0.14);
      leftArm.add(vineL);
      const vineR = vineL.clone();
      rightArm.add(vineR);
      extras.push(flowerCenter);
      break;
    }
    case 'gomamon': {
      // Wider seal-like body, orange mohawk crest, side flippers
      torso.scale.set(1.2, 0.95, 1.25);
      const crest1 = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 5), accentMat));
      crest1.position.set(0, 0.52, 0.06);
      const crest2 = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 5), accentMat));
      crest2.position.set(0, 0.48, -0.18);
      crest2.rotation.x = -0.25;
      head.add(crest1, crest2);

      const earL = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, 0.14), primaryMat));
      earL.position.set(-0.5, 0.15, -0.05);
      earL.rotation.z = 0.45;
      const earR = earL.clone();
      earR.position.x = 0.5;
      earR.rotation.z = -0.45;
      head.add(earL, earR);

      const tailFin = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.75), secondaryMat));
      tailFin.position.set(0, 0.48, -0.78);
      group.add(tailFin);
      extras.push(tailFin);
      break;
    }
    case 'patamon': {
      // Compact round body + giant bat-wing ears
      torso.scale.set(1.05, 0.82, 1.1);
      head.position.y = 1.68;

      const earGeo = new THREE.BoxGeometry(0.95, 0.42, 0.14);
      const earL = addShadow(new THREE.Mesh(earGeo, primaryMat));
      earL.position.set(-0.78, 0.32, -0.06);
      earL.rotation.z = 0.35;
      const earR = addShadow(new THREE.Mesh(earGeo, primaryMat));
      earR.position.set(0.78, 0.32, -0.06);
      earR.rotation.z = -0.35;
      head.add(earL, earR);
      extras.push(earL, earR);
      break;
    }
    case 'gatomon': {
      // Sleek cat silhouette, tall ears, clawed yellow gloves, golden holy ring on tail
      torso.scale.set(0.84, 0.96, 0.8);
      const earL = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 4), primaryMat));
      earL.position.set(-0.28, 0.52, 0);
      const earR = earL.clone();
      earR.position.x = 0.28;
      head.add(earL, earR);

      const gloveL = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.44), secondaryMat));
      gloveL.position.set(0, -0.46, 0.08);
      leftArm.add(gloveL);
      const gloveR = gloveL.clone();
      rightArm.add(gloveR);

      const tail = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.0, 6), primaryMat));
      tail.position.set(0, 0.92, -0.66);
      tail.rotation.x = -0.75;
      const holyRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.05, 8, 16),
        makeMat('#facc15', '#f59e0b', 0.8, 0.8, 0.2)
      );
      holyRing.position.set(0, 1.25, -0.92);
      group.add(tail, holyRing);
      extras.push(holyRing);
      break;
    }
  }

  return { group, parts: { leftArm, rightArm, leftLeg, rightLeg, head, extras } };
}

function buildMegaMesh(spec: DigimonSpec): { group: THREE.Group; parts: RigParts } {
  const form = spec.mega;
  const group = new THREE.Group();
  group.userData.modelPath = form.modelPath;
  group.scale.setScalar(form.scale * 0.86);

  const primaryMat = makeMat(form.colorTheme.primary, form.colorTheme.primary, 0.18, 0.55, 0.28);
  const secondaryMat = makeMat(form.colorTheme.secondary, form.colorTheme.secondary, 0.25, 0.65, 0.22);
  const accentMat = makeMat(form.colorTheme.accent, form.colorTheme.accent, 0.45, 0.5, 0.2);
  const visorMat = makeMat(form.colorTheme.eye, form.colorTheme.eye, 0.9, 0.3, 0.15);

  // Larger, heroic armored Mega silhouette
  const torso = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.45, 0.98), primaryMat));
  torso.position.y = 1.55;
  group.add(torso);

  const chestPlate = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.65, 1.08), secondaryMat));
  chestPlate.position.set(0, 1.82, 0.04);
  group.add(chestPlate);

  const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
  coreGem.position.set(0, 1.82, 0.64);
  group.add(coreGem);

  // Armored helmet head
  const head = new THREE.Group();
  head.position.set(0, 2.65, 0.06);
  const helm = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.84, 0.92), secondaryMat));
  head.add(helm);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.14), visorMat);
  visor.position.set(0, 0.06, 0.46);
  head.add(visor);

  const crestV1 = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 4), accentMat));
  crestV1.position.set(-0.26, 0.58, 0.15);
  crestV1.rotation.z = 0.35;
  const crestV2 = crestV1.clone();
  crestV2.position.x = 0.26;
  crestV2.rotation.z = -0.35;
  head.add(crestV1, crestV2);
  group.add(head);

  // Armored shoulder pauldrons & weapon arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.92, 2.02, 0.04);
  const lPauldron = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.62), secondaryMat));
  const lForearm = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.44), primaryMat));
  lForearm.position.y = -0.58;
  const lBlade = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 4), accentMat));
  lBlade.rotation.x = Math.PI / 2;
  lBlade.position.set(0, -0.95, 0.48);
  leftArm.add(lPauldron, lForearm, lBlade);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.92, 2.02, 0.04);
  const rPauldron = lPauldron.clone();
  const rForearm = lForearm.clone();
  const rBlade = lBlade.clone();
  rightArm.add(rPauldron, rForearm, rBlade);
  group.add(rightArm);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.38, 0.85, 0);
  const llMesh = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.88, 0.58), primaryMat));
  llMesh.position.y = -0.42;
  leftLeg.add(llMesh);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.38, 0.85, 0);
  const rlMesh = llMesh.clone();
  rightLeg.add(rlMesh);
  group.add(rightLeg);

  // Back wings / shield pack (gives unmistakable Mega presence)
  const extras: THREE.Object3D[] = [];
  const wingGeo = new THREE.BoxGeometry(1.65, 0.65, 0.14);
  const wingL = addShadow(new THREE.Mesh(wingGeo, accentMat));
  wingL.position.set(-1.12, 2.15, -0.62);
  wingL.rotation.set(0.15, 0.35, 0.25);
  const wingR = addShadow(new THREE.Mesh(wingGeo, accentMat));
  wingR.position.set(1.12, 2.15, -0.62);
  wingR.rotation.set(0.15, -0.35, -0.25);
  group.add(wingL, wingR);
  extras.push(wingL, wingR);

  // Floating halo ring behind Mega form
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.06, 8, 28),
    makeMat(form.colorTheme.aura, form.colorTheme.aura, 1.0)
  );
  halo.position.set(0, 2.25, -0.82);
  group.add(halo);
  extras.push(halo);

  return { group, parts: { leftArm, rightArm, leftLeg, rightLeg, head, extras } };
}

export function createDigimonModelRig(spec: DigimonSpec, slot: FighterSlot): DigimonModelRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const rookieContainer = new THREE.Group();
  rookieContainer.userData.modelPath = spec.rookie.modelPath;
  const megaContainer = new THREE.Group();
  megaContainer.userData.modelPath = spec.mega.modelPath;
  megaContainer.visible = false;

  const rookie = buildRookieMesh(spec);
  const mega = buildMegaMesh(spec);
  rookieContainer.add(rookie.group);
  megaContainer.add(mega.group);

  bodyPivot.add(rookieContainer);
  bodyPivot.add(megaContainer);

  // Ground player indicator ring
  const slotColor = slot === 'p1' ? '#38bdf8' : '#f43f5e';
  const ringGeo = new THREE.RingGeometry(0.88, 1.12, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: slotColor,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const slotRing = new THREE.Mesh(ringGeo, ringMat);
  slotRing.rotation.x = -Math.PI / 2;
  slotRing.position.y = 0.04;
  root.add(slotRing);

  // Guard hexagonal barrier
  const shieldGeo = new THREE.IcosahedronGeometry(1.55, 1);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    wireframe: true,
    transparent: true,
    opacity: 0.65,
  });
  const guardShield = new THREE.Mesh(shieldGeo, shieldMat);
  guardShield.position.y = 1.35;
  guardShield.visible = false;
  root.add(guardShield);

  // Mega Aura ground/rising rings
  const megaAuraGroup = new THREE.Group();
  megaAuraGroup.visible = false;
  const auraRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.07, 8, 32),
    new THREE.MeshBasicMaterial({ color: spec.mega.colorTheme.aura, transparent: true, opacity: 0.85 })
  );
  auraRing1.rotation.x = Math.PI / 2;
  auraRing1.position.y = 0.16;
  const auraRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.1, 0.05, 8, 28),
    new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.75 })
  );
  auraRing2.rotation.x = Math.PI / 2;
  auraRing2.position.y = 1.2;
  megaAuraGroup.add(auraRing1, auraRing2);
  root.add(megaAuraGroup);

  const originalEmissive = new Map<THREE.MeshStandardMaterial, { color: THREE.Color; intensity: number }>();

  const collectMeshes = (obj: THREE.Object3D): void => {
    obj.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) {
        if (mat instanceof THREE.MeshStandardMaterial && !originalEmissive.has(mat)) {
          originalEmissive.set(mat, {
            color: mat.emissive.clone(),
            intensity: mat.emissiveIntensity,
          });
        }
      }
    });
  };
  collectMeshes(rookie.group);
  collectMeshes(mega.group);

  let isMegaState = false;
  let disposed = false;
  let rookieHasCustomGlb = false;
  let megaHasCustomGlb = false;
  let rookieMixer: THREE.AnimationMixer | null = null;
  let megaMixer: THREE.AnimationMixer | null = null;

  // Attempt loading external .glb models from public/assets/models/;
  // falls back seamlessly to procedural placeholder geometry when files are not yet added.
  void loadGlbModelWithFallback(spec.rookie.modelPath, 2.2, spec.rookie.scale).then((loaded) => {
    if (!loaded || disposed) return;
    rookie.group.visible = false;
    rookieContainer.add(loaded.scene);
    collectMeshes(loaded.scene);
    rookieHasCustomGlb = true;
    if (loaded.animations.length > 0) {
      rookieMixer = new THREE.AnimationMixer(loaded.scene);
      rookieMixer.clipAction(loaded.animations[0]).play();
    }
  });

  void loadGlbModelWithFallback(spec.mega.modelPath, 3.1, spec.mega.scale).then((loaded) => {
    if (!loaded || disposed) return;
    mega.group.visible = false;
    megaContainer.add(loaded.scene);
    collectMeshes(loaded.scene);
    megaHasCustomGlb = true;
    if (loaded.animations.length > 0) {
      megaMixer = new THREE.AnimationMixer(loaded.scene);
      megaMixer.clipAction(loaded.animations[0]).play();
    }
  });

  return {
    root,
    bodyPivot,
    rookieGroup: rookieContainer,
    megaGroup: megaContainer,
    guardShield,
    megaAuraGroup,

    setMega(enabled: boolean): void {
      isMegaState = enabled;
      rookieContainer.visible = !enabled;
      megaContainer.visible = enabled;
      megaAuraGroup.visible = enabled;
      guardShield.scale.setScalar(enabled ? 1.32 : 1.0);
      guardShield.position.y = enabled ? 1.85 : 1.35;
    },

    setHitFlash(amount: number): void {
      for (const [mat, orig] of originalEmissive.entries()) {
        if (amount > 0.01) {
          mat.emissive.setRGB(1, 0.32, 0.25);
          mat.emissiveIntensity = Math.max(orig.intensity, amount * 0.9);
        } else {
          mat.emissive.copy(orig.color);
          mat.emissiveIntensity = orig.intensity;
        }
      }
    },

    updateAnimation(
      dt: number,
      elapsed: number,
      action: FighterAction,
      actionProgress: number,
      moveSpeedRatio: number,
      isGrounded: boolean,
      isMega: boolean
    ): void {
      if (isMega !== isMegaState) {
        this.setMega(isMega);
      }

      if (isMega && megaMixer) {
        megaMixer.update(dt);
      } else if (!isMega && rookieMixer) {
        rookieMixer.update(dt);
      }

      const active = isMega ? mega.parts : rookie.parts;
      const usingCustomGlb = isMega ? megaHasCustomGlb : rookieHasCustomGlb;

      // Reset default pose smoothly
      bodyPivot.position.set(0, 0, 0);
      bodyPivot.rotation.set(0, 0, 0);
      bodyPivot.scale.set(1, 1, 1);

      if (!usingCustomGlb) {
        active.leftArm.rotation.set(0, 0, 0);
        active.rightArm.rotation.set(0, 0, 0);
        active.leftLeg.rotation.set(0, 0, 0);
        active.rightLeg.rotation.set(0, 0, 0);
        active.head.rotation.set(0, 0, 0);
      }

      guardShield.visible = action === 'guard';
      if (guardShield.visible) {
        guardShield.rotation.y += dt * 2.4;
        guardShield.rotation.x += dt * 1.1;
      }

      if (megaAuraGroup.visible) {
        auraRing1.rotation.z += dt * 2.5;
        auraRing2.rotation.z -= dt * 3.2;
        auraRing2.position.y = 1.2 + Math.sin(elapsed * 5) * 0.45;
      }

      // Action poses (bodyPivot motion animates both procedural rigs and custom .glb models)
      if (action === 'ko') {
        bodyPivot.rotation.x = -Math.PI * 0.48;
        bodyPivot.position.y = 0.35;
      } else if (action === 'evolve') {
        const pulse = 1 + Math.sin(actionProgress * Math.PI) * 0.24;
        bodyPivot.scale.set(pulse, pulse, pulse);
        bodyPivot.position.y = Math.sin(actionProgress * Math.PI) * 0.85;
        bodyPivot.rotation.y = actionProgress * Math.PI * 4;
      } else if (action === 'hitstun') {
        bodyPivot.rotation.x = -0.35;
        bodyPivot.position.z = -0.25 * Math.sin(actionProgress * Math.PI);
        if (!usingCustomGlb) {
          active.leftArm.rotation.x = -0.8;
          active.rightArm.rotation.x = -0.8;
        }
      } else if (action === 'guard') {
        bodyPivot.position.y = -0.1;
        bodyPivot.rotation.x = 0.12;
        if (!usingCustomGlb) {
          active.leftArm.rotation.set(-1.1, 0, -0.55);
          active.rightArm.rotation.set(-1.1, 0, 0.55);
        }
      } else if (action === 'dash') {
        bodyPivot.rotation.x = 0.42;
        bodyPivot.scale.set(0.92, 0.92, 1.18);
        if (!usingCustomGlb) {
          active.leftArm.rotation.x = 0.9;
          active.rightArm.rotation.x = 0.9;
        }
      } else if (action === 'attack1') {
        const swing = Math.sin(actionProgress * Math.PI);
        bodyPivot.rotation.y = -0.45 * swing;
        bodyPivot.position.z = 0.32 * swing;
        if (!usingCustomGlb) {
          active.rightArm.rotation.x = -1.65 * swing;
          active.leftArm.rotation.x = 0.4 * swing;
        }
      } else if (action === 'attack2') {
        const swing = Math.sin(actionProgress * Math.PI);
        bodyPivot.rotation.y = 0.55 * swing;
        bodyPivot.position.z = 0.38 * swing;
        if (!usingCustomGlb) {
          active.leftArm.rotation.x = -1.75 * swing;
          active.rightArm.rotation.x = 0.45 * swing;
        }
      } else if (action === 'attack3') {
        const spin = actionProgress * Math.PI * 2;
        bodyPivot.rotation.y = spin;
        bodyPivot.position.z = 0.45 * Math.sin(actionProgress * Math.PI);
        bodyPivot.position.y = 0.35 * Math.sin(actionProgress * Math.PI);
        if (!usingCustomGlb) {
          active.leftArm.rotation.z = -1.3;
          active.rightArm.rotation.z = 1.3;
        }
      } else if (action === 'special') {
        const thrust = Math.sin(actionProgress * Math.PI);
        bodyPivot.rotation.x = 0.18 * thrust;
        bodyPivot.position.z = -0.18 * (1 - thrust) + 0.25 * thrust;
        if (!usingCustomGlb) {
          active.leftArm.rotation.x = -1.45 * thrust;
          active.rightArm.rotation.x = -1.45 * thrust;
          active.head.rotation.x = -0.22 * thrust;
        }
      } else if (!isGrounded || action === 'jump') {
        bodyPivot.scale.set(0.94, 1.08, 0.94);
        if (!usingCustomGlb) {
          active.leftArm.rotation.z = -0.5;
          active.rightArm.rotation.z = 0.5;
          active.leftLeg.rotation.x = 0.35;
          active.rightLeg.rotation.x = -0.25;
        }
      } else if (moveSpeedRatio > 0.08) {
        const walkCycle = elapsed * 13;
        const amp = Math.min(1, moveSpeedRatio);
        bodyPivot.position.y = Math.abs(Math.sin(walkCycle)) * 0.16 * amp;
        bodyPivot.rotation.x = 0.14 * amp;
        if (!usingCustomGlb) {
          active.leftLeg.rotation.x = Math.sin(walkCycle) * 0.72 * amp;
          active.rightLeg.rotation.x = -Math.sin(walkCycle) * 0.72 * amp;
          active.leftArm.rotation.x = -Math.sin(walkCycle) * 0.55 * amp;
          active.rightArm.rotation.x = Math.sin(walkCycle) * 0.55 * amp;
        }
      } else {
        // Idle breathing bounce
        const breath = Math.sin(elapsed * 3.4);
        bodyPivot.position.y = (breath + 1) * 0.04;
        bodyPivot.scale.set(1 + breath * 0.015, 1 - breath * 0.015, 1);
      }

      // Subtle wing/ear/halo secondary motion for procedural placeholder meshes
      if (!usingCustomGlb) {
        active.extras.forEach((extra, idx) => {
          if (isMega && idx === 2) {
            extra.rotation.z += dt * 1.4;
          } else {
            extra.rotation.y += Math.sin(elapsed * 5 + idx) * dt * 0.35;
          }
        });
      }
    },

    dispose(): void {
      disposed = true;
      rookieMixer?.stopAllAction();
      megaMixer?.stopAllAction();
      rookieMixer = null;
      megaMixer = null;
    },
  };
}
