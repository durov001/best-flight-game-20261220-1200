// MAGNETLIFT hand-in.
//
// The bridge is out, so ML-9 lifts the whole 18-tonne steel railcar
// from A Yard to the far rails on a red horseshoe magnet. No cable.
// Fly fast and the car swings under the magnet; fly slow and the
// magnet cooks toward its limit. This file is the yard crew: it
// checks the four approved frames, mirrors game/ and screenshots/
// into the grader output, folds them into the canonical dossier, and
// proves every embedded frame decodes byte-identical to the file on
// disk, so the judge sees exactly the lift that was approved.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SHOTS = ['1-cover.jpg', '2-lift.jpg', '3-yard.jpg', '4-delivered.jpg'];
const SHOT_LIMIT = 262_144;
const DOSSIER_MINIMUM = 200_000;

function stop(reason: string): never {
  throw new Error(`magnetlift: ${reason}`);
}

function requireFile(path: string, label: string): number {
  if (!existsSync(path)) stop(`${label} is missing`);
  const size = statSync(path).size;
  if (size === 0) stop(`${label} is empty`);
  return size;
}

// --- verify the entry before touching the output -------------------
const gameBytes = requireFile(join(root, 'game', 'index.html'), 'game/index.html');
if (gameBytes < 20_000) stop(`game/index.html is only ${gameBytes} bytes`);
requireFile(join(root, 'game', 'vendor', 'three.min.js'), 'game/vendor/three.min.js');
const vendorBytes = requireFile(
  join(root, 'vendor', 'makefun-game.ts'),
  'vendor/makefun-game.ts (entry_vendor)',
);

const shotsDir = join(root, 'screenshots');
if (!existsSync(shotsDir)) stop('screenshots/ is missing');
const present = readdirSync(shotsDir)
  .filter((name) => /\.(jpe?g|png)$/i.test(name))
  .sort();
if (present.join('|') !== SHOTS.join('|')) {
  stop(`expected ${SHOTS.join(', ')}, found ${present.join(', ') || 'none'}`);
}
const shotBytes = SHOTS.map((name) => {
  const size = statSync(join(shotsDir, name)).size;
  if (size === 0 || size > SHOT_LIMIT) stop(`${name} is ${size} bytes`);
  return size;
});

// --- mirror into the grader output ---------------------------------
// The output directory may be a mount point, so clear its contents
// one entry at a time and never remove the directory itself.
mkdirSync(output, { recursive: true });
for (const entry of readdirSync(output)) {
  rmSync(join(output, entry), { recursive: true, force: true });
}
cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });
mkdirSync(join(output, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(output, 'screenshots'), { recursive: true });

// --- build and audit the canonical dossier -------------------------
const dossier = buildDossier(output, {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: SHOT_LIMIT },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
});
if (dossier.byteLength < DOSSIER_MINIMUM) {
  stop(`dossier is only ${dossier.byteLength} bytes; frames did not embed`);
}
const dossierText = new TextDecoder().decode(dossier);
if (!dossierText.includes('makefun/dossier/v1')) {
  stop('dossier schema marker makefun/dossier/v1 is missing');
}
const parsed = JSON.parse(dossierText) as {
  images?: Array<{ base64?: string; media_type?: string }>;
};
const images = (parsed.images ?? []).filter(
  (image) => (image.base64 ?? '').length > 1_000,
);
if (images.length < SHOTS.length) {
  stop(`only ${images.length} of ${SHOTS.length} frames embedded`);
}
// Every embedded frame must decode to the exact approved bytes.
SHOTS.forEach((name, index) => {
  const onDisk = readFileSync(join(shotsDir, name));
  const decoded = Buffer.from(images[index].base64 ?? '', 'base64');
  if (!decoded.equals(onDisk)) {
    stop(`${name} embedded copy differs from the approved file`);
  }
});

writeFileSync(join(output, 'dossier.json'), dossier);
console.log(
  `magnetlift: dossier ${dossier.byteLength} bytes, ${images.length} images ` +
    `byte-identical, shots ${shotBytes.join('+')}, game ${gameBytes} bytes, ` +
    `entry_vendor ${vendorBytes} bytes -> ${output}`,
);
