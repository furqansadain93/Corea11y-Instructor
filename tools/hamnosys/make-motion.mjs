// Usage: node make-motion.mjs <signs.sigml> [out-folder]
// Writes one <gloss>.motion.json per sign. Load it in the avatar lab with
// "Load motion", then press "Re-process with current lab" to fit it to the avatar.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parseSiGML, signToMotion } from './hamnosys.js';

const [, , input, outDir = 'out'] = process.argv;
if (!input) { console.error('Usage: node make-motion.mjs <signs.sigml> [out-folder]'); process.exit(1); }
const signs = parseSiGML(readFileSync(input, 'utf8'));
if (!signs.length) { console.error(`No <hns_sign> found in ${basename(input)}`); process.exit(1); }
mkdirSync(outDir, { recursive: true });
let failed = 0;
for (const s of signs) {
  try {
    const m = signToMotion(s);
    const file = join(outDir, `${s.gloss}.motion.json`);
    writeFileSync(file, JSON.stringify(m));
    console.log(`${s.gloss}: ${m.frames.length} frames, ${m.duration.toFixed(2)} s → ${file}`);
  } catch (e) {
    failed++;
    console.error(`${s.gloss}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
