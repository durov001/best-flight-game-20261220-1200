// GLASSLAKE hand-in.
//
// The frozen lake is the runway, and every touchdown spreads cracks
// toward the village. Touch down fast at 118 km/h and the load drives
// cracks 75 m farther, 44 m past the houses. Float long at 74 km/h
// and the cracks stop 31 m short, but the ice melts and thins under
// you. This file is the ice crew: it verifies the four approved
// frames, mirrors game/ and screenshots/ into the grader output, and
// folds them into the canonical dossier so the judge sees exactly the
// dilemma, skid, ice board and landing report that were approved.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const FRAMES = ['1-cover.jpg', '2-skid.jpg', '3-refit.jpg', '4-delivered.jpg'];
const FRAME_CAP = 262144;
const DOSSIER_FLOOR = 200000; // four frames embed well past this

function fail(why: string): never {
  throw new Error(`glasslake: ${why}`);
}

const gameFile = join(here, 'game', 'index.html');
if (!existsSync(gameFile)) fail('game/index.html missing');
const gameBytes = statSync(gameFile).size;
if (gameBytes < 20000) fail(`game/index.html only ${gameBytes} bytes`);
const threeFile = join(here, 'game', 'vendor', 'three.min.js');
if (!existsSync(threeFile)) fail('game/vendor/three.min.js missing');

const shotsDir = join(here, 'screenshots');
if (!existsSync(shotsDir)) fail('screenshots/ missing');
const found = readdirSync(shotsDir)
  .filter((n) => /\.(jpe?g|png)$/i.test(n))
  .sort();
if (found.join(',') !== FRAMES.join(',')) {
  fail(`expected frames ${FRAMES.join(',')}, found ${found.join(',')}`);
}
const sizes = FRAMES.map((name) => {
  const bytes = statSync(join(shotsDir, name)).size;
  if (bytes === 0 || bytes > FRAME_CAP) fail(`${name} is ${bytes} bytes`);
  return bytes;
});

// The output directory can be a mount point: empty it entry by entry,
// never remove the directory itself.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: FRAME_CAP },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
if (dossier.byteLength < DOSSIER_FLOOR) {
  fail(`dossier only ${dossier.byteLength} bytes; frames did not embed`);
}
const text = new TextDecoder().decode(dossier);
if (!text.includes('makefun/dossier/v1')) fail('dossier schema marker missing');
const parsed = JSON.parse(text) as { images?: Array<{ base64?: string }> };
const embedded = (parsed.images ?? []).filter(
  (img) => (img.base64 ?? '').length > 1000,
).length;
if (embedded < FRAMES.length) fail(`only ${embedded} images embedded`);

writeFileSync(join(out, 'dossier.json'), dossier);
console.log(
  `glasslake: dossier ${dossier.byteLength} bytes, ${embedded} images, ` +
    `frames ${sizes.join('+')}, game ${gameBytes} bytes -> ${out}`,
);
