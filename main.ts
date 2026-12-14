// LANTERN LINE: 30m Abyss - hand-in program (Node 22, stdlib).
// Seven days, seven spots, twelve fish: cast into the green zone, hold to reel,
// release on the surge, sell at the warung, and land the 27.4 kg Catfish King.
// Copies game/ + screenshots/ to /output, writes dossier.json via the vendored
// make.fun library, verifies every copy by sha256, writes a manifest.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
function fail(m: string): never { console.error(`main.ts: ${m}`); process.exit(1); }
function list(root: string, rel = ''): string[] {
  const found: string[] = [];
  for (const e of readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true })) {
    const path = rel === '' ? e.name : `${rel}/${e.name}`;
    if (e.isDirectory()) found.push(...list(root, path)); else if (e.isFile()) found.push(path); else fail(`${path} not plain`);
  }
  return found.sort();
}
for (const n of ['game/index.html', 'screenshots']) if (!existsSync(join(here, n))) fail(`${n} missing`);
const shots = list(join(here, 'screenshots'));
if (shots.length < 3 || shots.length > 4) fail(`screenshots holds ${shots.length}, wants 3 or 4`);
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
const caps: DossierCaps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 };
try { writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps)); }
catch (err) { if (err instanceof DossierError) fail(`buildDossier refused: ${err.message}`); throw err; }
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
const manifest: { path: string; bytes: number; sha256: string }[] = [];
for (const tree of ['game', 'screenshots']) for (const rel of list(join(here, tree))) {
  const src = join(here, tree, rel), copy = join(out, tree, rel);
  if (!existsSync(copy) || sha(copy) !== sha(src)) fail(`copy of ${tree}/${rel} mismatch`);
  manifest.push({ path: `${tree}/${rel}`, bytes: readFileSync(src).length, sha256: sha(src) });
}
writeFileSync(join(out, 'manifest.json'), JSON.stringify({ game: 'lantern-line-30m-abyss', files: manifest }, null, 2) + '\n');
console.log(`lantern-line: handed in ${manifest.length} files (${shots.length} screenshots) to ${out}`);
