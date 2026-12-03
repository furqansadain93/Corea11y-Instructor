// HamNoSys (SiGML hns_sign tags) → "virtual signer" tracking points.
//
// The avatar lab already turns camera tracking points (MediaPipe pose, hands,
// face) into avatar movement, with touches, body and head collisions fitted to
// each avatar. This module writes the points a camera would have seen if a
// person signed the HamNoSys code, in the same raw format the tracker stores in
// motion files. The lab's "Re-process" then plays it on Dayya (or any VRM).
//
// Coordinates (same as MediaPipe world landmarks): metres, origin between the
// hips, x = image right = the signer's LEFT, y = down, z = away from the camera
// (into the signer's body). HamNoSys directions are the signer's:
// u up, d down, l signer's left, r signer's right, o out (towards the viewer),
// i in (towards the signer).
//
// Palm rule (checked on the UEA avatar, 29–30 Nov 2026): a palm label means what
// it says when the fingers point out (o); for other finger directions the frame
// turns with the fingers (shortest turn from o to the finger direction). So with
// fingers up, palm d faces the viewer.
//
// Only the right hand signs (one-handed, right-dominant) for now.

export const VERSION = '0.1.0';

/* ---------------- small vector maths ---------------- */
const v = (x, y, z) => [x, y, z];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a); return l > 1e-9 ? mul(a, 1 / l) : [0, 0, 0]; };
const lerp = (a, b, k) => add(a, mul(sub(b, a), k));
const mean = (pts) => mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
// Rodrigues: rotate p about unit axis k by angle t.
const rotate = (p, k, t) => add(add(mul(p, Math.cos(t)), mul(cross(k, p), Math.sin(t))), mul(k, dot(k, p) * (1 - Math.cos(t))));

/* ---------------- directions ---------------- */
const DIR = { u: v(0, -1, 0), d: v(0, 1, 0), l: v(1, 0, 0), r: v(-1, 0, 0), o: v(0, 0, -1), i: v(0, 0, 1) };
export function dirVec(code) {
  if (!/^[udlroi]{1,3}$/.test(code)) throw new Error(`Unknown direction "${code}"`);
  return norm([...code].map((c) => DIR[c]).reduce(add, [0, 0, 0]));
}

// Palm direction in the world, from the finger direction and the palm label.
export function palmVec(fingerDir, palmCode) {
  const f = norm(fingerDir);
  const o = DIR.o;
  let p = dirVec(palmCode);
  const c = dot(o, f);
  if (c < -0.9999) p = rotate(p, DIR.u, Math.PI); // fingers pointing in: turn about the vertical
  else if (c < 0.9999) p = rotate(p, norm(cross(o, f)), Math.acos(c));
  // keep it at right angles to the fingers
  const n = sub(p, mul(f, dot(p, f)));
  if (len(n) < 1e-3) throw new Error(`Palm ${palmCode} points along the fingers`);
  return norm(n);
}

/* ---------------- the hand ---------------- */
// Hand-local coordinates [s, f, n]: f = along the fingers, n = out of the palm,
// s = towards the thumb side. Metres, wrist at the origin.
const KNUCKLE = { index: v(0.022, 0.085, 0), middle: v(0, 0.09, 0), ring: v(-0.02, 0.085, 0), little: v(-0.038, 0.075, 0) };
const SEG = { index: [0.042, 0.025, 0.021], middle: [0.046, 0.029, 0.022], ring: [0.043, 0.027, 0.021], little: [0.034, 0.02, 0.019] };
const FINGER_ORDER = ['index', 'middle', 'ring', 'little'];
const FIRST_IDX = { index: 5, middle: 9, ring: 13, little: 17 };
const FLEX = { straight: [0, 0, 0], curled: [90, 100, 70], relaxed: [15, 15, 10], bunched: [55, 30, 10] };

// Thumb points 1–4 (CMC, MCP, IP, tip) per thumb position.
const THUMB = {
  side: [v(0.02, 0.022, 0.006), v(0.033, 0.045, 0.008), v(0.036, 0.07, 0.008), v(0.035, 0.093, 0.007)], // along the index
  sideFist: [v(0.02, 0.022, 0.008), v(0.034, 0.045, 0.016), v(0.036, 0.07, 0.018), v(0.034, 0.093, 0.016)], // PSL A
  across: [v(0.02, 0.022, 0.008), v(0.025, 0.04, 0.022), v(0.008, 0.05, 0.03), v(-0.01, 0.055, 0.03)], // across the palm
  acrossFist: [v(0.02, 0.022, 0.008), v(0.03, 0.045, 0.03), v(0.012, 0.058, 0.05), v(-0.008, 0.062, 0.055)], // over the curled fingers
  out: [v(0.02, 0.022, 0.006), v(0.045, 0.04, 0.01), v(0.068, 0.052, 0.008), v(0.088, 0.062, 0.006)], // sticking out
  relaxed: [v(0.02, 0.022, 0.008), v(0.03, 0.043, 0.014), v(0.034, 0.066, 0.016), v(0.033, 0.086, 0.016)],
};

// Handshape tag → finger flex per finger, default thumb, contact candidates.
export const SHAPES = {
  hamflathand: { flex: { index: 'straight', middle: 'straight', ring: 'straight', little: 'straight' }, thumb: 'side', contact: ['palm', 'middlePad', 'middleTip'] },
  hamfist: { flex: { index: 'curled', middle: 'curled', ring: 'curled', little: 'curled' }, thumb: 'sideFist', contact: ['fistFront', 'knuckles'] },
  hamfinger2: { flex: { index: 'straight', middle: 'curled', ring: 'curled', little: 'curled' }, thumb: 'acrossFist', contact: ['indexPad', 'indexTip'] },
  hamfinger23: { flex: { index: 'straight', middle: 'straight', ring: 'curled', little: 'curled' }, thumb: 'acrossFist', contact: ['indexPad', 'indexTip'] },
  hampinchall: { flex: { index: 'bunched', middle: 'bunched', ring: 'bunched', little: 'bunched' }, thumb: 'pinch', contact: ['tips'] },
};
const THUMB_MOD = { hamthumbacrossmod: 'across', hamthumboutmod: 'out', hamthumbopenmod: 'across' };

// Local hand points (21, MediaPipe order) for a shape state.
// state.flex: { index: [a1,a2,a3] degrees, ... }, state.thumb: 4 local points.
export function handLocal(state) {
  const P = new Array(21);
  P[0] = v(0, 0, 0);
  for (const name of FINGER_ORDER) {
    let p = KNUCKLE[name];
    let th = 0;
    const k = FIRST_IDX[name];
    P[k] = p;
    for (let j = 0; j < 3; j++) {
      th += state.flex[name][j] * Math.PI / 180;
      p = add(p, mul(v(0, Math.cos(th), Math.sin(th)), SEG[name][j]));
      P[k + j + 1] = p;
    }
  }
  for (let j = 0; j < 4; j++) P[j + 1] = state.thumb[j];
  return P;
}

function shapeState(shapeTag, thumbMod) {
  const sh = SHAPES[shapeTag];
  if (!sh) throw new Error(`Handshape ${shapeTag} is not supported yet`);
  const flex = {};
  for (const name of FINGER_ORDER) flex[name] = FLEX[sh.flex[name]].slice();
  let thumbKey = sh.thumb;
  if (thumbMod) {
    thumbKey = THUMB_MOD[thumbMod];
    if (thumbKey === 'across' && sh.flex.index !== 'straight') thumbKey = 'acrossFist';
  }
  let thumb;
  if (thumbKey === 'pinch') {
    const L = handLocal({ flex, thumb: THUMB.relaxed });
    const tip = mean([L[8], L[12]]);
    const base = THUMB.relaxed[1];
    thumb = [THUMB.relaxed[0], base, lerp(base, tip, 0.55), add(tip, v(0, 0, 0.004))];
  } else thumb = THUMB[thumbKey].map((p) => p.slice());
  return { flex, thumb };
}

// Named contact points of the hand (local).
function contactPoints(L) {
  return {
    palm: add(mean([L[0], L[5], L[9], L[13], L[17]]), v(0, 0, 0.012)),
    middlePad: mean([L[10], L[11]]), middleTip: L[12],
    indexPad: mean([L[6], L[7]]), indexTip: L[8],
    fistFront: mean([L[6], L[10], L[14], L[18]]), knuckles: mean([L[5], L[9]]),
    tips: mean([L[4], L[8], L[12]]),
  };
}

/* ---------------- the virtual signer's body ---------------- */
export const BODY = {
  shoulderL: v(0.17, -0.48, 0), shoulderR: v(-0.17, -0.48, 0),
  hipL: v(0.1, 0, 0), hipR: v(-0.1, 0, 0),
  upperArm: 0.28, foreArm: 0.25,
};
// Face mesh points the lab reads (index → world point).
export const FACE_PTS = {
  10: v(0, -0.73, -0.095), // forehead
  152: v(0, -0.555, -0.09), // chin
  33: v(-0.045, -0.665, -0.075), 133: v(-0.015, -0.665, -0.09), // signer's right eye
  263: v(0.045, -0.665, -0.075), 362: v(0.015, -0.665, -0.09), // left eye
  1: v(0, -0.63, -0.125), // nose tip
  0: v(0, -0.6, -0.105), 17: v(0, -0.583, -0.102), // lips
  50: v(-0.042, -0.628, -0.085), 280: v(0.042, -0.628, -0.085), // cheeks
  234: v(-0.075, -0.655, 0), 454: v(0.075, -0.655, 0), // ears
};
// HamNoSys location → [point, kind]. Face spots are on the skin; body spots on
// the front of the clothes. Right-hand versions of one-sided spots.
const LOC = {
  hamforehead: [FACE_PTS[10], 'face'], hamnose: [FACE_PTS[1], 'face'],
  hamlips: [mean([FACE_PTS[0], FACE_PTS[17]]), 'face'], hamchin: [FACE_PTS[152], 'face'],
  hamcheek: [FACE_PTS[50], 'face'], hameyes: [mean([FACE_PTS[33], FACE_PTS[263]]), 'face'],
  hamear: [FACE_PTS[234], 'face'],
  hamneck: [v(0, -0.52, -0.06), 'body'], hamshoulders: [v(0, -0.47, -0.1), 'body'],
  hamchest: [v(0, -0.36, -0.12), 'body'], hamstomach: [v(0, -0.15, -0.12), 'body'],
};
const DIST = { touch: 0, close: 0.035, face: 0.1, body: 0.12 };
const BESIDE = { hamlrbeside: -0.2, hamlrat: -0.08 };
const MOVE_SIZE = { small: 0.04, normal: 0.1, large: 0.18 };

/* ---------------- parsing ---------------- */
// Returns [{ gloss, tags: ['hamfist', ...] }].
export function parseSiGML(xml) {
  const out = [];
  const re = /<hns_sign\b[^>]*?gloss="([^"]*)"[^>]*>([\s\S]*?)<\/hns_sign>/g;
  let m;
  while ((m = re.exec(xml))) {
    const manual = /<hamnosys_manual>([\s\S]*?)<\/hamnosys_manual>/.exec(m[2]);
    const tags = manual ? [...manual[1].matchAll(/<(ham\w+)\s*\/>/g)].map((t) => t[1]) : [];
    out.push({ gloss: m[1], tags });
  }
  return out;
}

// Tags → segments (split at hamreplace). Each segment is a full hand state.
export function segments(tags) {
  const segs = [];
  let s = null;
  const fresh = (prev) => ({
    shape: prev?.shape ?? null, thumbMod: prev?.thumbMod ?? null, ext: prev?.ext ?? null, palm: prev?.palm ?? null,
    loc: prev?.loc ?? 'hamchest', side: prev?.side ?? 0, dist: prev?.dist ?? null, moves: [], repeat: false,
  });
  s = fresh(null);
  for (const t of tags) {
    let m;
    if (SHAPES[t]) { s.shape = t; s.thumbMod = null; }
    else if (THUMB_MOD[t]) s.thumbMod = t;
    else if ((m = /^hamextfinger([udlroi]+)$/.exec(t))) s.ext = m[1];
    else if ((m = /^hampalm([udlroi]+)$/.exec(t))) s.palm = m[1];
    else if (LOC[t]) { s.loc = t; s.dist = null; }
    else if (t in BESIDE) s.side = BESIDE[t];
    else if (t === 'hamtouch') s.dist = DIST.touch;
    else if (t === 'hamclose') s.dist = DIST.close;
    else if ((m = /^hammove([udlroi]+)$/.exec(t))) s.moves.push({ dir: m[1], size: 'normal' });
    else if (t === 'hamsmallmod' || t === 'hamlargemod') {
      if (!s.moves.length) throw new Error(`${t} without a movement`);
      s.moves[s.moves.length - 1].size = t === 'hamsmallmod' ? 'small' : 'large';
    } else if (t === 'hamrepeatfromstart') s.repeat = true;
    else if (t === 'hamreplace') { segs.push(s); s = fresh(s); }
    else throw new Error(`Tag <${t}/> is not supported yet`);
  }
  segs.push(s);
  for (const [i, g] of segs.entries()) {
    if (!g.shape || !g.ext || !g.palm) throw new Error(`Part ${i + 1} needs a handshape, finger direction and palm direction`);
  }
  return segs;
}

/* ---------------- posing ---------------- */
// A pose of the right hand: wrist position, axes (s, f, n) and shape.
function handPose(seg) {
  const shape = shapeState(seg.shape, seg.thumbMod);
  const f = dirVec(seg.ext);
  const n = palmVec(f, seg.palm);
  const s = cross(f, n); // right hand: thumb side
  const L = handLocal(shape);
  const world = (p) => add(add(mul(s, p[0]), mul(f, p[1])), mul(n, p[2]));
  // Where the hand goes: its contact point on (or in front of) the location.
  const [spot, kind] = LOC[seg.loc];
  const dist = seg.dist ?? DIST[kind];
  const target = add(add(spot, v(seg.side, 0, 0)), mul(DIR.o, dist));
  const cps = contactPoints(L);
  let point;
  if (dist > DIST.close) point = 'palm';
  else {
    // the candidate that reaches deepest towards the body; ties keep the listed order
    const cand = SHAPES[seg.shape].contact;
    const depth = (k) => world(cps[k])[2];
    point = cand.reduce((best, k) => (depth(k) > depth(best) + 0.01 ? k : best), cand[0]);
  }
  const wrist = sub(target, world(cps[point]));
  return { wrist, s, f, n, shape, point, target };
}

const REST = (() => {
  const f = DIR.d; const n = DIR.l; // hand down by the thigh, palm in
  const shape = { flex: Object.fromEntries(FINGER_ORDER.map((k) => [k, FLEX.relaxed.slice()])), thumb: THUMB.relaxed };
  return { wrist: v(-0.2, 0.0, -0.03), s: cross(f, n), f, n, shape };
})();

// Blend two hand poses (k = 0..1). Axes: rotate f, then n, by the shortest turn.
function blend(a, b, k) {
  const turn = (x, y) => {
    const c = Math.max(-1, Math.min(1, dot(x, y)));
    const ang = Math.acos(c);
    if (ang < 1e-6) return x;
    let axis = cross(x, y);
    if (len(axis) < 1e-6) axis = Math.abs(x[1]) < 0.9 ? cross(x, DIR.u) : cross(x, DIR.l);
    return rotate(x, norm(axis), ang * k);
  };
  const f = norm(turn(a.f, b.f));
  let n = turn(a.n, b.n);
  n = norm(sub(n, mul(f, dot(n, f))));
  const flex = {};
  for (const name of FINGER_ORDER) flex[name] = a.shape.flex[name].map((x, j) => x + (b.shape.flex[name][j] - x) * k);
  const thumb = a.shape.thumb.map((p, j) => lerp(p, b.shape.thumb[j], k));
  return { wrist: lerp(a.wrist, b.wrist, k), s: cross(f, n), f, n, shape: { flex, thumb } };
}

// Elbow from a two-bone solve; the elbow hangs down, a little out and back.
function solveElbow(S, W, side = 'right') {
  const { upperArm: a, foreArm: b } = BODY;
  let d = sub(W, S);
  let dl = len(d);
  const maxR = (a + b) * 0.999;
  if (dl > maxR) { W = add(S, mul(d, maxR / dl)); d = sub(W, S); dl = maxR; }
  const dh = norm(d);
  const x = (a * a - b * b + dl * dl) / (2 * dl);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const pole = norm(v(side === 'right' ? -0.4 : 0.4, 1, 0.3));
  let perp = sub(pole, mul(dh, dot(pole, dh)));
  if (len(perp) < 1e-6) perp = v(0, 0, 1);
  return { elbow: add(add(S, mul(dh, x)), mul(norm(perp), h)), wrist: W };
}

/* ---------------- timeline ---------------- */
const ease = (k) => k * k * (3 - 2 * k);

// Keyframes of the right hand: [{ t, pose }]; frames are made by blending.
export function timeline(segs, fps = 30) {
  const keys = [];
  let t = 0;
  const push = (pose, dur) => { t += dur; keys.push({ t, pose }); };
  keys.push({ t: 0, pose: REST });
  push(REST, 0.3);
  segs.forEach((seg, i) => {
    const p = handPose(seg);
    push(p, i === 0 ? 0.55 : 0.35); // travel in, or change for the next part
    push(p, 0.35); // hold
    if (seg.moves.length) {
      let cur = p;
      for (const mv of seg.moves) {
        const end = { ...cur, wrist: add(cur.wrist, mul(dirVec(mv.dir), MOVE_SIZE[mv.size])) };
        push(end, mv.size === 'small' ? 0.2 : 0.35);
        cur = end;
      }
      if (seg.repeat) { push(p, 0.2); let c2 = p; for (const mv of seg.moves) { c2 = { ...c2, wrist: add(c2.wrist, mul(dirVec(mv.dir), MOVE_SIZE[mv.size])) }; push(c2, mv.size === 'small' ? 0.2 : 0.35); } }
      push(cur, 0.25);
    }
  });
  push(keys[keys.length - 1].pose, 0.15);
  push(REST, 0.5);
  push(REST, 0.3);
  const frames = [];
  for (let i = 0; i <= Math.round(t * fps); i++) {
    const ti = i / fps;
    let j = 0;
    while (j < keys.length - 2 && keys[j + 1].t < ti) j++;
    const a = keys[j], b = keys[j + 1];
    const k = b.t > a.t ? ease(Math.min(1, Math.max(0, (ti - a.t) / (b.t - a.t)))) : 1;
    frames.push({ t: ti, pose: blend(a.pose, b.pose, k) });
  }
  return { frames, duration: t, poses: segs.map(handPose) };
}

/* ---------------- tracking points (raw motion format) ---------------- */
const IMG = { w: 1280, h: 720, scale: 590, cx: 640, cy: 600 };
const img = (p) => [(IMG.cx + p[0] * IMG.scale) / IMG.w, (IMG.cy + p[1] * IMG.scale) / IMG.h];
const r4 = (x) => Math.round(x * 10000) / 10000;

// Pose landmarks 0–32 (MediaPipe order) for a right-hand pose.
function poseLandmarks(hp, handWorld) {
  const P = new Array(33).fill(null).map(() => [0, 0.6, 0, 0]); // unseen legs etc.
  const F = FACE_PTS;
  const set = (i, p, vis = 1) => { P[i] = [p[0], p[1], p[2], vis]; };
  set(0, F[1]);
  set(1, mean([F[133], F[33]])); set(2, mean([F[362], F[263]])); set(3, F[263]);
  set(4, mean([F[133], F[33]])); set(5, mean([F[133], F[33]])); set(6, F[33]);
  set(2, v(0.03, -0.665, -0.085)); set(5, v(-0.03, -0.665, -0.085));
  set(7, F[454]); set(8, F[234]); set(9, add(F[0], v(0.02, 0, 0))); set(10, add(F[0], v(-0.02, 0, 0)));
  set(11, BODY.shoulderL); set(12, BODY.shoulderR); set(23, BODY.hipL); set(24, BODY.hipR);
  // left arm hangs, not seen → the lab relaxes it
  set(13, v(0.19, -0.2, 0), 0); set(15, v(0.2, 0.05, -0.02), 0); set(17, v(0.2, 0.1, -0.02), 0); set(19, v(0.2, 0.1, -0.02), 0); set(21, v(0.2, 0.08, -0.03), 0);
  const { elbow, wrist } = solveElbow(BODY.shoulderR, hp.wrist);
  set(14, elbow); set(16, wrist); set(18, handWorld[17]); set(20, handWorld[5]); set(22, handWorld[2]);
  return P;
}

export function rawFrame(hp) {
  const L = handLocal(hp.shape);
  const world = L.map((p) => add(hp.wrist, add(add(mul(hp.s, p[0]), mul(hp.f, p[1])), mul(hp.n, p[2]))));
  const pose = poseLandmarks(hp, world);
  const centre = mean([world[0], world[5], world[9], world[13], world[17]]);
  const faceIdx = Object.keys(FACE_PTS).map(Number);
  const zRef = FACE_PTS[1][2];
  return {
    w: IMG.w,
    h: IMG.h,
    p: pose.map((q) => [r4(q[0]), r4(q[1]), r4(q[2]), q[3]]),
    pi: pose.map((q) => { const [x, y] = img(q); return [r4(x), r4(y), q[3]]; }),
    hl: null,
    hr: { w: world.map((p) => sub(p, centre).map(r4)), i: world.map((p) => img(p).map(r4)) },
    f: { i: faceIdx, p: faceIdx.map((k) => { const q = FACE_PTS[k]; const [x, y] = img(q); return [r4(x), r4(y), r4((q[2] - zRef) * IMG.scale / IMG.w)]; }) },
    bs: null,
  };
}

// A whole sign → a motion file the lab can load (press Re-process to fit it to the avatar).
export function signToMotion(sign, { fps = 30, sourceName } = {}) {
  const segs = segments(sign.tags);
  const tl = timeline(segs, fps);
  return {
    format: 'corea11y-motion',
    version: 1,
    created: new Date().toISOString(),
    source: { name: sourceName || sign.gloss, fps, generator: `tools/hamnosys ${VERSION}`, hamnosys: sign.tags.join(' '),
      note: 'Made from a HamNoSys code by the virtual signer. Load it in the avatar lab, then press Re-process with current lab.' },
    duration: tl.duration,
    bones: ['spine'],
    frames: tl.frames.map((f) => ({ t: Math.round(f.t * 1000) / 1000, q: [[0, 0, 0, 1]], e: {}, raw: rawFrame(f.pose) })),
  };
}

// For checks: the final pose of each part, in world terms.
export function describe(sign) {
  return segments(sign.tags).map((seg) => {
    const p = handPose(seg);
    const L = handLocal(p.shape).map((q) => add(p.wrist, add(add(mul(p.s, q[0]), mul(p.f, q[1])), mul(p.n, q[2]))));
    return { seg, wrist: p.wrist, f: p.f, n: p.n, s: p.s, point: p.point, target: p.target, hand: L };
  });
}
