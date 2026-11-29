// Checks for the HamNoSys virtual signer. Run: node test.mjs
import { readFileSync } from 'node:fs';
import { parseSiGML, segments, describe, signToMotion, palmVec, dirVec, BODY, FACE_PTS } from './hamnosys.js';

let pass = 0, fail = 0;
const check = (name, ok, info = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const OUT = [0, 0, -1]; // towards the viewer

const signs = parseSiGML(readFileSync(new URL('./samples/five-signs.sigml', import.meta.url), 'utf8'));
const by = Object.fromEntries(signs.map((s) => [s.gloss, s]));
check('reads all five sample signs', ['a', 'b', 'mother', 'eat', 'water'].every((g) => by[g]), signs.map((s) => s.gloss).join(', '));

// Palm rule checked on the UEA avatar: fingers up + palm d = palm to the viewer.
check('palm d with fingers up faces the viewer', dot(palmVec(dirVec('u'), 'd'), OUT) > 0.99);
check('palm u with fingers up shows the back of the hand', dot(palmVec(dirVec('u'), 'u'), OUT) < -0.99);
check('palm d with fingers out faces down', dot(palmVec(dirVec('o'), 'd'), [0, 1, 0]) > 0.99);

// A: fist, thumb along the side of the index with its tip up, palm to the viewer.
{
  const [p] = describe(by.a);
  const H = p.hand;
  check('A: palm faces the viewer', dot(p.n, OUT) > 0.95);
  check('A: thumb tip is above the knuckles (pointing up)', H[4][1] < H[5][1] - 0.005, `tip y ${H[4][1].toFixed(3)} vs knuckle ${H[5][1].toFixed(3)}`);
  check('A: thumb is on the index side, not across the fingers', H[4][0] > H[5][0] - 0.005 && H[4][0] > H[9][0], `tip x ${H[4][0].toFixed(3)}, index knuckle ${H[5][0].toFixed(3)}`);
  check('A: fingers curled (tips below the knuckles)', [8, 12, 16, 20].every((i) => H[i][1] > H[i - 3][1]));
  check('A: hand beside the shoulder, near shoulder height', H[9][0] < BODY.shoulderR[0] && Math.abs(p.target[1] - BODY.shoulderR[1]) < 0.05);
}
// B: flat hand, thumb across the palm.
{
  const [p] = describe(by.b);
  const H = p.hand;
  check('B: fingers straight up', [8, 12, 16, 20].every((i) => H[i][1] < H[i - 3][1] - 0.06));
  check('B: thumb tip across the palm (past the middle finger)', H[4][0] < H[9][0], `tip x ${H[4][0].toFixed(3)}, middle knuckle ${H[9][0].toFixed(3)}`);
}
// Mother: index touches the nose, then the flat hand touches the forehead.
{
  const [p1, p2] = describe(by.mother);
  check('Mother part 1 touches with the index finger', p1.point.startsWith('index'), p1.point);
  check('Mother part 1 contact is on the nose', dist(p1.target, FACE_PTS[1]) < 1e-9);
  check('Mother part 2 is a flat hand at the forehead', p2.seg.shape === 'hamflathand' && dist(p2.target, FACE_PTS[10]) < 1e-9);
  // PSL clip: palm pressed on the forehead (Dayya showed palm down with hampalmd, 30 Nov)
  check('Mother part 2 palm faces the forehead', dot(p2.n, [0, 0, 1]) > 0.95);
}
// Eat: fingertips up to the lips from below, back of the hand to the viewer
// (fingers pointing in made Dayya's sleeve cover her face, 30 Nov).
{
  const [p] = describe(by.eat);
  check('Eat: fingertips point up', dot(p.f, [0, -1, 0]) > 0.95);
  check('Eat: palm faces the signer', dot(p.n, [0, 0, 1]) > 0.95);
  check('Eat: forearm below the mouth, not in front of the face', p.wrist[1] > FACE_PTS[17][1] + 0.05, `wrist y ${p.wrist[1].toFixed(3)}`);
}
// Eat and Water: close to the lips, with a small repeated movement.
for (const g of ['eat', 'water']) {
  const segs = segments(by[g].tags);
  check(`${g}: one part with a small repeated movement`, segs.length === 1 && segs[0].moves[0]?.size === 'small' && segs[0].repeat);
}

// Every sign: the arm can reach, nothing is NaN, motion file has the raw format.
for (const s of signs) {
  const parts = describe(s);
  const reach = Math.max(...parts.map((p) => dist(p.wrist, BODY.shoulderR)));
  check(`${s.gloss}: wrist within arm's reach`, reach <= BODY.upperArm + BODY.foreArm, `${reach.toFixed(3)} m`);
  const m = signToMotion(s);
  const ok = m.frames.every((f) => f.raw.p.length === 33 && f.raw.hr.w.length === 21 && f.raw.hr.i.length === 21
    && [...f.raw.p.flat(), ...f.raw.hr.w.flat(), ...f.raw.hr.i.flat()].every(Number.isFinite));
  check(`${s.gloss}: motion file frames are complete`, ok && m.frames.length > 30, `${m.frames.length} frames`);
  // hand keeps its size from frame to frame (no stretching while blending)
  const sizes = m.frames.map((f) => { const w = f.raw.hr.w; return Math.hypot(w[9][0] - w[0][0], w[9][1] - w[0][1], w[9][2] - w[0][2]); });
  check(`${s.gloss}: hand size stays constant`, Math.max(...sizes) - Math.min(...sizes) < 0.002);
}

// Unknown tags are reported, not ignored.
let msg = '';
try { segments(['hamfist', 'hamextfingeru', 'hampalmd', 'hammouth']); } catch (e) { msg = e.message; }
check('unknown tag is reported by name', /hammouth/.test(msg), msg);

console.log(`\n${pass}/${pass + fail} checks passed`);
process.exit(fail ? 1 : 0);
