import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { PUBLIC_ASSETS } from 'virtual:public-assets';

export interface LoadedGlbModel {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const availableAssets = new Set<string>(PUBLIC_ASSETS.map(normalizeAssetPath));
const gltfLoader = new GLTFLoader();
const gltfCache = new Map<string, Promise<GLTF | null>>();

export function normalizeAssetPath(rawPath: string): string {
  const cleaned = rawPath.trim().replace(/^\/+/, '');
  return cleaned.startsWith('./') ? cleaned : `./${cleaned}`;
}

/**
 * Checks whether an asset file currently exists under `public/assets/`.
 * Prevents 404 network errors when placeholder models or portraits have not been added yet.
 */
export function hasPublicAsset(assetPath: string): boolean {
  return availableAssets.has(normalizeAssetPath(assetPath));
}

/**
 * Resolves a Digimon portrait URL from `public/assets/portraits/`.
 * Checks the configured path (plus common image extensions of the same basename)
 * and falls back cleanly to the built-in SVG avatar when no file is present yet.
 */
export function resolvePortraitUrl(portraitPath: string, fallbackSvg: string): string {
  const normalized = normalizeAssetPath(portraitPath);
  if (availableAssets.has(normalized)) {
    return normalized;
  }

  const baseWithoutExt = normalized.replace(/\.[^/.]+$/, '');
  for (const ext of ['.png', '.webp', '.jpg', '.jpeg', '.svg']) {
    const candidate = `${baseWithoutExt}${ext}`;
    if (availableAssets.has(candidate)) {
      return candidate;
    }
  }

  return fallbackSvg;
}

function loadRawGltf(normalizedPath: string): Promise<GLTF | null> {
  const cached = gltfCache.get(normalizedPath);
  if (cached) return cached;

  const pending = gltfLoader
    .loadAsync(normalizedPath)
    .then((gltf) => gltf)
    .catch((err) => {
      console.warn(`[AssetLoader] 無法載入 3D 模型 ${normalizedPath}，將自動回退使用幾何佔位模型。`, err);
      return null;
    });

  gltfCache.set(normalizedPath, pending);
  return pending;
}

/**
 * Loads and normalizes a `.glb` model from `modelPath`.
 * Returns `null` immediately (with no network request or error) when the file is not yet placed
 * in `public/assets/models/`, or falls back gracefully if parsing fails.
 */
export async function loadGlbModelWithFallback(
  modelPath: string,
  baseTargetHeight: number,
  formScale: number
): Promise<LoadedGlbModel | null> {
  const normalized = normalizeAssetPath(modelPath);
  if (!hasPublicAsset(normalized)) {
    return null;
  }

  const gltf = await loadRawGltf(normalized);
  if (!gltf) return null;

  const cloned = SkeletonUtils.clone(gltf.scene);
  const wrapper = new THREE.Group();
  wrapper.userData.modelPath = normalized;

  // Enable shadows and clone materials so mirror-match hit flashes stay independent per fighter
  cloned.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((mat) => mat.clone());
      } else if (obj.material) {
        obj.material = obj.material.clone();
      }
    }
  });

  // Normalize bounding box height and ground model feet cleanly at y = 0
  const box = new THREE.Box3().setFromObject(cloned);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  if (size.y > 0.0001) {
    const targetHeight = baseTargetHeight * formScale;
    const scaleFactor = targetHeight / size.y;
    cloned.scale.multiplyScalar(scaleFactor);

    const scaledBox = new THREE.Box3().setFromObject(cloned);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    cloned.position.x -= scaledCenter.x;
    cloned.position.z -= scaledCenter.z;
    cloned.position.y -= scaledBox.min.y;
  }

  wrapper.add(cloned);
  return {
    scene: wrapper,
    animations: gltf.animations ?? [],
  };
}
