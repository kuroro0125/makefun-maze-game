// main.ts — hand-in program for MOSSLIGHT ATLAS.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with the kit's buildDossier, byte for byte as the gate
// rebuilds it. Runs on Node 22 with the standard library only.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync, chmodSync } from "node:fs";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = new URL(".", import.meta.url).pathname;
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(out, { recursive: true });
// Clear only the entries inside the output directory: the directory itself
// may be a grader mount that cannot be removed.
for (const name of readdirSync(out)) {
  rmSync(join(out, name), { recursive: true, force: true });
}

for (const dir of ["game", "screenshots"]) {
  const src = join(root, dir);
  if (!existsSync(src)) throw new Error(`missing ${dir}/ beside main.ts`);
  cpSync(src, join(out, dir), { recursive: true });
}

const dossier = buildDossier(root, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
const dossierPath = join(out, "dossier.json");
writeFileSync(dossierPath, dossier);
try { chmodSync(dossierPath, 0o644); } catch { /* output fs may pin modes */ }

console.log(`MOSSLIGHT ATLAS hand-in written to ${out} (dossier ${dossier.length} bytes)`);
