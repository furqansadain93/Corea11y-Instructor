# Accuracy check: where Dayya loses the sign (2026-12-04)

Question (Frank): is the problem the signer videos, or the instructions we give Dayya?

## Method

For each sign, the same video frames are compared at each stage of our pipeline:

1. **Tracking** (MediaPipe points on the dictionary video), checked by eye against the video.
2. **Clean-up** (gap filling, smoothing): change in arm angles from step 1.
3. **Dayya** (retargeting, contact fitting, fade-in): Dayya's joints against the signer's, using measures that do not depend on body size:
   - upper arm and forearm direction in the picture (degrees; frames where the forearm points at the camera are left out),
   - finger bends at the knuckle (MCP) and middle joint (PIP), thumb bend,
   - which way the palm faces (3D).

Only frames with the hand raised count. Numbers are the 90th percentile (the bad frames), averaged over signs. Test set: 9 chosen signs (MOTHER, SCHOOL, TEA, COME, FRIEND, NAME, THIRST, GOOD, SEE), then 80 random signs.

## Results

| Stage | Finding |
| --- | --- |
| Clean-up | Innocent: changes arm angles by under 1.3° |
| Retargeting maths | Innocent: rebuilds perfect input with 0.000° error (test.html) |
| **Fade-in (our bug)** | When the wrist first appears, the arm blended in over 0.35 s (a live-webcam feature). On dictionary videos the wrist appears as the hand rises, so Dayya arrived ~9 frames late at the start of **every** sign |
| **Arm switched off (our bug)** | A hand in front of the chest is seen by the hand tracker but not the body tracker; Dayya relaxed that arm |
| **Join smear (our bug, fixed earlier today)** | The next sign played while blending in, smearing its first ~0.6 s |
| Tracking (video data) | Some hands are missed: tracked in 68-85% of raised frames (e.g. TEA's flat lower hand). Depth and fingers stay approximate |

80 random signs, 90th percentile error, before → after the two fixes:

| Measure | Before | After |
| --- | --- | --- |
| Forearm direction | 74° | 16° |
| Finger knuckle bend (MCP) | 23° | 11° |
| Finger middle bend (PIP) | 26° | 12° |
| Thumb bend | 12° | 6° |
| Palm facing | 41° | 15° |
| Upper arm direction | 14° | 15° (contact fitting moves it on purpose) |

Picture: `docs/img/accuracy-check-2026-12-04.jpg` (video with tracking, Dayya before, Dayya after).

## Answer

Both, but **most of the visible error was ours**: three pipeline bugs (fade-in, arm switched off, join smear). After fixing them, the remaining error comes mainly from the video data: missed hands (15-30% of frames), guessed depth, fingers. That part is what our own front + side recordings and the tester's review fix.

## Changes

- `retarget.js`: `presenceSeconds` option (live default 0.35 s); `handMeansArm` option (a seen hand keeps its arm on).
- `importer.js`: imports use `presenceSeconds: 0.08` and `handMeansArm: true`. `handWrist` option (hand tracker's wrist) tested, no clear gain, off.
- `sequencer.js`: a sign in a sentence ends before the hands drop back to rest (60% raised, max 40% cut).
- All 775 signs re-converted: `library/signs/slt.bundle.json.gz` (Dayya), `slt@MetaPerson-A.bundle.json.gz`.
- p205 (face) set still to be re-converted on the office PC with the new importer.

## Follow-up: hands into the body, angry face ("How are you?", same day)

- **Hands pulled into the face/body.** Near the face, contact fitting placed the hand relative to Dayya's eyes *including depth*. The videos' depth can't tell touching from in front (MediaPipe put MOTHER's touching hand behind the nose and YOU's hand level with it), and Dayya's big head magnified the error. Result: fingertips only 1.6–3.6 cm in front of her eye centre on DAUGHTER, SISTER, MOTHER, TEA, while her face surface is ~7 cm in front of it, so the fingers were inside her face. Fix (`faceDepthFromArms`, default on): near the face, place the hand across and up/down by the face, but take its distance in front of the body from the arm angles. Now 6.9–12.5 cm, at or just in front of the face surface. 80 random signs: no measure got worse (upper arm 15→14°, forearm 16→15°).
- **Angry face.** "What/where/how" questions lowered the brows to 80%: the ASL wh-question face, never confirmed for PSL, and on Dayya it read as angry. Turned off (`WH_BROWS = false` in sequencer.js) until the Deaf tester says what PSL does. The dictionary videos show single words, so they never show question faces.
- All 775 signs re-converted again. Picture: `docs/img/how-are-you-2026-12-04.png`.
