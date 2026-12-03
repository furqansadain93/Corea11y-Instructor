// PLACEHOLDER gestures: made-up movements so the text-to-sign flow can be
// tested before real signs are recorded. They are NOT Pakistan Sign Language
// and must never be published. Each dictionary entry without a recorded file
// has a small recipe: where the hand goes, its handshape and its movement.

import * as THREE from 'three';
import { FINGERS, frameRotation } from './retarget.js';
import { MotionRecorder } from './motion.js';
import { rigPoint } from './anchors.js';

const DEG = Math.PI / 180;
const FPS = 30;

// Finger curl in degrees: [thumb, index, middle, ring, little].
export const HANDSHAPES = {
  flat: [10, 3, 3, 3, 3],
  fist: [45, 85, 85, 85, 85],
  point: [45, 3, 85, 85, 85],
  V: [45, 3, 3, 85, 85],
  thumbUp: [0, 85, 85, 85, 85],
  curved: [25, 40, 40, 40, 40],
  O: [40, 55, 55, 55, 55],
  L: [0, 3, 85, 85, 85],
  Y: [0, 85, 85, 85, 3],
};
const LETTER_SHAPES = ['fist', 'flat', 'curved', 'O', 'point', 'V', 'L', 'Y', 'thumbUp'];

// Recipe for a fingerspelled letter (placeholder): handshape cycles by letter.
export function letterRecipe(letter) {
  const i = letter.toUpperCase().charCodeAt(0) - 65;
  return { at: 'letter', shape: LETTER_SHAPES[((i % LETTER_SHAPES.length) + LETTER_SHAPES.length) % LETTER_SHAPES.length], move: i % 3 === 0 ? 'tap' : 'hold', hands: 'right', duration: 0.45 };
}

function curlFingers(rt, side, shape) {
  const r = rt.rest[side];
  const palmOut = r.palm.y < 0 ? 1 : -1;
  const curls = HANDSHAPES[shape] || HANDSHAPES.flat;
  FINGERS.forEach((f, k) => {
    for (const b of f.bones) {
      const node = rt.nodes[`${side}${b}`];
      if (!node || !r.finger[b]) continue;
      const axis = new THREE.Vector3().crossVectors(r.finger[b], r.palm).multiplyScalar(palmOut).normalize();
      node.quaternion.setFromAxisAngle(axis, (f.name === 'Thumb' ? 0.5 : 1) * curls[k] * DEG);
    }
  });
}

function solveElbow(S, W, A, B, pole) {
  const u = W.clone().sub(S); const d = u.length(); u.normalize();
  const c = Math.min(1, Math.max(-1, (A * A + d * d - B * B) / (2 * A * d)));
  const s = Math.sqrt(Math.max(0, 1 - c * c));
  const p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
  return S.clone().addScaledVector(u, A * c).addScaledVector(p, A * s);
}

// Pose one arm so the index knuckle is at `K`, with the hand turned so the
// fingers point along `fingerDir` and the palm faces `palmDir` (rig space).
function placeHand(rt, side, K, fingerDir, palmDir) {
  const n = rt.nodes;
  const r = rt.rest[side];
  const palmRest = r.palm.clone().multiplyScalar(r.palm.y < 0 ? 1 : -1); // out of the palm
  const H = frameRotation(fingerDir, palmDir, r.handDir, palmRest) || new THREE.Quaternion();
  const S = rt.rigPos(n[`${side}UpperArm`]);
  const reach = (r.upperLen + r.foreLen) * 0.96;
  let W = K.clone().sub(r.knuckle.clone().applyQuaternion(H));
  if (W.distanceTo(S) > reach) W = S.clone().add(W.sub(S).setLength(reach));
  const outward = new THREE.Vector3(Math.sign(r.upper.x), 0, 0);
  const pole = new THREE.Vector3(0, -1, 0).addScaledVector(outward, 0.6).addScaledVector(rt.forward, -0.2);
  const E = solveElbow(S, W, r.upperLen, r.foreLen, pole);
  rt.setRig(n[`${side}UpperArm`], frameRotation(E.clone().sub(S), W.clone().sub(E), r.upper, rt.forward)
    || new THREE.Quaternion().setFromUnitVectors(r.upper, E.clone().sub(S).normalize()));
  rt.swingTo(n[`${side}LowerArm`], r.fore, W.clone().sub(E));
  rt.setRig(n[`${side}Hand`], H);
  rt.vrm.scene.updateMatrixWorld(true);
}

/**
 * Make a placeholder motion (corea11y-motion JSON) for one dictionary entry.
 * recipe: { at: 'chest'|'chin'|'forehead'|'front'|'letter', shape, move: 'tap'|'out'|'in'|'side'|'circle'|'hold',
 *           hands: 'right'|'both', duration }
 */
export function makePlaceholder(rt, id, recipe) {
  const n = rt.nodes;
  const spots = rt.touch.spots;
  const L = rt.rest.right.upperLen + rt.rest.right.foreLen;
  const fwd = rt.forward.clone();
  const up = new THREE.Vector3(0, 1, 0);
  const duration = recipe.duration || 0.9;
  const frames = Math.round(duration * FPS);
  const rec = new MotionRecorder({ source: { name: `placeholder-${id}`, fps: FPS, placeholder: true, note: 'PLACEHOLDER gesture, not real PSL. Do not publish.' } });

  rt.restPose();
  rt.vrm.scene.updateMatrixWorld(true);
  const sides = recipe.hands === 'both' ? ['right', 'left'] : ['right'];
  const base = {};
  for (const side of sides) {
    const lat = new THREE.Vector3(Math.sign(rt.rest[side].upper.x), 0, 0); // towards this hand's side
    const spot = (name) => (spots[name] ? rigPoint(rt, spots[name]) : rt.rigPos(n.upperChest || n.chest));
    let p;
    switch (recipe.at) {
      case 'chest': p = spot('chest').addScaledVector(fwd, 0.04 * L); break;
      case 'chin': p = spot('chin').addScaledVector(fwd, 0.05 * L); break;
      case 'forehead': p = spot('forehead').addScaledVector(fwd, 0.05 * L); break;
      case 'letter': p = spot('rightShoulder').addScaledVector(fwd, 0.45 * L).addScaledVector(up, 0.05 * L); break;
      default: p = spot('chest').addScaledVector(fwd, 0.4 * L).addScaledVector(up, 0.05 * L); break;
    }
    if (sides.length === 2) p.addScaledVector(lat, 0.12 * L);
    base[side] = { p, lat };
  }

  for (let i = 0; i <= frames; i++) {
    const u = i / frames;
    rt.restPose();
    for (const side of sides) {
      const { p, lat } = base[side];
      const off = new THREE.Vector3();
      switch (recipe.move) {
        case 'tap': off.addScaledVector(fwd, 0.05 * L * (1 - Math.cos(4 * Math.PI * u)) / 2); break;
        case 'out': off.addScaledVector(fwd, 0.2 * L * u); break;
        case 'in': off.addScaledVector(fwd, 0.2 * L * (1 - u)); break;
        case 'side': off.addScaledVector(lat, 0.08 * L * Math.sin(3 * Math.PI * u)); break;
        case 'qmark': {
          // Draw "?" facing the viewer: hook (arc over the top and down), then a dot.
          const r = 0.07 * L;
          if (u < 0.7) {
            const a = Math.PI * (1 - (u / 0.7) * 1.5); // 180 deg -> -90 deg
            off.addScaledVector(lat, -r * Math.cos(a)).addScaledVector(up, r * Math.sin(a) + r);
          } else if (u < 0.8) {
            off.addScaledVector(up, r * (1 - (u - 0.7) / 0.1)); // down the stem
          } else {
            off.addScaledVector(up, -0.035 * L).addScaledVector(fwd, 0.03 * L * Math.sin(Math.PI * (u - 0.8) / 0.2)); // the dot
          }
          break;
        }
        case 'circle': off.addScaledVector(lat, 0.06 * L * Math.sin(2 * Math.PI * u)).addScaledVector(up, 0.06 * L * (Math.cos(2 * Math.PI * u) - 1)); break;
        default: break;
      }
      const nearBody = ['chest', 'chin', 'forehead'].includes(recipe.at);
      // Near the body the palm faces the body; in front it faces the viewer.
      const palmDir = nearBody ? fwd.clone().negate() : fwd.clone();
      const fingerDir = nearBody ? lat.clone().negate().addScaledVector(up, 0.4).normalize() : up.clone();
      placeHand(rt, side, p.clone().add(off), fingerDir, palmDir);
      curlFingers(rt, side, recipe.shape);
    }
    rt.vrm.scene.updateMatrixWorld(true);
    rec.add(i / FPS, rt.getBoneQuats(), {}, null, null);
  }
  rt.restPose();
  const data = rec.toJSON();
  data.placeholder = true;
  return data;
}
