import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');
const threeBuildDir = path.join(root, 'node_modules', 'three', 'build');
const outDir = path.join(root, 'dist');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.cpSync(publicDir, outDir, { recursive: true });

const vendorThreeDir = path.join(outDir, 'vendor', 'three');
fs.mkdirSync(vendorThreeDir, { recursive: true });
for (const file of ['three.module.js', 'three.core.js']) {
  const src = path.join(threeBuildDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(vendorThreeDir, file));
  }
}

// Disable Jekyll processing on GitHub Pages
fs.writeFileSync(path.join(outDir, '.nojekyll'), '');

console.log('Built static GitHub Pages bundle into dist/ successfully.');
