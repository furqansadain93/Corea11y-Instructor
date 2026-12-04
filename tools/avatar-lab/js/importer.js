// Turn raw tracking (our lab's "raw" format: MediaPipe pose + hands, world and
// image coordinates) into an avatar motion file, the same way the lab does for
// a tracked video: smoothing, retargeting with hand contact, presence relaxing.
// Used by import.html for whole sign datasets (e.g. scripts/import_slt.py).

import * as THREE from 'three';
import { LandmarkSmoother, SMOOTHING_PRESETS } from './filters.js';
import { MotionRecorder, decodeRaw } from './motion.js';
import { mapBlendshapes, gazeFromBlendshapes } from './retarget.js';

/**
 * rawSign: { id, label, fps, frames: [encodeRaw-style frames] }
 * Returns a corea11y-motion JSON (without raw data, to keep files small).
 */
// MediaPipe's 3D body points are least reliable up and down when the video is
// cropped at the waist (hips guessed). The picture itself is accurate across
// and up/down, so rebuild x/y from the image (scaled by shoulder width) and keep
// only the depth (z) from the 3D points.
function bodyFromImage(r) {
  if (!r.pose || !r.poseImg) return r.pose;
  const W = r.width || 1;
  const H = r.height || 1;
  const px = (p) => ({ x: p.x * W, y: p.y * H });
  const ls = px(r.poseImg[11]);
  const rs = px(r.poseImg[12]);
  const shImg = Math.hypot(ls.x - rs.x, ls.y - rs.y);
  const shW = Math.hypot(r.pose[11].x - r.pose[12].x, r.pose[11].y - r.pose[12].y);
  if (shImg < 1e-6 || shW < 1e-6) return r.pose;
  const k = shW / shImg;
  const mi = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 };
  const mw = { x: (r.pose[11].x + r.pose[12].x) / 2, y: (r.pose[11].y + r.pose[12].y) / 2 };
  return r.pose.map((p, i) => {
    const q = px(r.poseImg[i]);
    return { x: mw.x + (q.x - mi.x) * k, y: mw.y + (q.y - mi.y) * k, z: p.z, visibility: p.visibility };
  });
}

// Offline clean-up (the whole recording is known, unlike live tracking):
//  - a hand the tracker lost for a few frames is filled in between the frames
//    before and after (and held for a few frames at the start and end), so the
//    forearm doesn't snap when the hand drops out;
//  - points are smoothed over neighbouring frames in both directions, which
//    removes jitter without the delay of live smoothing.
const lerpPt = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * k, visibility: a.visibility });

function fillHandGaps(rs, side, maxGap) {
  const has = rs.map((r) => !!r.hands[side]);
  const idx = has.map((h, i) => (h ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return;
  for (let k = 0; k < idx.length - 1; k++) {
    const a = idx[k];
    const b = idx[k + 1];
    if (b - a <= 1 || b - a - 1 > maxGap) continue;
    const A = rs[a].hands[side];
    const B = rs[b].hands[side];
    for (let i = a + 1; i < b; i++) {
      const t = (i - a) / (b - a);
      rs[i].hands[side] = { world: A.world.map((p, j) => lerpPt(p, B.world[j], t)), img: A.img.map((p, j) => lerpPt(p, B.img[j], t)), filled: true };
    }
  }
  const hold = Math.min(6, maxGap);
  for (let i = idx[0] - 1; i >= Math.max(0, idx[0] - hold); i--) rs[i].hands[side] = { ...rs[idx[0]].hands[side], filled: true };
  const L = idx[idx.length - 1];
  for (let i = L + 1; i <= Math.min(rs.length - 1, L + hold); i++) rs[i].hands[side] = { ...rs[L].hands[side], filled: true };
}

function smoothSeries(rs, get, set, radius) {
  const w = [];
  for (let d = -radius; d <= radius; d++) w.push(Math.exp(-(d * d) / (2 * (radius / 2) ** 2)));
  const src = rs.map(get);
  rs.forEach((r, i) => {
    if (!src[i]) return;
    const out = src[i].map((p, j) => {
      let sx = 0; let sy = 0; let sz = 0; let sw = 0;
      for (let d = -radius; d <= radius; d++) {
        const q = src[i + d]?.[j];
        if (!q) continue;
        const ww = w[d + radius];
        sx += q.x * ww; sy += q.y * ww; sz += (q.z ?? 0) * ww; sw += ww;
      }
      return { x: sx / sw, y: sy / sw, z: sz / sw, visibility: p.visibility };
    });
    set(r, out);
  });
}

export function cleanRecording(rs, { maxGap = 12, radius = 2 } = {}) {
  for (const side of ['left', 'right']) fillHandGaps(rs, side, maxGap);
  smoothSeries(rs, (r) => r.pose, (r, v) => { r.pose = v; }, radius);
  smoothSeries(rs, (r) => r.poseImg, (r, v) => { r.poseImg = v; }, radius);
  for (const side of ['left', 'right']) {
    smoothSeries(rs, (r) => r.hands[side]?.world, (r, v) => { r.hands[side].world = v; }, radius);
    smoothSeries(rs, (r) => r.hands[side]?.img, (r, v) => { r.hands[side].img = v; }, radius);
  }
  // Face points (dense list) and face shapes.
  smoothSeries(rs, (r) => (r.face ? Array.from(r.face.landmarks, (p) => p || { x: 0, y: 0, z: 0 }) : null), (r, v) => { r.face.landmarks = v; }, radius);
  const keys = new Set(rs.flatMap((r) => Object.keys(r.blendshapes || {})));
  const src = rs.map((r) => r.blendshapes);
  rs.forEach((r, i) => {
    if (!r.blendshapes) return;
    const out = {};
    for (const k of keys) {
      let s = 0; let w = 0;
      for (let d = -radius; d <= radius; d++) {
        const b = src[i + d];
        if (!b) continue;
        const ww = Math.exp(-(d * d) / (2 * (radius / 2) ** 2));
        s += (b[k] || 0) * ww; w += ww;
      }
      if (w > 0 && s / w > 0.003) out[k] = s / w;
    }
    r.blendshapes = out;
  });
  return rs;
}

// After retargeting: remove short spikes (a hand seen back-to-front for a frame
// or two flips the forearm and wrist) and smooth rotations over neighbours.
const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();
export function cleanRotations(m, { spikeDeg = 40, maxSpike = 4, radius = 2 } = {}) {
  const thr = (spikeDeg * Math.PI) / 180;
  const F = m.frames;
  m.bones.forEach((name, j) => {
    // 1. Spikes
    for (let i = 1; i < F.length; i++) {
      _qa.fromArray(F[i - 1].q[j]);
      if (_qa.angleTo(_qb.fromArray(F[i].q[j])) <= thr) continue;
      let back = -1;
      for (let k = i + 1; k <= Math.min(F.length - 1, i + maxSpike); k++) {
        if (_qa.angleTo(_qb.fromArray(F[k].q[j])) < thr / 2) { back = k; break; }
      }
      if (back < 0) continue;
      const A = F[i - 1].q[j];
      const B = F[back].q[j];
      for (let k = i; k < back; k++) {
        const q = new THREE.Quaternion().fromArray(A).slerp(new THREE.Quaternion().fromArray(B), (k - (i - 1)) / (back - (i - 1)));
        F[k].q[j] = q.toArray();
      }
      i = back;
    }
    // 2. Smooth (weighted average of neighbours, same hemisphere)
    if (radius > 0) {
      const src = F.map((f) => f.q[j].slice());
      for (let i = 0; i < F.length; i++) {
        const acc = [0, 0, 0, 0];
        let ws = 0;
        for (let d = -radius; d <= radius; d++) {
          const q = src[i + d];
          if (!q) continue;
          const w = Math.exp(-(d * d) / (2 * (radius / 2) ** 2));
          const sgn = q[0] * src[i][0] + q[1] * src[i][1] + q[2] * src[i][2] + q[3] * src[i][3] < 0 ? -1 : 1;
          for (let c = 0; c < 4; c++) acc[c] += sgn * q[c] * w;
          ws += w;
        }
        const len = Math.hypot(...acc) || 1;
        F[i].q[j] = acc.map((v) => v / len);
      }
    }
  });
  return m;
}

// Option (off by default): when a hand is seen, use the hand tracker's wrist in
// the picture for the body's wrist too (they are often 20-60 px apart on
// 640x480 dictionary videos). Tested 2026-12-04: no clear gain, so not used.
function wristFromHand(r) {
  if (!r.poseImg) return;
  for (const [side, k] of [['left', 15], ['right', 16]]) {
    const h = r.hands[side];
    if (!h || !h.img?.[0]) continue;
    r.poseImg[k] = { x: h.img[0].x, y: h.img[0].y, z: 0, visibility: Math.max(r.poseImg[k].visibility ?? 0, 0.9) };
    if (r.pose?.[k]) r.pose[k] = { ...r.pose[k], visibility: Math.max(r.pose[k].visibility ?? 0, 0.9) };
  }
}

export function rawSignToMotion(stage, rawSign, { smoothing = 'off', clean = true, contact = true, imageXY = true, handWrist = false, faceGain = 1, applyOpts = {}, source = {} } = {}) {
  const rt = stage.retargeter;
  const preset = SMOOTHING_PRESETS[smoothing];
  const smoother = preset ? new LandmarkSmoother(preset) : null;
  const decoded = rawSign.frames.map((enc) => {
    const r = decodeRaw(enc);
    if (handWrist) wristFromHand(r);
    if (imageXY) r.pose = bodyFromImage(r);
    return r;
  });
  if (clean) cleanRecording(decoded);
  rt.restPose();
  rt.resetTracking();
  rt.resetNeutral();
  const names = stage.expressionNames();
  let faceBase = null;
  const rec = new MotionRecorder({ source: { name: rawSign.id, label: rawSign.label, fps: rawSign.fps, ...source } });
  const dt = 1 / (rawSign.fps || 25);
  decoded.forEach((r, i) => {
    const t = i * dt;
    const sm = (key, lms) => (lms && smoother ? smoother.smooth(key, lms, t) : lms || null);
    const frame = { t, pose: null, hands: { left: null, right: null }, face: null };
    frame.img = { width: r.width, height: r.height, pose: null, hands: { left: null, right: null }, face: null };
    if (r.pose) frame.pose = sm('pose', r.pose);
    if (r.poseImg) frame.img.pose = sm('poseImg', r.poseImg);
    for (const side of ['left', 'right']) {
      if (r.hands[side]) {
        frame.hands[side] = { world: sm(side, r.hands[side].world) };
        frame.img.hands[side] = sm(`${side}Img`, r.hands[side].img);
      } else if (smoother) {
        smoother.reset(side);
        smoother.reset(`${side}Img`);
      }
    }
    let calibrate = false;
    if (r.face) {
      frame.face = { landmarks: r.face.landmarks, width: r.width, height: r.height };
      frame.img.face = r.face.landmarks;
      if (!faceBase) { calibrate = true; faceBase = { ...(r.blendshapes || {}) }; }
    }
    // presenceSeconds: offline the whole video is known, so arms and hands
    // follow the signer at once instead of fading in over 0.35 s (live default),
    // which made the avatar late at the start of every sign.
    rt.apply(frame, { contact, scaleBy: 'shoulders', calibrate, presenceSeconds: 0.08, handMeansArm: true, ...applyOpts });
    // Face: the signer's first frame counts as their neutral face.
    const exprs = r.blendshapes ? mapBlendshapes(r.blendshapes, names, { gain: faceGain, base: faceBase }) : {};
    const gaze = r.blendshapes ? gazeFromBlendshapes(r.blendshapes) : null;
    rec.add(t, rt.getBoneQuats(), exprs, gaze, null);
  });
  rt.restPose();
  // Smaller files: 3 decimals (about 0.1 degree) and only bones that move.
  const m = rec.toJSON();
  if (clean) cleanRotations(m);
  const keep = m.bones.map((b, j) => j).filter((j) => m.frames.some((f) => f.q[j].some((v, k) => v !== (k === 3 ? 1 : 0))));
  m.bones = keep.map((j) => m.bones[j]);
  for (const f of m.frames) f.q = keep.map((j) => f.q[j].map((v) => Math.round(v * 1000) / 1000));
  delete m.created;
  return m;
}


// ---------- Holistic recordings (sign-language-translator "holistic" files) ----------
// Each file: { metadata: { size: {width, height} }, frames: [{ timestamp_ms,
// pose_landmarks, pose_world_landmarks, left/right_hand(_world)_landmarks,
// face_landmarks, face_blendshapes }] } — body, hands and face from one person.
const r4 = (v) => Math.round(v * 10000) / 10000;
export function holisticToRawSign(data, { id, label }) {
  const W = data.metadata?.size?.width || 1;
  const H = data.metadata?.size?.height || 1;
  const F = data.frames || [];
  const hand = (img, world) => (img?.length && world?.length ? { w: world.map((p) => [r4(p.x), r4(p.y), r4(p.z)]), i: img.map((p) => [r4(p.x), r4(p.y)]) } : null);
  const frames = F.map((fr) => {
    const bs = {};
    for (const b of fr.face_blendshapes || []) if (b.category_name !== '_neutral' && b.score > 0.003) bs[b.category_name] = r4(b.score);
    return {
      w: W,
      h: H,
      p: fr.pose_world_landmarks?.length ? fr.pose_world_landmarks.map((q) => [r4(q.x), r4(q.y), r4(q.z), r4(q.visibility ?? 1)]) : null,
      pi: fr.pose_landmarks?.length ? fr.pose_landmarks.map((q) => [r4(q.x), r4(q.y), r4(q.visibility ?? 1)]) : null,
      hl: hand(fr.left_hand_landmarks, fr.left_hand_world_landmarks),
      hr: hand(fr.right_hand_landmarks, fr.right_hand_world_landmarks),
      f: fr.face_landmarks?.length ? { i: fr.face_landmarks.map((_, k) => k), p: fr.face_landmarks.map((q) => [r4(q.x), r4(q.y), r4(q.z)]) } : null,
      bs: fr.face_blendshapes?.length ? bs : null,
    };
  });
  const ts = F.map((f) => f.timestamp_ms);
  const fps = ts.length > 1 ? Math.round((1000 * (ts.length - 1)) / Math.max(1, ts[ts.length - 1] - ts[0])) : 30;
  return { id, label, fps, frames };
}

// Gzip a JSON value (browser CompressionStream).
export async function gzipJson(value) {
  const stream = new Blob([JSON.stringify(value)]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
