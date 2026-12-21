// DECKLINE entrypoint: mirror the game and its four frames into the
// grader output directory, then build the canonical dossier from that
// exact tree so the judge receives the screenshots embedded.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const root = new URL('.', import.meta.url).pathname;
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const frames = ['1-cover.jpg', '2-cockpit.jpg', '3-board.jpg', '4-grade.jpg'];

function must(path: string, min: number, max = Infinity): number {
  if (!existsSync(path)) throw new Error(`missing ${path}`);
  const size = statSync(path).size;
  if (size < min || size > max) throw new Error(`${path} is ${size} bytes, want ${min}..${max}`);
  return size;
}

must(join(root, 'game/index.html'), 20000);
must(join(root, 'game/scene.js'), 10000);
must(join(root, 'game/vendor/three.min.js'), 100000);
must(join(root, 'vendor/makefun-game.ts'), 10000);
for (const frame of frames) must(join(root, 'screenshots', frame), 1, 262144);

mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) rmSync(join(out, entry), { recursive: true, force: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 1572864,
  screenshots: { max: 4, max_bytes: 262144 },
});
if (dossier.length < 200000) throw new Error(`dossier too small: ${dossier.length}`);
const parsed = JSON.parse(new TextDecoder().decode(dossier));
const images: string[] = [];
const walk = (value: unknown): void => {
  if (typeof value === 'string' && value.length > 10000 && /^[A-Za-z0-9+/=]+$/.test(value.slice(0, 200))) images.push(value);
  else if (Array.isArray(value)) value.forEach(walk);
  else if (value && typeof value === 'object') Object.values(value).forEach(walk);
};
walk(parsed);
if (images.length < 4) throw new Error(`only ${images.length} embedded images`);
for (const frame of frames) {
  const original = readFileSync(join(root, 'screenshots', frame));
  const found = images.some((img) => Buffer.from(img, 'base64').equals(original));
  if (!found) throw new Error(`${frame} not embedded byte-identical`);
}
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`DECKLINE dossier ${dossier.length} bytes, ${images.length} embedded images, frames byte-identical`);
