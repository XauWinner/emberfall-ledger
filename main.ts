// main.ts — Emberfall Ledger entrypoint (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ beside this file into the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and
// writes dossier.json with the kit's vendored buildDossier, byte for byte
// the way the gate rebuilds it. Run locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally:
//   node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The sealed scorer's caps: game/ at most 993 entries and 48 MiB, index.html
// at most 1 MiB, at most 4 screenshots of at most 256 KiB each. The dossier
// text the judge outline is cut from is capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const parsed = JSON.parse(new TextDecoder().decode(dossier)) as { images?: unknown[] };
  const shotCount = Array.isArray(parsed.images) ? parsed.images.length : 0;
  console.log(`Emberfall Ledger handed in: dossier.json ${Buffer.byteLength(dossier)} bytes, ${shotCount} screenshots, game/ copied to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
