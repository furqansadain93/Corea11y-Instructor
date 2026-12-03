# HamNoSys to Dayya

Plays HamNoSys sign codes (SiGML `hns_sign` form) on our own VRM avatars, such as Dayya, through the avatar lab. Built on Computer B, 30 Nov 2026. Version 0.1.0.

## How it works

The avatar lab already turns camera tracking points (MediaPipe body, hands and face) into avatar movement. It fits touches to the avatar's own face and keeps the hands out of its body and head. This tool writes the tracking points a camera would have seen if a person signed the code: a **virtual signer**. It writes them in the same raw format the tracker stores in motion files. The lab's **Re-process with current lab** then plays them on whichever avatar is loaded.

1. **Read** the tags of each `<hns_sign>`. `<hamreplace/>` starts the next part of the sign.
2. **Hand:** 21 hand points from the handshape (finger bends and thumb position), turned to the finger direction and palm direction.
3. **Place:** the hand's contact point goes on the location: the index finger for `hamfinger2`, the fist front for `hamfist`, the fingertips for `hampinchall`, otherwise the palm. With `hamtouch` it sits on the spot, with `hamclose` it's 3.5 cm away, and otherwise 10 cm (face) or 12 cm (body) in front of it. `hamlrbeside` moves the hand out to the side.
4. **Arm:** the elbow is solved with the elbow hanging down.
5. **Time:** rest, travel in, hold, the movement (repeated with `hamrepeatfromstart`), then back to rest, at 30 frames a second.

## Run it

```
node make-motion.mjs samples/five-signs.sigml out
node test.mjs
```

Then, in the avatar lab:

1. Load Dayya.
2. Press **Load motion** and pick `out/<sign>.motion.json`.
3. Press **Re-process with current lab**, then **Play**. Slow motion helps to check handshapes.

`out/` isn't committed; make the files again with the command above.

## Palm rule

A palm label means what it says when the fingers point out, towards the viewer. For other finger directions, the frame turns with the fingers. Examples:

| Fingers | Palm tag | Palm faces |
|---|---|---|
| up (`hamextfingeru`) | `hampalmd` | the viewer |
| up | `hampalmu` | the signer (back of the hand to the viewer) |
| left (`hamextfingerl`) | `hampalml` | the signer |
| left | `hampalmd` | down |

The fingers-up rows were checked on the UEA CWASA avatar, 29–30 Nov 2026. The rule for other finger directions is the same turn, but it has only been checked on Dayya, not on CWASA. If we ever play these codes on CWASA, check one fingers-left sign there first.

## Supported tags (0.1.0)

- **Handshapes:**
  - `hamflathand`: thumb along the side by default.
  - `hamfist`: thumb along the index, as in PSL A.
  - `hamfinger2` and `hamfinger23`: thumb across the curled fingers.
  - `hampinchall`: fingertips bunched with the thumb.
- **Thumb:** `hamthumbacrossmod`, `hamthumboutmod`, `hamthumbopenmod` (treated as across).
- **Directions:** `hamextfinger…` and `hampalm…` with any of u, d, l, r, o, i and their combinations.
- **Locations:** `hamforehead`, `hamnose`, `hamlips`, `hamchin`, `hamcheek`, `hameyes`, `hamear`, `hamneck`, `hamshoulders`, `hamchest`, `hamstomach`, plus `hamlrbeside`, `hamlrat`, `hamtouch`, `hamclose`.
- **Movement:** `hammove…` in straight lines, `hamsmallmod`, `hamlargemod`, `hamrepeatfromstart`.
- **Not yet:** two hands, circles and arcs, non-manual features (face, mouth), other handshapes.

Any tag that isn't supported is reported by name and the sign is skipped. Unsupported tags are never silently ignored, which is the mistake `hammouth` caused on CWASA.

## What was checked (30 Nov 2026)

- `node test.mjs`: 36/36.
- **Dayya v0.2 calm** in the lab, each sign paused at its hold and compared with the PSL dictionary clip, by eye:

| Sign | Match |
|---|---|
| A | Fist, palm to the viewer, thumb up along the index, hand by the shoulder with the elbow down |
| B | Flat hand, palm to the viewer, thumb across the palm |
| Mother | Index on the nose, then flat hand on the forehead, palm in. Fixed from `hampalmd`, which showed the palm down. |
| Eat | Bunched fingertips up to the lips from below. Fixed from fingers-in, which put her sleeve over her face. |
| Water | Fist at the lips, thumb out. The clip's hand wasn't visible in the sampled frames, so this one needs a person to check. |

## Rules

- **The codes in `samples/` are test codes**, written from the PSL dictionary clips (© FESF) as reference. No video is stored here. They haven't been reviewed by a fluent signer.
- The repo rule is that signs come from licensed, recorded Deaf signers and are checked by a fluent reviewer. Decided 30 Nov 2026: a code counts as a library sign when it's read from a licensed Deaf signer's recording and a fluent reviewer checks it on the avatar. See `docs/DECISIONS.md`.
