// Sentence sequencer: joins sign motions into one motion, from rest to rest,
// with smooth transitions and the sentence's face (e.g. question brows).

import * as THREE from 'three';
import { MOTION_FORMAT, MOTION_VERSION } from './motion.js';

const FPS = 30;
export const TIMING = {
  startHold: 0.35, // rest before the first sign
  intoFirst: 0.4, // rest -> first sign
  between: 0.15, // sign -> sign
  betweenLetters: 0.08, // letter -> letter inside a spelled word
  outOfLast: 0.45, // last sign -> rest
  endHold: 0.3,
  questionHold: 0.4, // a question holds its last sign
  maxTurn: 400, // degrees per second
  datasetSpeed: 1.3, // dictionary videos are signed slowly and clearly; play a little faster in sentences
};

const _a = new THREE.Quaternion();
const _b = new THREE.Quaternion();
const ease = (x) => x * x * (3 - 2 * x);

// Is this frame resting (arms down)? Compared with the relaxed pose.
function isIdle(frame, bones, relaxed, limitDeg = 12) {
  const arms = ['leftUpperArm', 'leftLowerArm', 'rightUpperArm', 'rightLowerArm'];
  for (const name of arms) {
    const j = bones.indexOf(name);
    if (j < 0 || !relaxed[name]) continue;
    _a.fromArray(frame.q[j]);
    if (_a.angleTo(relaxed[name]) > limitDeg * Math.PI / 180) return false;
  }
  return true;
}

// Frames of a recorded sign without the resting time before and after it.
export function trimIdle(data, relaxed) {
  const fr = data.frames;
  let i0 = 0;
  let i1 = fr.length - 1;
  while (i0 < i1 && isIdle(fr[i0], data.bones, relaxed)) i0++;
  while (i1 > i0 && isIdle(fr[i1], data.bones, relaxed)) i1--;
  return fr.slice(Math.max(0, i0 - 1), Math.min(fr.length, i1 + 2));
}

/**
 * clips: [{ id, label, data (motion JSON), letter?: true }]
 * relaxed: { boneName: THREE.Quaternion } (rest pose, from the retargeter)
 * face: null | { name: value } held (with fades) while signing, e.g. question brows.
 * Returns a motion JSON with extra `segments: [{ id, label, t0, t1 }]`.
 */
/**
 * question: null | { face: {...}, headDeg, forwardSign } — the sentence's
 * question marking: face held while signing, head tilted forward by headDeg
 * (split between neck and head), and the last sign held a little longer.
 * PLACEHOLDER grammar: confirm with the Deaf tester.
 */
export function sequence(clips, relaxed, { face = null, question = null, timing = TIMING, meta = {} } = {}) {
  if (question?.face) face = question.face;
  const bones = [...new Set([...Object.keys(relaxed), ...clips.flatMap((c) => c.data.bones)])];
  const restQ = bones.map((name) => (relaxed[name] ? relaxed[name].toArray() : [0, 0, 0, 1]));
  const frames = [];
  const segments = [];
  let t = 0;

  const toFull = (clip, f) => bones.map((name, k) => {
    const j = clip.data.bones.indexOf(name);
    return j >= 0 ? f.q[j] : restQ[k];
  });
  const push = (q, e, g) => frames.push({ t: Math.round(t * 1000) / 1000, q: q.slice(), e: { ...(e || {}) }, ...(g ? { g } : {}) });
  // Big turns need more time: at least `seconds`, and no bone faster than
  // timing.maxTurn degrees per second (on average).
  const blend = (qa, qb, ea, eb, minSeconds) => {
    let turn = 0;
    qa.forEach((x, j) => { _a.fromArray(x); _b.fromArray(qb[j]); turn = Math.max(turn, _a.angleTo(_b) * 180 / Math.PI); });
    const seconds = Math.min(0.6, Math.max(minSeconds, turn / timing.maxTurn));
    const steps = Math.max(1, Math.round(seconds * FPS));
    for (let s = 1; s < steps; s++) {
      const k = ease(s / steps);
      t += 1 / FPS;
      const q = qa.map((x, j) => { _a.fromArray(x); _b.fromArray(qb[j]); return _a.slerp(_b, k).toArray(); });
      const e = {};
      for (const key of new Set([...Object.keys(ea), ...Object.keys(eb)])) e[key] = (ea[key] ?? 0) * (1 - k) + (eb[key] ?? 0) * k;
      push(q, e);
    }
    t += 1 / FPS;
  };

  // Rest hold
  for (let s = 0; s < Math.round(timing.startHold * FPS); s++) { push(restQ, {}); t += 1 / FPS; }
  t -= 1 / FPS;
  let prevQ = restQ;
  let prevE = {};
  clips.forEach((clip, ci) => {
    const fr = trimIdle(clip.data, relaxed);
    const firstQ = toFull(clip, fr[0]);
    const gap = ci === 0 ? timing.intoFirst : clip.letter && clips[ci - 1].letter ? timing.betweenLetters : timing.between;
    blend(prevQ, firstQ, prevE, fr[0].e || {}, gap);
    const t0 = t;
    const base = fr[0].t;
    const speed = clip.data.source?.dataset ? timing.datasetSpeed : 1;
    fr.forEach((f, k) => {
      if (k > 0) t = t0 + (f.t - base) / speed;
      push(toFull(clip, f), f.e, f.g);
    });
    segments.push({ id: clip.id, label: clip.label || clip.id, t0: Math.round(t0 * 1000) / 1000, t1: Math.round(t * 1000) / 1000 });
    prevQ = toFull(clip, fr[fr.length - 1]);
    prevE = fr[fr.length - 1].e || {};
    // A question holds its last sign, waiting for the answer.
    if (question && ci === clips.length - 1) {
      for (let s = 0; s < Math.round(timing.questionHold * FPS); s++) { t += 1 / FPS; push(prevQ, prevE); }
      segments[segments.length - 1].t1 = Math.round(t * 1000) / 1000;
    }
  });
  blend(prevQ, restQ, prevE, {}, timing.outOfLast);
  for (let s = 0; s < Math.round(timing.endHold * FPS); s++) { push(restQ, {}); t += 1 / FPS; }
  t -= 1 / FPS;

  // Sentence face and head: fade in during the first transition, out during the last.
  if ((face || question?.headDeg) && segments.length) {
    const on = segments[0].t0 - timing.intoFirst * 0.5;
    const off = segments[segments.length - 1].t1 + timing.outOfLast * 0.5;
    const jn = bones.indexOf('neck');
    const jh = bones.indexOf('head');
    const tilt = new THREE.Quaternion();
    const axis = new THREE.Vector3(1, 0, 0);
    for (const f of frames) {
      const w = Math.min(1, Math.max(0, (f.t - (on - 0.2)) / 0.2)) * Math.min(1, Math.max(0, (off + 0.2 - f.t) / 0.2));
      if (w <= 0) continue;
      if (face) for (const [k, v] of Object.entries(face)) f.e[k] = Math.max(f.e[k] ?? 0, v * w);
      if (question?.headDeg) {
        const half = (question.headDeg * w * (question.forwardSign || 1) * Math.PI / 180) / (jn >= 0 ? 2 : 1);
        tilt.setFromAxisAngle(axis, half);
        for (const j of [jn, jh]) {
          if (j < 0) continue;
          f.q[j] = _a.fromArray(f.q[j]).multiply(tilt).toArray();
        }
      }
    }
  }
  for (const f of frames) for (const k of Object.keys(f.e)) f.e[k] = Math.round(f.e[k] * 1000) / 1000;

  return {
    format: MOTION_FORMAT,
    version: MOTION_VERSION,
    created: new Date().toISOString(),
    ...meta,
    duration: frames[frames.length - 1].t,
    bones,
    frames,
    segments,
  };
}

// Question marking for a sentence (placeholder rules until the Deaf tester
// confirms): yes/no = raised brows, head forward; where/what = lowered brows,
// head slightly forward. forwardSign: +1 or -1 so the head tips towards the viewer.
export function questionMarking(kind, names, forwardSign) {
  if (!kind) return null;
  return { kind, face: questionFace(kind, names), headDeg: kind === 'yes-no-question' ? 10 : 6, forwardSign };
}

// Face for a question, using what the avatar has: VRoid brow shapes first,
// then the 52 face shapes, then the basic "surprised" preset.
export function questionFace(kind, names) {
  if (!kind) return null;
  const has = (n) => names.includes(n);
  if (kind === 'wh-question') {
    if (has('browsDown')) return { browsDown: 0.8 };
    if (has('Fcl_BRW_Angry')) return { Fcl_BRW_Angry: 0.45 };
    if (has('browDownLeft')) return { browDownLeft: 0.5, browDownRight: 0.5 };
    return null;
  }
  if (has('browsUp')) return { browsUp: 0.9 };
  if (has('Fcl_BRW_Surprised')) return { Fcl_BRW_Surprised: 0.6 };
  if (has('browInnerUp')) return { browInnerUp: 0.6, browOuterUpLeft: 0.5, browOuterUpRight: 0.5 };
  if (has('surprised')) return { surprised: 0.45 };
  return null;
}

// Which segment is playing at time t (for the "Now signing" caption).
export function segmentAt(segments, t) {
  return (segments || []).find((s) => t >= s.t0 - 0.05 && t <= s.t1 + 0.05) || null;
}
