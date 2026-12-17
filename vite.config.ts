import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const VIRTUAL_MODULE_ID = 'virtual:public-assets';
const RESOLVED_VIRTUAL_ID = '\0' + VIRTUAL_MODULE_ID;

function scanPublicAssets(publicDir: string): string[] {
  const assetsRoot = path.join(publicDir, 'assets');
  if (!fs.existsSync(assetsRoot)) return [];

  const found: string[] = [];

  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue; // ignore .gitkeep & hidden files
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        const rel = path.relative(publicDir, fullPath).split(path.sep).join('/');
        found.push(`./${rel}`);
      }
    }
  };

  walk(assetsRoot);
  return found.sort();
}

/**
 * Exposes `virtual:public-assets` listing real asset files currently present under `public/assets/`.
 * This lets the runtime detect missing .glb models or portraits without firing 404 requests,
 * while automatically picking up newly dropped files during dev or build.
 */
function publicAssetsManifestPlugin(): Plugin {
  let publicDir = path.resolve(process.cwd(), 'public');

  return {
    name: 'public-assets-manifest',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) {
        return RESOLVED_VIRTUAL_ID;
      }
      return undefined;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_ID) {
        const files = scanPublicAssets(publicDir);
        return `export const PUBLIC_ASSETS = ${JSON.stringify(files)};`;
      }
      return undefined;
    },
    configureServer(server) {
      const assetsRoot = path.join(publicDir, 'assets');
      server.watcher.add(assetsRoot);

      const handleAssetChange = (filePath: string): void => {
        if (!filePath.startsWith(assetsRoot)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: 'full-reload' });
        }
      };

      server.watcher.on('add', handleAssetChange);
      server.watcher.on('unlink', handleAssetChange);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [publicAssetsManifestPlugin()],
});
