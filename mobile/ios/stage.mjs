import { cpSync, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const web = join(here, 'www');
const require = createRequire(import.meta.url);
const deps = [
  ['babylonjs', 'babylon.js', 'js/render3d/loader.js'],
  ['babylonjs-loaders', 'babylonjs.loaders.min.js', 'js/render3d/characters/assetLoader.js'],
];

const sources = deps.map(([pkg, filename, module]) => {
  const original = readFileSync(join(root, module), 'utf8');
  const manifest = require.resolve(pkg + '/package.json');
  const { version } = JSON.parse(readFileSync(manifest, 'utf8'));
  const cdn = 'https://cdn.jsdelivr.net/npm/' + pkg + '@' + version + '/' + filename;
  const asset = join(dirname(manifest), filename);
  if (!existsSync(asset) || !original.includes(cdn)) {
    throw new Error('The game and iOS renderer dependencies differ: ' + pkg + '. Update both pins before packaging.');
  }
  return { module, filename, asset, original, cdn };
});

rmSync(web, { recursive: true, force: true });
mkdirSync(web, { recursive: true });
for (const entry of ['index.html', 'js', 'css', 'assets']) {
  cpSync(join(root, entry), join(web, entry), { recursive: true });
}
mkdirSync(join(web, 'vendor'));
for (const { module, filename, asset, original, cdn } of sources) {
  copyFileSync(asset, join(web, 'vendor', filename));
  const patched = original.replace(JSON.stringify(cdn), 'new globalThis.URL("vendor/' + filename + '", document.baseURI).href');
  if (patched === original) throw new Error('Could not patch ' + module);
  writeFileSync(join(web, module), patched);
  for (const [label, names] of [['LICENSE', ['license.md', 'LICENSE', 'LICENSE.md', 'LICENSE.txt']], ['NOTICE', ['NOTICE.md', 'NOTICE', 'NOTICE.txt']]]) {
    const legal = names.map(n => join(dirname(asset), n)).find(existsSync);
    if (legal) copyFileSync(legal, join(web, 'vendor', filename + '.' + label + '.txt'));
    else if (label === 'LICENSE') throw new Error('Missing license for ' + filename);
  }
}

const index = readFileSync(join(web, 'index.html'), 'utf8');
const importMap = index.match(/<script type="importmap">\s*([\s\S]*?)<\/script>/);
if (!importMap || !index.includes('id="game-canvas"')) throw new Error('Expected the existing 3D game entry point.');
const imports = Object.values(JSON.parse(importMap[1]).imports);
for (const file of imports) {
  if (!existsSync(join(web, file.split('?')[0]))) throw new Error('Missing game module: ' + file);
}
console.log('Staged the 3D game with ' + imports.length + ' verified module paths and both Babylon packages.');

