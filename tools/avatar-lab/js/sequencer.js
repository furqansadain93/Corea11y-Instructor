// Sentence sequencer: joins sign motions into one motion, from rest to rest,
// with smooth transitions and the sentence's face (e.g. question brows).

import * as THREE from 'three';
import { MOTION_FORMAT, MOTION_VERSION } from './motion.js';

const FPS = 30;
export const TIMING = {
  startHold: 0.35, // rest before the first sign
  intoFirst: 0.4, // rest -> first sign
  between: 0.5, // sign -> sign (Deaf ASL viewers preferred ~0.5 s avatar transitions over the human 0.23 s: Al-khazraji et al., ASSETS 2021)
  betweenLetters: 0.08, // letter -> letter inside a spelled word
  outOfLast: 0.45, // last sign -> rest
  endHold: 0.3,
  questionHold: 0.4, // a question holds its last sign
  maxTurn: 320, // degrees per second
  datasetSpeed: 1.3,
  reachThenSign: true, // inside a sentence: hands travel to the next sign's start, then the whole sign plays
  joinSigns: true, // dictionary recordings: drop the raise-from-rest and the final hold inside sentences // dictionary videos are signed slowly and clearly; play a little faster in sentences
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

// Sentence joining for dictionary recordings. A dictionary video starts from
// rest, raises the hand, signs, then holds the last position. Inside a
// sentence a signer goes straight from one sign to the next, so keep only the
// part where the sign happens: from the moment the hand is mostly raised to
// the end of the last real movement (plus a short settle).
const ARM_BONES = ['rightUpperArm', 'rightLowerArm', 'leftUpperArm', 'leftLowerArm'];

export function activeWindow(data, relaxed, { raised = 0.3, lead = 0.12, still = 60, settle = 0.15 } = {}) {
  const fr = data.frames;
  const n = fr.length;
  if (n < 6) return [0, n - 1];
  const idx = (names) => names.map((b) => data.bones.indexOf(b)).filter((j) => j >= 0);
  const arms = idx(ARM_BONES);
  const moving = idx([...ARM_BONES, 'rightHand', 'leftHand']);
  // How far the arms are from rest in each frame (largest bone angle).
  const away = fr.map((f) => Math.max(0, ...arms.map((j) => {
    const name = data.bones[j];
    return relaxed[name] ? _a.fromArray(f.q[j]).angleTo(relaxed[name]) : 0;
  })));
  const peak = Math.max(...away);
  if (peak < 0.3) return [0, n - 1]; // a sign made near rest: keep it all
  // Start looking after the arms are lowest in the first half (the rest pose).
  let lo = 0;
  for (let i = 1; i < n / 2; i++) if (away[i] < away[lo]) lo = i;
  let i0 = away.findIndex((a, i) => i >= lo && a >= away[lo] + raised * (peak - away[lo]));
  if (i0 < 0) i0 = 0;
  // Speed of the fastest moving bone, degrees per second.
  const speed = fr.map((f, i) => {
    if (i === 0) return 0;
    const dt = Math.max(1e-3, f.t - fr[i - 1].t);
    return Math.max(...moving.map((j) => _a.fromArray(f.q[j]).angleTo(_b.fromArray(fr[i - 1].q[j])))) * (180 / Math.PI) / dt;
  });
  // Average over 3 frames so tracking jitter doesn't count as movement.
  const smooth = speed.map((v, i) => (speed[Math.max(0, i - 1)] + v + speed[Math.min(n - 1, i + 1)]) / 3);
  let last = n - 1;
  while (last > i0 && smooth[last] < still) last--;
  const fps = (n - 1) / Math.max(1e-3, fr[n - 1].t - fr[0].t);
  // Where the sign itself starts: the hands have risen most of the way and
  // pause (slowest moment) before the sign's own movement. Inside a sentence
  // the hands travel straight here from the previous sign.
  let reach = away.findIndex((a, i) => i >= i0 && a >= away[lo] + 0.6 * (peak - away[lo]));
  if (reach < 0) reach = i0;
  const look = Math.min(last, reach + Math.round(0.3 * fps));
  for (let i = reach + 1; i <= look; i++) if (smooth[i] < smooth[reach]) reach = i;
  i0 = Math.max(0, i0 - Math.round(lead * fps)); // keep the start of the movement
  let i1 = Math.min(n - 1, last + Math.round(settle * fps));
  if (i1 - i0 < 4) { i0 = Math.max(0, i0 - 2); i1 = Math.min(n - 1, i1 + 2); }
  reach = Math.min(Math.max(reach, i0), i0 + Math.floor(0.4 * (i1 - i0)));
  // Where the sign ends inside a sentence: before the hands drop back to rest
  // (the last frame still 60% raised), never cutting more than 40% of the sign.
  let leave = -1;
  for (let i = i1; i > reach; i--) if (away[i] >= away[lo] + 0.6 * (peak - away[lo])) { leave = i; break; }
  if (leave > 0) {
    const end = Math.min(n - 1, leave + Math.round(0.08 * fps));
    i1 = Math.max(end, reach + 4, i0 + Math.ceil(0.6 * (i1 - i0)));
  }
  return [Math.max(0, i0), i1, reach];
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
  // Pose of a clip at a time inside it (between recorded frames).
  const poseAt = (clip, fr, time) => {
    let i = 0;
    while (i < fr.length - 2 && fr[i + 1].t <= time) i++;
    const a = fr[i];
    const b = fr[Math.min(i + 1, fr.length - 1)];
    const k = b.t > a.t ? Math.min(1, Math.max(0, (time - a.t) / (b.t - a.t))) : 0;
    const qa = toFull(clip, a);
    const qb = toFull(clip, b);
    const q = qa.map((x, j) => _a.fromArray(x).slerp(_b.fromArray(qb[j]), k).toArray());
    const e = {};
    for (const key of new Set([...Object.keys(a.e || {}), ...Object.keys(b.e || {})])) e[key] = (a.e?.[key] ?? 0) * (1 - k) + (b.e?.[key] ?? 0) * k;
    return { q, e };
  };

  clips.forEach((clip, ci) => {
    const dataset = !!clip.data.source?.dataset;
    let fr;
    // Inside a sentence (not the first sign) a dictionary sign starts where the
    // hands reach it: the transition carries them there, then the whole sign
    // plays. (Blending into a sign that is already playing smeared its start.)
    let reachFirst = false;
    if (dataset && timing.joinSigns) {
      const [i0, i1, reach] = activeWindow(clip.data, relaxed);
      reachFirst = ci > 0 && timing.reachThenSign;
      fr = clip.data.frames.slice(reachFirst ? reach : i0, i1 + 1);
    } else {
      fr = trimIdle(clip.data, relaxed);
    }
    const speed = dataset ? timing.datasetSpeed : 1;
    const base = fr[0].t;
    const end = fr[fr.length - 1].t;
    const minGap = ci === 0 ? timing.intoFirst : clip.letter && clips[ci - 1].letter ? timing.betweenLetters : timing.between;
    // Transition length from how far the hands must turn.
    const firstQ = toFull(clip, fr[0]);
    let turn = 0;
    prevQ.forEach((x, j) => { turn = Math.max(turn, _a.fromArray(x).angleTo(_b.fromArray(firstQ[j])) * 180 / Math.PI); });
    const D = Math.min(reachFirst ? 0.7 : 0.6, Math.max(minGap, turn / timing.maxTurn));
    // The next sign already starts moving during the transition (signers
    // don't stop between signs): blend from the previous pose into the next
    // sign as it plays, so there is no pause-then-go.
    const t0 = t + 1 / FPS;
    const steps = Math.max(1, Math.round(D * FPS));
    for (let st = 1; st <= steps; st++) {
      t += 1 / FPS;
      const local = reachFirst ? base : Math.min(end, base + (t - t0) * speed);
      const k = ease(st / steps);
      const nx = poseAt(clip, fr, local);
      const q = prevQ.map((x, j) => _a.fromArray(x).slerp(_b.fromArray(nx.q[j]), k).toArray());
      const e = {};
      for (const key of new Set([...Object.keys(prevE), ...Object.keys(nx.e)])) e[key] = (prevE[key] ?? 0) * (1 - k) + (nx.e[key] ?? 0) * k;
      push(q, e);
    }
    // Rest of the sign, at the clip's own pace (the whole sign after a reach).
    const playFrom = reachFirst ? t : t0;
    let local = Math.min(end, base + (t - playFrom) * speed);
    while (local < end - 1e-6) {
      t += 1 / FPS;
      local = Math.min(end, base + (t - playFrom) * speed);
      const nx = poseAt(clip, fr, local);
      push(nx.q, nx.e);
    }
    // src: which part of the source recording this is (for the real-video view).
    segments.push({ id: clip.id, label: clip.label || clip.id, t0: Math.round(t0 * 1000) / 1000, t1: Math.round(t * 1000) / 1000,
      src: { t0: base, t1: end, speed } });
    const last = poseAt(clip, fr, end);
    prevQ = last.q;
    prevE = last.e;
    // A question holds its last sign, waiting for the answer.
    if (question && ci === clips.length - 1) {
      for (let st = 0; st < Math.round(timing.questionHold * FPS); st++) { t += 1 / FPS; push(prevQ, prevE); }
      segments[segments.length - 1].t1 = Math.round(t * 1000) / 1000;
    }
  });
  blend(prevQ, restQ, prevE, {}, timing.outOfLast);
  for (let s = 0; s < Math.round(timing.endHold * FPS); s++) { push(restQ, {}); t += 1 / FPS; }
  t -= 1 / FPS;

  // Sentence face and head: fade in during the first transition, out during the last.
  if ((face || question?.headDeg) && segments.length) {
    const on = segments[0].t0 + 0.15; // segments now start with their transition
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
export const WH_BROWS = false;
export function questionFace(kind, names) {
  if (!kind) return null;
  const has = (n) => names.includes(n);
  if (kind === 'wh-question') {
    // Lowered brows are the ASL wh-question face; not confirmed for PSL, and
    // on Dayya it read as angry (Frank, 2026-12-04). No brow change until the
    // Deaf tester says what PSL does; the small head tilt stays.
    if (!WH_BROWS) return null;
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
