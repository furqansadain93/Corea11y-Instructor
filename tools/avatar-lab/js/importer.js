// Turn raw tracking (our lab's "raw" format: MediaPipe pose + hands, world and
// image coordinates) into an avatar motion file, the same way the lab does for
// a tracked video: smoothing, retargeting with hand contact, presence relaxing.
// Used by import.html for whole sign datasets (e.g. scripts/import_slt.py).

import { LandmarkSmoother, SMOOTHING_PRESETS } from './filters.js';
import { MotionRecorder, decodeRaw } from './motion.js';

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

export function rawSignToMotion(stage, rawSign, { smoothing = 'medium', contact = true, imageXY = true, source = {} } = {}) {
  const rt = stage.retargeter;
  const smoother = new LandmarkSmoother(SMOOTHING_PRESETS[smoothing] || SMOOTHING_PRESETS.medium);
  rt.restPose();
  rt.resetTracking();
  const rec = new MotionRecorder({ source: { name: rawSign.id, label: rawSign.label, fps: rawSign.fps, ...source } });
  const dt = 1 / (rawSign.fps || 25);
  rawSign.frames.forEach((enc, i) => {
    const t = i * dt;
    const r = decodeRaw(enc);
    if (imageXY) r.pose = bodyFromImage(r);
    const sm = (key, lms) => (lms ? smoother.smooth(key, lms, t) : null);
    const frame = { t, pose: null, hands: { left: null, right: null }, face: null };
    frame.img = { width: r.width, height: r.height, pose: null, hands: { left: null, right: null }, face: null };
    if (r.pose) frame.pose = sm('pose', r.pose);
    if (r.poseImg) frame.img.pose = sm('poseImg', r.poseImg);
    for (const side of ['left', 'right']) {
      if (r.hands[side]) {
        frame.hands[side] = { world: sm(side, r.hands[side].world) };
        frame.img.hands[side] = sm(`${side}Img`, r.hands[side].img);
      } else {
        smoother.reset(side);
        smoother.reset(`${side}Img`);
      }
    }
    rt.apply(frame, { contact, scaleBy: 'shoulders' });
    rec.add(t, rt.getBoneQuats(), {}, null, null);
  });
  rt.restPose();
  // Smaller files: 3 decimals (about 0.1 degree) and only bones that move.
  const m = rec.toJSON();
  const keep = m.bones.map((b, j) => j).filter((j) => m.frames.some((f) => f.q[j].some((v, k) => v !== (k === 3 ? 1 : 0))));
  m.bones = keep.map((j) => m.bones[j]);
  for (const f of m.frames) f.q = keep.map((j) => f.q[j].map((v) => Math.round(v * 1000) / 1000));
  delete m.created;
  return m;
}
