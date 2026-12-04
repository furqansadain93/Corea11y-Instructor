# Handoff log

Newest entry at the top. Every session ends by adding one entry.

Template:

```
## YYYY-MM-DD HH:MM (PKT) — Computer A/B
**Did:** what changed (files/areas)
**Checks:** what was run, result
**Half-done:** anything left mid-way, and where
**Next:** the most useful next step
**Needs from Frank:** inputs, keys, decisions
```

---

## 2026-12-04 (PKT), 37th entry: Computer A (cloud session)
**Did:** Strategy change (DECISIONS): MVP = our own signer's real video joined sign by sign, face replaced by an AI face (FaceFusion); avatar = description-built signs (handshape set + location + movement + palm + face). FaceFusion 3.9.2 installed on the office PC (`C:\Users\admin\facefusion-app`, conda env `facefusion`). Intel graphics (DirectML) ran out of memory, so it runs on CPU: `python facefusion.py run --open-browser --execution-providers cpu --video-memory-strategy strict --face-mask-types box occlusion`. Settings: face_swapper only (hyperswap_1a_256), weight 1 (UI resets to 0.5 on reload), face selector mode "one", occlusion mask on. First test on MOTHER dictionary clip: signing untouched, but face weight was 0.5; second run unchanged face (likely selector mode "reference"); to re-test.
**Checks:** MOTHER clip processed without glitches (Frank).
**Half-done:** Face swap identity strength not confirmed yet. Wan2.2-Animate test not started. Handshape set not started.
**Next:** Frank: install FaceFusion on the laptop (same steps; `install.py cuda@12` if NVIDIA), link this task to the laptop, record 5 test signs (YOU, HOW, MOTHER, TEA, FRIEND), run face swap. Claude: check results; then Wan full-body test; then handshape set on Dayya.
**Needs from Frank:** AI face image (Leonardo AI), own test recordings, Dayya-v0.2-face.vrm from Computer B.

## 2026-12-04 (PKT), 36th entry: Computer A (cloud session)
**Did:** Frank: "How are you?" hands go into the body; face looks angry. (1) Contact fitting near the face used video depth (unreliable: MOTHER's touching hand measured behind the nose) scaled by Dayya's big head, putting fingertips inside her face on several signs. New `faceDepthFromArms` (retarget.js, default on): depth near the face from the arm angles. (2) Wh-question face = ASL lowered brows at 80%, read as angry; off (`WH_BROWS = false`), decision logged. All 775 signs re-converted (Dayya, MetaPerson).
**Checks:** fingertip in front of eye centre (face surface ~7 cm): DAUGHTER 1.6→11.3, SISTER 2.8→12.5, MOTHER 2.7→8.9, TEA 3.6→6.9 cm. 80 random signs: no measure worse. test.html 68/68. Images: docs/img/how-are-you-2026-12-04.png.
**Half-done:** p205 (face) set still old; re-run on office PC.
**Next:** Frank re-tests "How are you?" and others on the HFAD set; Deaf tester for question faces.
**Needs from Frank:** start-lab.bat restart for p205.

## 2026-12-04 (PKT), 35th entry: Computer A (cloud session)
**Did:** Accuracy check (docs/ACCURACY-CHECK.md): measured each pipeline stage against the dictionary videos. Found two more pipeline bugs: (1) arm fade-in 0.35 s made Dayya ~9 frames late at the start of every sign; (2) a hand seen by the hand tracker but not the body tracker had its arm relaxed. Fixed (`presenceSeconds`, `handMeansArm`), signs end before the hands drop to rest (sequencer), all 775 signs re-converted for Dayya and MetaPerson.
**Checks:** 80 random signs, 90th-percentile error: forearm 74→16°, finger MCP 23→11°, PIP 26→12°, thumb 12→6°, palm 41→15°. test.html 68/68. Visual comparison image in docs/img.
**Half-done:** p205 (face) bundle must be re-converted on the office PC with the new importer.
**Next:** Frank tests sentences on Dayya. Remaining error is mostly data (missed hands, depth, fingers): own front+side recordings.
**Needs from Frank:** start-lab.bat restart so the p205 conversion can run.

## 2026-12-04 (PKT), 34th entry: Computer A (cloud session)
**Did:** Researched proven text-to-sign systems (Signapse, VLibras, Hand Talk, Paula, RAI LIS/Rosetta, ISL HamNoSys, sign.mt): same flow as ours; accuracy comes from purpose-made sign data (own Deaf signer video, animators + Deaf review, mocap), not from tracking dictionary videos. Doc "Proven text-to-sign systems vs Corea11y" (Claude Docs). Also doc "How Corea11y turns text into signs". Sequencer: joins 0.22 → 0.5 s (Deaf ASL viewers preferred ~0.5 s avatar transitions, ASSETS 2021). Found the joins were already ~0.5 s but blended INTO the next sign while it played, smearing its first ~0.6 s. New `reachThenSign`: inside a sentence the hands travel to where the next sign starts (60% raised, slowest frame, at most 40% into the window), then the whole sign plays. `activeWindow` returns `[i0, i1, reach]`.
**Checks:** test.html 68/68 (Dayya). Sentences ~0.4 s longer (Do you like school? 5.63 → 6.00 s). Rise skipped per sign: median 0.48 s (32% of window); 83 of 775 signs hit the 40% cap (tester to watch these). Frame strip looks continuous, no drop to rest.
**Half-done:** none.
**Next:** Frank: try sentences on Dayya; tell me if signs now look complete. Record own signer (front + side camera) for Phase 1.
**Needs from Frank:** Dayya-v0.2-face.vrm from Computer B.

## 2026-12-04 (PKT), 33rd entry: Computer A (cloud session)
**Did:** Frank found MetaPerson less accurate than Dayya even with signs fitted to it. Decision: back to Dayya for Phase 1 (DECISIONS). `avatars/avatars.json`: Dayya (navy top) first again, MetaPerson A last. Per-avatar sign sets stay in the lab (no effect on Dayya).
**Checks:** none (list order only).
**Half-done:** `Dayya-v0.2-face.vrm` is on Computer B only.
**Next:** Frank: copy `avatars/Dayya-v0.2-face.vrm` from Computer B to this PC; Claude then puts it first and checks the face shapes. Frank: name 2–3 signs that look most wrong and how, to start fixing the sign data.
**Needs from Frank:** the VRM file; worst-sign examples.

## 2026-12-04 (PKT), 32nd entry: Computer A (cloud session)
**Did:** Frank: MetaPerson hands did not reach the face. Cause: imported signs are fitted to one avatar's body when converted (contact with face/chest), and all bundles were fitted to Dayya (big anime head). Converted all 775 slt signs for MetaPerson A: `library/signs/slt@MetaPerson-A.bundle.json.gz`. Lab (`main.js`) now picks a set fitted to the loaded avatar first (`<set>@<avatar>`: p205 then slt), then Dayya's; status line warns when an avatar has no fitted set. `import.html`: `useAvatar(file)` and `startHolistic({ avatar })` save `<set>@<avatar>`. `serve.py`: allows `@` in saved names (URL-decoded, no `..`). library/signs/README explains sign sets.
**Checks:** Closest fingertip-to-face distance on MetaPerson, Dayya-fitted vs own-fitted: MOTHER 18.7 → 2.4 cm, DAUGHTER 22.5 → 10.7, TEA 24.1 → 11.2, THIRSTY 16.5 → 8.9 (Dayya with her own set: 8.9, 13.8, 12.4, 15.6). Screenshots: hands at nose, chin, mouth, throat. test.html: 68/68 with Dayya; 65/68 with MetaPerson first (thumb→nose 1.05 cm vs 1 cm limit; joined hands 3.5 cm gap with 25% longer signer arms; straight arm with turned palm puts 22.6° twist in the forearm instead of the shoulder).
**Half-done:** The 3 MetaPerson-specific misses above. p205 (face) set not yet fitted to MetaPerson.
**Next:** Frank: restart start-lab.bat, then in import.html run `__import.startHolistic({ avatar: 'MetaPerson-A.vrm' })` (or ask Claude to run it) to get face + hands fitted to MetaPerson. Claude: fix the joined-hands and forearm-twist misses for MetaPerson's proportions.
**Needs from Frank:** start-lab.bat restart.

## 2026-12-04 (PKT), 31st entry: Computer A (cloud session)
**Did:** Frank made a MetaPerson avatar (own selfie, free export, GLB, ARKit). Converted it: `avatars/MetaPerson-A.vrm` (54 bones, 51 ARKit face shapes as custom expressions plus 13 presets, bone look-at for gaze); source kept as `avatars/MetaPerson-A-source.glb`; listed first in `avatars/avatars.json`. `glb_to_vrm.py`: handles the "mixamorig:" bone prefix (MetaPerson) and adds VRM look-at when the model has eye bones. Licence note added to DECISIONS (free export is non-commercial).
**Checks:** In the lab (headless): avatar loads with 64 expressions and look-at; question face (brows up, eyes wide, jaw) and frown visibly move the face; "Do you like school?" signs YOU LIKE SCHOOL QUESTION-MARK on it with fingers and arms working. T-pose, faces +Z, 1.7 m.
**Half-done:** Lighting is flat on the realistic skin (studio light tuning later). tongueOut shape not in the export (not needed). person205 face conversion still waiting.
**Next:** Frank: open the lab, check MetaPerson A with a few sentences; restart start-lab.bat so the person205 face conversion can run. Claude: review mode.
**Needs from Frank:** start-lab.bat restart.

## 2026-12-04 (PKT), 30th entry: Computer A (cloud session)
**Did:** Phase 1 MVP set up. `library/phase1.json`: 251 daily-life signs in 13 groups (241 with dataset motion, 10 placeholders to record) plus 46 everyday words missing from the dataset (sorry, please, yes, eat, drink, water, why, hungry...). Made by `tools/avatar-lab/scripts/make_phase1.py`. `docs/PHASE1.md`: what "done" means per sign (5 checks + rating, tester decides), fix ladder, MVP go/no-go test, tools to build, order and timing. Tester review sheet (Claude Sheets, private): https://claude.ai/artifact/Warx4oWwpM6ghhne8Pxg1f (Review: one row per sign with Yes/No dropdowns, rating, automatic verdict and counts; To record: 56 words with checkboxes). Decision recorded. Checked two sources Frank sent: Bakhtyar12/Pakistani-Sign-Language (Hugging Face, MIT, 104 MB of 30-frame hand+pose landmark sequences, no face, wrist-relative, no videos) and the sign-language-translator build guide (same data we already use).
**Checks:** sheet verdict formula tested (all Yes + 5 → Passed; one No → Fix), then cleared.
**Half-done:** Review mode in the lab and the correction tool not built yet. person205 face conversion still waiting for start-lab.bat restart.
**Next:** Frank: make a MetaPerson avatar and send the GLB; restart start-lab.bat for the person205 conversion; share the sheet with the tester. Claude: review mode in the lab.
**Needs from Frank:** MetaPerson GLB (with blendshapes); tester's availability; a signer for the 56 recordings.

## 2026-12-03 (PKT), 29th entry: Computer A (cloud session)
**Did:** Facial expressions from the dataset. The "holistic" files (Frank extracted `datasets/person205/`, 788 files, 2.1 GB, not in git) are another person signing the same dictionary, filmed 1080×1920 at 30 fps, with body, hands, 478 face points and the 52 face shapes per frame. Hands are found far more often than in the HFAD files. New: `js/importer.js` reads holistic files (`holisticToRawSign`), imports the face (first frame = signer's neutral face; head turn/nod from the face; face shapes mapped to Dayya's expressions; eye gaze; zero-lag smoothing). `import.html` → `window.__import.startHolistic({folder:'person205', set:'p205'})` converts a whole folder in the browser and saves `library/signs/p205.bundle.json.gz` through `serve.py` (which now accepts saves into `library/signs/` only, from this computer only). Lab: **Dayya's signs from** person205 (body, hands, face; default, falls back to HFAD for signs not converted) or HFAD. `scripts/holistic_to_raw.py`: the same conversion in Python.
**Checks:** 68/68 pass. Tested on 4 signs: expressions and head movement come through (strongest: smile, surprise; Dayya's basic face limits detail).
**Next:** Frank restarts the lab; Claude runs the conversion of all 788 in his browser. Copy `Dayya-v0.2-face.vrm` (52 face shapes) from Computer B into `avatars/` for full face detail.

## 2026-12-03 (PKT), 28th entry: Computer A (cloud session)
**Did:** Frank checked PSL videos: a question ends with the **question sign** (the index finger draws "?" in the air), as well as the question face. Engine: yes/no questions now end with QUESTION-MARK (`grammar.questionSign`, `grammar.questionSignFor: ["yes-no-question"]`; where/what questions: ask the Deaf tester). The dataset has no "?" sign, so QUESTION-MARK is a placeholder drawn by Dayya (new placeholder movement `qmark`); the real-video panel shows a card for it. Entries can now point to our own video (`"video": "signs/QUESTION-MARK.mp4"`) for the real-video panel. Also: "watch"/"look" map to SEE (they were wrongly asked as ambiguous).
**Checks:** 68/68 pass (new: question sign check). Rendered the "?" on Dayya.
**Next:** Frank: record the "?" sign (one clip: hands at rest, sign, rest), Track video, save the motion as `library/signs/QUESTION-MARK.motion.json` and the video as `library/signs/QUESTION-MARK.mp4`; Claude points the dictionary at them. Ask the Deaf tester whether where/what questions also end with "?".

## 2026-12-03 (PKT), 27th entry: Computer A (cloud session)
**Did:** Frank: Dayya signs one word at a time and small hand movements are wrong; wants to know whether the flow or the avatar is at fault. Diagnosis: dataset tracking is decent when hands are seen (fingers follow the video), but the right hand is lost in 38% of frames, and imported motions had sudden jumps (3,842 jumps over 40° between frames in 662 of 775 signs), mostly when a hand dropped in or out. Fixes: `js/importer.js` now cleans recordings offline (fills short hand gaps, zero-lag smoothing of points, removes rotation spikes, smooths rotations): jumps 3,842 → 798 (signs with jumps 662 → 264); all 775 signs re-converted, bundle rebuilt. Sentence joining (`js/sequencer.js`, `activeWindow`): inside a sentence each dictionary sign starts when the hand is mostly raised (drops the raise from rest): "My mother likes tea" 9.7 s → 5.9 s. Comparison test: lab option **Show: real dictionary videos / Dayya / both** plays the original HFAD video of each sign in step with Dayya (videos from `datasets/pk-hfad-1-videos/`, not in git; placeholders show a card).
**Checks:** 67/67 pass on the merged code. Real-video switching tested (MY → MOTHER → placeholder card for WHERE). Compared Dayya with the videos for YOUR, MOTHER, TEA, letter C: TEA now gets both hands.
Follow-up (Frank: "Come" starts cut; transitions need to be smoother): sign starts are trimmed much less (from 30% of the raise, plus 0.12 s lead); the next sign now starts moving during the transition (no stop-and-go), transitions are longer (0.22 s minimum, turns at most 320°/s); the real-video panel crossfades between clips (two stacked players). Then Frank: page unresponsive. Cause: Computer B's chest/head shape scans (`findTorsoFront`, `findHeadShape`) ray-tested the skinned meshes, about 80 s of frozen page at load; `anchors.js` now bakes each skinned mesh once into a plain mesh for ray tests (load 64 s → 3 s in the cloud, same results). `start-lab.bat` now runs `serve.py` (no browser caching, so updates show without Ctrl+F5). 67/67 checks pass.
**Next:** Frank: unzip `datasets/pk-hfad-1.videos-mp4.zip` into `datasets/pk-hfad-1-videos/`, then run the Deaf viewer test (real videos only vs Dayya only, same sentences). The result decides: avatar problem vs flow problem.

## 2026-12-03 (PKT), 26th entry: Computer A (cloud session)
**Did:** Imported 775 real PSL dictionary signs from the sign-language-translator datasets (`pk-hfad-1`, Hamza Foundation Academy for the Deaf, CC BY 4.0; Frank downloaded them to `datasets/`, not in git). `scripts/import_slt.py` reads the MediaPipe landmark CSVs + `pk-dictionary-mapping.json`, writes raw tracking per sign and merges the English (and Urdu) words into `library/dictionary.json` (31 existing entries now use real signs, 743 new; real A–Z two-handed fingerspelling; NOT/NO sign; grammatical variants such as my = mera/meri/mere get a default; different meanings such as aunt = khala/phuppi/mami/chachi are asked). `import.html` + `js/importer.js` turn raw tracking into Dayya motion files (body x/y rebuilt from the picture because the videos are cropped at the waist; hand positions scaled by shoulder width; face-area positions scaled ear to ear; elbow may be out of picture). `scripts/pack_signs.py` packs them into `library/signs/slt.bundle.json.gz` (6 MB), which the lab loads. Retargeter: arm presence needs the wrist, elbow may be half-seen; face-region contact now uses ear distance when ears are seen (Dayya's eye bones are only 2.4 cm apart, which made hands near the face sit too high). Sequencer plays dataset signs 1.3× faster.
**Checks:** 61/61 pass. Compared Dayya with the original videos for 1, YOUR, MOTHER, TEA: handshape and side right; heights close; first frames of a sign lag a little; face touches (nose) land slightly low because the dataset has no face landmarks.
**Half-done:** face landmarks (the person205/255 "holistic" files have them), Urdu input, compound signs (shopkeeper = shop + market), the 13 sentence clips (e.g. "what is your name").
**Next:** Frank: try sentences in the lab; a Deaf tester reviews signs on Dayya against the videos. After the prototype works, confirm the video source with the dataset author (data rule).

## 2026-12-03 (PKT), 25th entry: Computer A (cloud session)
**Did:** Sentence to sign, rules only (no AI), per Frank's flow: `tools/avatar-lab/js/text2sign.js` (50-char limit, spelling fix against the dictionary, word forms, whole phrases, multi-word signs, names fingerspelled, negation refused without a NOT sign, unknown words refused, question face, final code check), `js/sequencer.js` (rest → signs → rest, idle trimming, transitions sized by turn), `js/placeholders.js` (made-up test gestures from a recipe, clearly marked, not PSL). New `library/dictionary.json` (14 placeholder signs, SORRY-NOT-UNDERSTAND phrase, A–Z; NOT deliberately missing) and `library/signs/`. Lab section "Sentence to sign" (top of the controls; avatar stays in view on wide screens) with "We read / Will sign" confirmation, warnings, "Now signing" caption, and a Sorry button. After Frank's test ("Do you go to playground?" looked like a statement): questions now get stronger marking: custom expressions `browsUp`/`browsDown` added to Dayya by `recolour_vroid.py` (Dayya v0.1.4, `avatars/Dayya-colours.vrm` regenerated: copy it to every computer), head tipped forward, last sign held, caption says "(yes/no question)". Dayya's fringe still hides most of the brow movement (fixed by v0.2).
Then, from the PSL.org Family and Marriage list (Frank's link): 125 entries added to `library/dictionary.json` (placeholders, with `ref` links to PSL.org; their videos are © FESF, reference only), `ambiguous` words (aunt, uncle, grandmother… asked, never guessed), stricter spelling fix (≤4 letters never changed), `library/RECORDING-LIST.md` (alphabet → verbs → vocabulary → sentences, per Frank).
**Checks:** 60/60 pass with Dayya (14 new). UI tested end to end in headless Chromium (refused sentence, corrected sentence signed with caption, sorry reply); poses checked in screenshots.
**Next:** Frank: record SORRY-NOT-UNDERSTAND, NOT and a few alphabet letters as single clips, save to `library/signs/`, point the dictionary at them. Deaf tester: confirm PSL word order for questions and negatives.
**Needs from Frank:** who records the signs (Frank or the Deaf signer); whether to ask FESF/PSL.org for permission to track their videos directly.

## 2026-12-02 (PKT), 24th entry: Computer B
**Did:** Recorded Frank's decision: **no AI in the app at runtime**; Claude is a build-time tool only, and a reviewer checks what it drafts (DECISIONS top row). Text step is now three levels: recorded sentence (with reviewed variants) → recorded pattern with a gap → library signs in rule-based order + fingerspelling; ask the user on unclear double meanings. Updated PLAN (V1 flow, scope, go/no-go, pipeline, new "Text step" section, cost), README, CLAUDE.md, `.env.example`, `tests/text-step/README.md`, STATUS. Also researched Hand Talk, VLibras and ASL Typing: same flow as ours; their quality comes from hand-finished, Deaf-approved signs (VLibras' 2025 MediaPipe→VRM test: 38% approved).
**Checks:** Docs only; no code changed.
**Half-done:** The prototype glosser still has its Claude path; only the no-AI path ships.
**Next:** Rules for double meanings and the ask-the-user choice; sentence/pattern matching; first topic recording list.
**Needs from Frank:** First topic for the recording list; a signer and reviewer.

## 2026-12-02 (PKT), 23rd entry: Computer B
**Did:** Read the Sign4PSL paper (Sanaullah et al., CMC 2022, CC BY 4.0: English → HamNoSys → UEA Marc avatar). Its failures are words with two meanings (saw, fly, right, ship, I) because it looks signs up by English spelling. New `tests/text-step/`: `cases.json` (30 sentences: Table 9, Table 10 ambiguity pairs, "Hamid likes Ayesha"), `test-lexicon.json` (placeholder glosses, one entry per meaning with a `sense`), `run_cases.py` (scores any glosser.py), `test_cases.py`.
**Checks:** `python -m unittest discover -s tests/text-step` 13/13. Prototype glosser basic mode 25/30 (fails the 4 second meanings and spells "could"). AI mode not run: no API key on this laptop.
**Half-done:** The prototype's Claude prompt lists only words per sign, not `sense`; add it before the AI run.
**Next:** When the text step moves to `server/`, store library entries by meaning (gloss + sense), add sense to the prompt, run `run_cases.py --ai`; then add reviewer glosses (go/no-go 1).
**Needs from Frank:** An API key in `.env` for the AI run; a PSL reviewer to fill `reviewer_gloss`.

## 2026-11-30 (PKT), 22nd entry: Computer B
**Did:** Frank chose to play HamNoSys codes on our own avatar (Dayya) instead of the UEA CWASA avatar. New `tools/hamnosys/` (claimed): `hamnosys.js` reads SiGML `hns_sign` tags and builds a **virtual signer**: MediaPipe-style pose, 21 hand points and face points, in the raw format motion files already store. The lab's *Re-process with current lab* then plays it on any VRM, so touches, body and head rules all apply with no lab change. `make-motion.mjs` writes one `.motion.json` per sign; `samples/five-signs.sigml` has 5 test codes (A, B, mother, eat, water) written from PSL dictionary clips (codes only, no video). Palm rule: a palm label means what it says with the fingers pointing out, and turns with the fingers (checked on CWASA for fingers up).
**Checks:** `node tools/hamnosys/test.mjs` 36/36. In the lab with Dayya v0.2 calm, each sign paused at its hold and compared with the clip by eye: A, B, mother (both parts), eat match; water plausible but the clip's hand was not in the sampled frames. Fixed two codes on the way: mother part 2 palm (`hampalmd` showed palm down, now `hampalml` = palm on the forehead) and eat (fingers in put her sleeve over her face; now fingers up, palm to signer).
**Half-done:** Right hand only; no two-handed signs, circles/arcs, face or mouth. Handshapes: flat, fist, index, index+middle, bunched.
**Next:** More handshapes and two hands; read codes from a licensed signer recording (Computer B's sign coder lab in the CoreA11y Blog folder does clip → HamNoSys) and have a fluent signer review them.
**Needs from Frank:** Decide whether HamNoSys codes (read from a licensed signer's recording, then reviewed) count as "from licensed, recorded Deaf signers" for the library (see DECISIONS, open decisions).

## 2026-11-29 (PKT), 21st entry: Computer B
**Did:** Frank: hands still overlap in the reviewer video; OK'd the collision fix in the lab. **`anchors.js`:** new `findHeadShape` measures the avatar's head and neck (skin, not hair) once on load: distance from a centre at eye height to the skin in 8 × 18 directions; `headRadiusAt` looks it up. **`retarget.js`:** Pass 3b now handles three collisions in 3 rounds: chest (as before), head (`_clearOfHead`: any part of the hand, as balls for wrist, palm, knuckles, finger middles and tips, that would be inside the head is moved straight out until it touches the skin), and hand against hand (`_separateHands`: moved apart along the line between the palms until they just touch; if one arm is at full reach the other hand moves further). Targets are kept within arm's reach so the arm can follow. A detected touch on the face is not moved, so the finger stays on its spot. New options `headPush` and `handPush` (on by default); `lastCollide` reports how far each rule moved the hands.
**Checks:** Lab 52/52 with Dayya v0.2 calm and 52/52 with the pixiv sample. New: 2 head checks (30 poses with a fingertip or palm 1–4 cm inside the face, all moved out, orientation unchanged) and 2 hand checks (30 poses with the hands passing through each other, all moved apart and still touching). Joined-hands test poses where the hands pass through each other are now skipped. Signer sample, all 6,674 body frames, contact on: hands through each other 330 → 21 frames (over 2 cm deep: 128 → 7); hands inside the chest 914 → 81 (average 6.6 → 4.6 cm deep; the rest are out of the arm's reach); hands inside the head 36 → 32, all during a detected touch on the lips or chin (kept on purpose; at 31.4 s the rest of the hand is 5 cm inside the chin); per-frame wrist jumps over 5 cm 535 → 557.
**Tried and reverted:** letting a touching hand sink at most 1.5 cm into the face lifted the touching finger up to 10 cm off its spot (touch check failed).
**Half-done:** Face-touch hands can still sink into the face when the tracked hand angle is off; a real fix turns the hand at the wrist instead of moving it. Fingers that really interlock are kept apart.
**Next:** Frank: re-process the signer motion in the lab and record a new video for the reviewers. Computer A: review the lab change (pull first).
**Needs from Frank:** reviewer notes with timestamps.

## 2026-11-27 (PKT), 20th entry: Computer B
**Did:** Frank OK'd Computer B editing the lab for this. **Lab (`retarget.js`, `anchors.js`, `test.js`):** when an avatar loads, the lab measures the front and back of its torso (`findTorsoFront`, a grid of depths relative to the chest bone). When retargeting, a hand (wrist, palm middle, knuckles) that would land inside the torso is moved out in front along the chest's forward and the arm is solved to reach it (`_clearOfBody`, Pass 3b; option `bodyPush`, on by default). A detected touch is not pushed; a hand behind the back is left alone. **Tracker:** an arm segment now switches front/back only after MediaPipe has put it clearly on the other side for 0.2 s and while its depth is under 0.2 of its length. The tracker body rules from the 19th entry were removed: they flipped arms in one frame and caused jumps.
**Correction to the 19th entry:** "29% of hands inside Dayya's sweater" was wrong. The ray test mostly hit her own hands and fingers. Measured properly against her torso shape: 7.1% of hand samples inside (6.5 cm deep on average), 1.3% with the push (3.5 cm).
**Checks:** Lab 48/48 with Dayya v0.2 calm and 48/48 with the pixiv sample (new: 2 body checks; random test poses with a hand inside the chest are redrawn; face-mapping checks use VRM preset names when the avatar has 52 face shapes). Tracker 13/13 (new: no flip on a brief flicker). Signer sample: left-wrist jumps over 20 cm in one frame 42 → 0; the push adds no frame-to-frame jumps (281 vs 285 over 5 cm, first half). Demo wave unchanged (0 frames differ). Side view at 31.7 s: without the push the V-hand is inside the sweater, with it both hands are in front.
**Next:** Computer A: review the lab change (pull first). Frank: VRoid v0.2 (tied hair, slimmer sleeves, flatter top) will need less pushing.
**Needs from Frank:** nothing new.

## 2026-11-27 (PKT), 19th entry: Computer B
**Did:** Frank chose the single-camera depth fix. `tools/tracker-py/track.py`: new body rules in the arm-depth rebuild. If the depth guess puts a wrist inside the chest or head, the front side is used, or the hand is brought out to the surface (`Body` class; chest, head and margin sizes in shoulder widths). Reported as "Hand depth corrected" in `report.md`. Re-cleaned the signer sample and demo wave results.
**Finding:** In MediaPipe's 3D space the signer's hands are almost never inside her body (86 corrections in about 13,000 hand frames; 0 on the demo wave, so its 15 cm result is unchanged). But **on Dayya 29% of the hands in front of the body end up inside her sweater, 5.8 cm deep on average**. Her chest is about twice as deep as a person's relative to arm length (sweater front 0.73 shoulder widths in front of the shoulder joints vs about 0.28). The "hands pressed into the chest" look comes from Dayya's shape plus angle-copying retargeting, not from tracking.
**Checks:** `test_track.py` 14/14 (2 new body-rule checks). Inside-the-sweater count measured in the lab by casting rays from each palm (sampled every 40th frame, 347 hands in front of the torso).
**Next:** Lab (Computer A area, needs Frank's OK): when retargeting, push a hand that lands inside the avatar's own body out in front (a small arm adjustment, or a body-shape check per avatar). Avatar: slimmer, flatter top in VRoid v0.2.
**Needs from Frank:** OK for Computer B to change the lab's retargeting for the push-out, or leave it to Computer A.

## 2026-11-27 (PKT), 18th entry: Computer B
**Did:** Frank's side-by-side recording looked far from accurate, so I measured each step on the signer sample (1,300 hand samples). Dayya follows the tracking data closely: wrists within 0.13 shoulder widths of the tracked points (about 5 cm on a person), elbows 0.09, hand-to-hand distance 96%, forward reach 0.48 vs 0.51 of arm length, finger spread correlation 0.99. So the lab's retargeting is not the problem. The gap is single-camera depth (about 15 cm on the known-truth wave), the left hand lost 44% of the time under the shawl, small hands in an 856 px screen recording, and Dayya's look (puffy sleeves, flying hair, small on screen). Added `tools/avatar-face/calm_hair.py`: by default hair physics is removed so hair moves only with the head (`--soft` keeps stiffened physics; on long hair it only cut the swing 45 → 33 cm). Made `avatars/Dayya-v0.2-calm.vrm` (local; now first in `avatars.json`). Tracker motion files now name the video without its extension, so the lab plays video and avatar in sync after loading both.
**Checks:** `tools/avatar-face` 5/5; `tracker-py` 12/12. Lab: calm Dayya loads with 52 face shapes and no hair springs; Portrait size makes her as big as the signer.
**Next:** Biggest accuracy gain: two cameras (front + side) to measure depth instead of guessing; Frank's own clip in full HD, plain dark short sleeves. Then per-sign hand polish and handshape snapping.
**For Computer A (lab):** consider Portrait as the default Size when a video is loaded, or tighter framing (signing space only, not legs); Warmth off by default for signing; motion files may name the video with or without the extension (match both).
**Needs from Frank:** VRoid v0.2 (hair tied back, slimmer sleeves); a clip of himself or a licensed signer.

## 2026-11-27 (PKT), 17th entry: Computer B
**Did:** Frank: "add them" (the 52 face shapes, done here instead of waiting for VRoid). New `tools/avatar-face/add_face_shapes.py` (standard library only) adds the 52 ARKit expressions to a VRM 1.0 VRoid avatar from its own `Fcl_` face shapes; geometry unchanged, never overwrites the input. Made `avatars/Dayya-v0.2-face.vrm` from `Dayya-colours.vrm` (36 driven, 16 empty: eye look, cheekPuff, jaw sideways/forward, mouthClose/Left/Right, tongueOut). Listed first in `avatars/avatars.json` (local only; avatars stay out of git). README with the mapping and limits.
**Checks:** `test_add_face_shapes.py` 3/3. In the lab with Warmth 0: brows down, inner brows up, pucker, jaw open, frown, wide eyes, smile + squint and a one-eye blink each move the right VRoid shapes (blink on the correct side). Signer sample re-processed with the new avatar: at 20 s pout and lowered brows now show (before: small "ou" only); at 120 s open mouth plus lowered brows.
**Half-done:** VRoid brows are thin and partly under the fringe, so brow movement is small on screen. Left/right brows move together (VRoid limit).
**Next:** Frank in VRoid at the office: hair tied back, slimmer sleeves, export VRM 1.0, then run `recolour_vroid.py` and `add_face_shapes.py` on it. Lab (Computer A): consider Warmth off by default for signing and a face gain.
**Needs from Frank:** The VRoid v0.2 export when done.

## 2026-11-27 (PKT), 16th entry: Computer B
**Did:** First real human test of `tools/tracker-py`, on `Recordings/Signer sample.mp4`. This is a screen recording of a published PSL story video by a professional signer (3:44, 30 fps, 856×1012). It is **not licensed: local testing only, not for the library or publishing**. Fixes: the arm-depth fix could flip an arm from front to back in one frame; it now changes sides only while the arm is near the picture plane. Sample frames in `sheet.png` are now correct for `--start/--end`. New `--reclean` re-runs the cleanup on a saved `*.raw.motion.json` without tracking again.
**Checks:** `test_track.py` 12/12. Full video, Holistic: 6,728 frames in 7 min (16 fps). Body 99%, face 99%, right hand 91% (97% after filling), left hand 56% (often resting low under the sleeve and shawl, out of view). Forearm flips: raw 11, cleaned 0. Finger jitter 16.7 → 9.7 mm per frame. The lab re-processes the whole video in 25 s. Visual check against the video at 5.7, 8.6, 11.4, 14.3, 60, 120 and 180 s: hand positions and most handshapes match (pointing, flat palm, V, "sleep"). Weak points: spread fingers come out closed; some hands sit a little low; the **face is muted**.
**Face finding:** MediaPipe does detect brows down (up to 0.47), inner brows up (0.65) and pucker (0.75), but often weakly. Dayya has only 15 basic expressions (no separate brows or pout), so a strong pout shows as a small "ou" plus faint angry brows. Warmth set to 0 in the lab for this check; the "sweet" layer masks negative expressions. Neutral calibration was not the cause.
**Next:** Dayya v0.2 with the 52 face shapes (top priority for the face). Lab (Computer A area): consider a higher face gain, Warmth off by default for signing, and finger spread. Frank: a short clip of himself or a licensed signer.
**Needs from Frank:** Permission from the video's creator if this clip is to be used beyond local testing.

## 2026-11-27 (PKT), 15th entry: Computer B
**Did:** Frank: Dayya's response was far from accurate; use MediaPipe in Python. Built `tools/tracker-py/` (MediaPipe 1.2.3, Python 3.15, everything inside the folder on D:, `setup.bat` and `track.bat`). It tracks a recorded video offline on every frame with two setups (separate heavy pose + hands + face, and Holistic Landmarker). Cleanup: gap filling up to 0.3 s, zero-lag two-way smoothing, far-away false hands thrown out, Holistic hand points re-centred, and **arm depth rebuilt from arm length and the picture** (MediaPipe's depth only gives the sign). Writes `.motion.json` files with raw data and empty bones, so the lab's "Re-process" drives the avatar (Smoothing Off). Writes `report.md` and `sheet.png`. The lab is unchanged. Also placed Frank's avatars and the webcam recording from the WeTransfer zip on this computer.
**Checks:** `test_track.py` 12/12 pass. Test video: the lab's demo wave on Dayya, filmed from the lab, with known truth. Waving wrist error after re-processing: separate raw 32 cm, **Holistic + cleanup 15 cm**. Side/up errors 2–3 cm; the rest is depth. The resting hand is within 3 cm. Holistic missed the hand hanging at the bottom edge; separate found it. The lab's avatar-lab checks are 46/46 on this computer.
**Half-done:** Not yet tried on a real human video. Dayya's cartoon proportions are not a human body, so the numbers are indicative only. The depth fix needs the arm side-on at some point (start videos with arms relaxed at the sides for 1 s).
**Next:** Frank records 20–30 s of signing (start relaxed) and runs `track.bat` on it. Compare separate and Holistic in `report.md` and in the lab. Then decide the default and whether the lab should read the cleaned files directly.
**Needs from Frank:** A real signing video, and which errors looked worst yesterday (hands, fingers, arms or face).

## 2026-11-26 (PKT), 14th entry: Computer A (cloud session)
**Did:** Reviewed Frank's first webcam recording (`recordings/webcam-2026-11-26-16-41-24.motion.json`, 94 s, letters and words; contact sheet checked). Works: hand to mouth, palms together, pointing, thumb shapes, smiles and blinks. Problems: live ran at ~7.5 fps; left hand missing 2/3 of the time and frozen in its last pose; arms flung out near the frame edge; 13 forearm flips > 60°. Fixes in `retarget.js`: per-side presence (arm needs elbow+wrist visibility > 0.5, hand needs detection; untracked arms/hands relax to a natural pose over ~0.35 s); forearm twist hysteresis at the ±100° limit. Live mode: 960×540 camera, face model every other frame, fps and GPU/CPU shown in status. Recordings now store raw tracking data (`encodeRaw`/`decodeRaw`); new "Re-process with current lab" button. Demo motion includes raw data. `.gitignore`: `recordings/`, `Claude outputs/`.
**Checks:** 46/46 pass (new: missing-hand relax, other arm unaffected, raw round trip); re-process tested end to end on the demo.
**Next:** Frank: record a video (not live) of the letters, use Track video, save the motion into `recordings/` with the video, and list what was signed in order.

## 2026-11-26 (PKT), 13th entry: Computer A (cloud session)
**Did:** Frank: expression should be sweet and polite, adoring kids. Restyle script adds a custom VRM expression "sweet" (VRoid `Fcl_ALL_Fun` 1.0 + `Fcl_MTH_Up` 0.4); Dayya v0.1.3. Lab: Stage layers the sweet face under tracked/recorded expressions (`warmthLayer`, Warmth slider, default 0.75), fading for brow activity and softening for mouth shapes; natural auto-blink when no blink input. Expressions now applied every render frame.
**Checks:** 43/43 pass (new: 4 resting-face checks) with Dayya and the sample; renders checked at warmth 0, 0.75, 1 and with raised brows.
**Next:** Frank: VRoid v0.2 (hair, sleeves); webcam retest of touches.

## 2026-11-26 (PKT), 12th entry: Computer A (cloud session)
**Did:** Frank liked the navy top; asked for a more 3D modern-cartoon look and better trousers. `recolour_vroid.py` now also recolours trousers (charcoal `#46484F`) and softens MToon shading (toony factor, shade colours, rim light) per material group; Dayya regenerated as v0.1.2 (`avatars/Dayya-colours.vrm`). Lab: new Lighting option, Studio (key/fill/rim/hemisphere lights, neutral tone mapping, default) or Flat.
**Checks:** 39/39 pass with v0.1.2; page tested; before/after picture checked.
**Next:** Frank: hair and sleeves in VRoid (v0.2), then run the script on the new export.

## 2026-11-26 (PKT), 11th entry: Computer A (cloud session)
**Did:** Frank asked whether Claude can update the avatar. Recoloured a copy of Dayya by editing the VRM textures directly (`tools/avatar-lab/scripts/recolour_vroid.py`): navy top without tags, darker/thicker brows, deeper lips. Saved as `avatars/Dayya-colours.vrm`, listed first in `avatars/avatars.json` (lab loads it by default); original kept. Shape changes (hair off the ears/shoulders, slimmer sleeves) still need VRoid.
**Checks:** 39/39 pass with the recoloured avatar; before/after pictures checked.
**Next:** Frank: in VRoid, tie the hair back and slim the sleeves; use the same colour codes (see `AVATAR-SPEC.md`).

## 2026-11-26 (PKT), 10th entry: Computer A (cloud session)
**Did:** Reviewed Frank's first avatar `Dayya.vrm` (VRoid, VRM 1.0, licence: only author, no redistribution). Review in `AVATAR-SPEC.md` (ears covered, pale brows and lips, white top with tags, full sleeves). Lab now loads our avatars from `<repo>/avatars/` via `avatars/avatars.json` (one button each, first loads automatically); `test.html` checks our avatar by default. `start-lab.bat` now serves from the repo root; lab URL is `http://localhost:8080/tools/avatar-lab/`. `.gitignore`: `avatars/`, `*.vrm`, `*.vroid` (characters stay private).
**Checks:** 39/39 pass with Dayya and with the pixiv sample. Demo wave plays and records on green screen with Dayya.
**Next:** Frank: Dayya v0.2 per the review (tie hair back, darker brows and lips, solid dark plain top, slimmer sleeves). Copy avatars to Computer B by hand.
**Needs from Frank:** Delete the copy of `Dayya.vrm` in the repo root (now in `avatars/`).

## 2026-11-26 (PKT), 9th entry: Computer A (cloud session)
**Did:** Frank reviewed the sample avatar: hair touches the eyebrows (expressions lost), hair hides the ears, dress should suit eastern and western culture, legs not needed. Added `docs/AVATAR-SPEC.md` (framing, face, hair per character, modest neutral dress based on interpreter practice, checklist) and a decision in `DECISIONS.md`. Avatar lab now runs a design check on load (52 face shapes, eyebrow coverage by hair, ears covered) and reports it in the status box; the sample avatar shows eyebrows 33% covered and both ears covered, matching Frank's observation.
**Checks:** `test.html` 39/39 pass; page tested.
**Next:** Frank makes the first VRoid avatar per the spec and loads it in the lab.
**Needs from Frank:** The avatar (.vrm).

## 2026-11-26 (PKT), 8th entry: Computer A (cloud session)
**Did:** Frank's retest: touching ears, lips, and the left shoulder with the right hand still wrong. Cause: single-camera depth error plus only eye/shoulder anchors and knuckle contact point. New `tools/avatar-lab/js/anchors.js`: 13 touch spots found on each avatar by ray casting (mouth from the "aa" morph, chin by scanning the face, eyes/cheeks placed by face width). `retarget.js` `_touch`: touches detected in image space (fingertips/palm vs face-mesh and shoulder spots), per-point depth gate using the avatar's face/body shape scaled to the signer, touching point placed on the avatar spot, arm solved to reach it. Overlay shows detected touches. Pipeline order: hand → targets → join hands → touch → IK.
**Checks:** `test.html` 39/39 pass. Touches on 11 spots (incl. across-body shoulder): worst miss 0.41 cm with signer arms 25% longer (6.7 cm without). Hand ≥15 cm in front of face never snapped.
**Half-done:** Touch thresholds untested on real webcam data.
**Next:** Frank retests; tune thresholds; collision check.
**Needs from Frank:** Retest; note which touches the overlay label shows and whether the avatar matches.

## 2026-11-26 (PKT), 7th entry: Computer A (cloud session)
**Did:** Frank's first webcam test: avatar copied him, smile and left/right movement right, about "20% there"; joined hands didn't meet, elbow looked wrong when showing the palm. Fixed in `retarget.js`: joined hands (both hands placed around their shared midpoint with the signer's offset, scaled to hand size); elbow rules (hinge-only bend, straight-arm palm turn taken by the shoulder, forearm twist limited to ±100°). Arm code split into target → join → solve → set.
**Checks:** `test.html` 37/37 pass (new: joined hands 0.00 cm gap error with signer arms 25% longer, 3.9 cm without; straight-arm palm turn → 0.2° forearm twist; forearm twist max 81° over 200 poses).
**Half-done:** Needs Frank's webcam retest.
**Next:** Retest; then collision check.
**Needs from Frank:** Retest notes or screenshots.

## 2026-11-26 (PKT), 6th entry: Computer A (cloud session)
**Did:** Avatar lab: added eye gaze (MediaPipe eye blendshapes → VRM look-at, stored in motion files as `g`), neutral calibration (signer's head tilt and resting face measured on the first frame or on demand and removed), and hand contact (index knuckle placed relative to the eyes near the face and to the shoulder elsewhere, scaled to the avatar; two-bone IK keeps the signer's elbow direction). New UI options. README updated.
**Checks:** `test.html` 34/34 pass. Hand contact: 0.00 cm miss with the signer's arms 25% longer (4.9 cm without contact mode). Neutral head: 12° tilt removed to 0.000°. Gaze direction correct. Page tested: demo playback, video recording.
**Half-done:** Still not run on real video. No collision check; hand-to-hand contact approximate.
**Next:** Frank: first real test (webcam, then a 30-second clip starting with 1–2 s neutral pose).
**Needs from Frank:** Python or Node.js; a test clip.

## 2026-11-26 (PKT), 5th entry: Computer A (cloud session)
**Did:** Built `tools/avatar-lab/`: a browser page that loads a VRM avatar (free pixiv sample or own VRoid file), tracks a signer video or webcam with MediaPipe (pose, both hands with all finger joints, face with 52 blendshapes), drives the avatar (torso, head, arms, wrist twist from the palm, every finger joint, expressions), saves/loads avatar-independent motion files (`.motion.json`), and records the avatar to `.webm` (white/green/other background; landscape, square, portrait). One-Euro smoothing. `start-lab.bat` starts a local server on Windows. `test.html` runs automatic checks. `samples/demo-wave.motion.json` is a synthetic wave for testing playback. Claimed the area in `STATUS.md`. Added `*.bat` CRLF rule to `.gitattributes`.
**Checks:** `test.html`: 21/21 pass in headless Chromium (200 random poses rebuilt with 0.000° worst error for arms, hands, palms, fingers, head, shoulder line; smooth-motion test largest frame-to-frame change 9.3°, no flips; hand matching; face mapping; motion files). Main page tested: sample avatar, demo motion playback, green-screen portrait video recording, motion save.
**Half-done:** Not run on real video: the cloud session could not reach MediaPipe's model files. Eye gaze not mapped. No head calibration.
**Next:** Frank: run `start-lab.bat`, load the sample avatar, try the webcam, then track a 30-second signing clip. Computer B: push the prototype; compare its video-to-avatar tool with the lab and merge.
**Needs from Frank:** Python or Node.js installed on this computer. A first test clip. A VRoid avatar when ready.

## 2026-11-26 (PKT), 4th entry: Computer A (cloud session)
**Did:** Added `docs/KIDS-CHANNEL.md` (proposed kids sign language YouTube channel: copyright rules, open-licensed sources, workflow, signer, avatar path, YouTube, partners, first steps). Re-applied the Competitors rewrite to `PLAN.md` (the previous write did not land) and updated it: ConnectHear's SILA almost certainly does PSL sign-to-text; added open-source PSL projects. Added two settled decisions (content sources, original characters only) and two open decisions to `DECISIONS.md`. Added kids-channel next steps to `STATUS.md`.
**Checks:** none (docs only).
**Half-done:** Moon Kids Story video: song originality check and file request pending.
**Next:** Frank: find signer candidates, contact the two channels. Computer B: push the prototype, then the 30-second tracking test.
**Needs from Frank:** Decide whether the kids channel is the main direction. Channel name.

## 2026-11-26 (PKT), 3rd entry: Computer A (cloud session)
**Did:** Wrote the bundle files into the local clone. Rewrote Competitors in `PLAN.md` after a web check (Pakistan: DeafTawk, ConnectHear; sign-to-text: Google SL2T, Sign-Speak and others) and corrected the "no released PSL text-to-avatar app" line. Added `docs/SIGN-TO-TEXT.md` (sign-to-text options, real-usage scenarios, impact, risks, how to measure, recommended order, public PSL data). Linked it from `PLAN.md` Phase 3. Added a next step to `STATUS.md`.
**Checks:** none (docs only).
**Half-done:** SIGN-TO-TEXT.md was rebuilt from the docs because the earlier discussion is no longer available; Frank to correct anything that differs.
**Next:** Frank commits and pushes. Computer B pushes the prototype.
**Needs from Frank:** Review SIGN-TO-TEXT.md. Which 3a vocabulary first (clinic, school, family).

## 2026-11-26 (PKT), 2nd entry: Computer A (cloud session)
**Did:** Added `docs/REVIEW-NOTES.md` (two outside critiques, our responses, build-confidence estimates). Updated `PLAN.md` with Audiences, Roadmap phases and Phase 3 sign-to-text. Updated `STATUS.md` next steps (two go/no-go tests, video-tool fixes, quick phrases, reply pad, wider licence ask). Added open decisions to `DECISIONS.md`.
**Checks:** none (docs only).
**Half-done:** Prototype code still not in the repo (see previous entry).
**Next:** Computer B pushes the prototype. Then go/no-go 1 (Claude sign order vs tester), which needs only an API key and the tester.
**Needs from Frank:** Licence request wording should include recognition training. Decide input language and first audience with partners.

## 2026-11-26 13:45 (PKT) — Computer A (cloud session)
**Did:** Set up the repo: `CLAUDE.md` (sync rules for both Claudes), `docs/` (PLAN, STATUS, DECISIONS, HANDOFF), `.gitignore`, `.env.example`, empty `app/`, `server/`, `tools/`, `library/`, `tests/` folders.
**Checks:** none (no code yet).
**Half-done:** The prototype code is not in the repo. Only its `index.html` could be read from the shared artifact; `app.js`, `app.css`, the video-to-avatar page, the server and the 40 checks are on Computer B.
**Next:** On Computer B, copy the `sign-avatar-poc` folder contents into this repo (`app/`, `server/`, `tools/`, `tests/` as fits), make sure no API key or video is included, run the 40 checks, push, and write a handoff entry.
**Needs from Frank:** Push the prototype from Computer B. Launch language decision. Claude API key (kept in `.env` on each computer, never committed).
