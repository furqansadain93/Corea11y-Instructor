# Status

Last updated: 2026-12-04 by Computer A

## In progress (claims)

Format: `- [Computer] [date] area — what`

- Computer B 2026-11-27 tools/tracker-py — Python video tracker (MediaPipe 1.2.3, offline, every frame, gap filling, two-way smoothing, separate vs Holistic comparison); writes motion files the lab re-processes. Does not edit tools/avatar-lab.
- Computer A 2026-11-26 tools/avatar-lab — new avatar lab (VRoid avatar, MediaPipe body/hands/face, motion files, video export). Computer B keeps the prototype's video-to-avatar tool; merge later.
- Computer A 2026-12-03 library/ + tools/avatar-lab (sentence to sign) — rules-only text-to-sign, dictionary, placeholder signs.

- Computer B 2026-12-03 tools/hamnosys, library/ — HamNoSys playground (write SiGML or HamNoSys symbols, play on Dayya) and a sign dictionary file with an import script. Does not edit tools/avatar-lab.

## Next up

Strategy 2026-12-04 (see DECISIONS): MVP = own signer real video + AI face swap; avatar = description-built signs.

- [x] FaceFusion installed on office PC (CPU mode)
- [ ] FaceFusion on laptop; 5 own test signs face-swapped and checked
- [ ] Wan2.2-Animate full-body replacement test on the same 5 clips
- [ ] Real-video player: align clips by shoulders, trim to sign, short blends, "?" sign recorded
- [ ] Avatar: PSL handshape set on Dayya (30-40 shapes) + sign editor
- [ ] Tester rates 20 test signs: real video vs avatar

Phase 1 MVP (see `docs/PHASE1.md`, `library/phase1.json`, review sheet https://claude.ai/artifact/Warx4oWwpM6ghhne8Pxg1f):

- [x] MetaPerson avatar tried (`avatars/MetaPerson-A.vrm`); back to Dayya for Phase 1 (2026-12-04)
- [ ] Copy `Dayya-v0.2-face.vrm` from Computer B; make it the default avatar
- [x] Joins: hands travel to the next sign's start, then the whole sign plays (0.5 s minimum)
- [x] Accuracy check (docs/ACCURACY-CHECK.md): fade-in and arm-off bugs fixed, all signs re-converted (errors roughly halved to quartered)
- [ ] Re-convert p205 (face) with the new importer on the office PC
- [ ] Record our own signer for Phase 1 with front + side camera (proven systems use purpose-made sign data)
- [x] Signs fitted to MetaPerson A (`slt@MetaPerson-A`): hands reach the face
- [ ] person205 face conversion fitted to MetaPerson (`p205@MetaPerson-A`): `__import.startHolistic({ avatar: 'MetaPerson-A.vrm' })`
- [ ] MetaPerson: joined hands (3.5 cm gap) and straight-arm forearm twist (22.6°) checks fail; tune for its proportions
- [ ] Review mode in the lab (video + avatar side by side, 5 checks, rating, saves `library/phase1-review.json`)
- [ ] Correction tool (per-sign handshape / location / palm / face / trim overrides)
- [ ] Tester reviews the 241 dataset signs
- [ ] Record the 56 missing / placeholder signs with our own signer
- [ ] MVP test: 30 sentences, 3–5 Deaf viewers

Kids channel (see `docs/KIDS-CHANNEL.md`):

- [ ] Find 2–3 Deaf signer candidates and run a screen test (one-minute story, judged by a Deaf teacher or children)
- [ ] Pick 3 CC BY picture books (StoryWeaver, Book Dash) and 2 public-domain rhymes (one Urdu, one English); confirm licences
- [ ] Moon Kids Story video: compare its song with CoComelon's boo-boo song; ask the creator for the file
- [ ] Contact the disability kids' channel about a partnership; check its licence
- [ ] Draft signer agreement and creator permission template
- [ ] Avatar lab: first real test. Record a 30-second signing clip (see `tools/avatar-lab/README.md` recording tips), track it, judge hands and face. Then with a real Deaf signer.
- [x] First VRoid avatar: Dayya v0.1 (works in the lab, 39/39 checks)
- [x] Dayya v0.1.4: question brow expressions added by script
- [x] Dayya colours fixed by script (navy top, darker brows and lips): `avatars/Dayya-colours.vrm`
- [x] Sentence to sign in the lab (rules only, placeholder signs, question marking)
- [ ] Record the first real signs into `library/signs/`, in the order of `library/RECORDING-LIST.md` (alphabet, verbs, family vocabulary)
- [x] 775 real PSL signs from sign-language-translator on Dayya (`library/signs/slt.bundle.json.gz`), English words merged into the dictionary
- [ ] **Deaf viewer test** (decides avatar vs flow): same 10 sentences shown as real dictionary videos only, then Dayya only; note what they understood
- [ ] Deaf tester reviews the imported signs on Dayya against the original videos
- [ ] Face expressions for imported signs (from the person205/255 holistic landmark files)
- [ ] Urdu / Roman Urdu input (word lists already imported)
- [ ] Compound signs (shopkeeper = shop + market) and the 13 sentence clips
- [ ] After the prototype works: confirm the dataset's video source with its author
- [ ] Ask FESF (PSL.org) for written permission to track their dictionary videos for the avatar (would speed up the library a lot)
- [ ] Deaf tester: confirm PSL order for questions and negatives (`grammar` in `library/dictionary.json`)
- [x] Dayya 52 face shapes by script (`tools/avatar-face`): `avatars/Dayya-v0.2-face.vrm` (2026-11-27)
- [x] Dayya calm hair by script (`tools/avatar-face/calm_hair.py`): `avatars/Dayya-v0.2-calm.vrm` (2026-11-27)
- [x] Lab: hands kept out of the avatar's own chest (Computer B, 2026-11-27; 7.1% → 1.3% of hand samples on the signer sample)
- [x] Tracker: no front/back arm flips on brief flickers (left-wrist jumps over 20 cm: 42 → 0)
- [x] Lab: hands kept out of the avatar's head and out of each other (Computer B, 2026-11-29; signer sample: hands through each other 330 → 21 frames, inside the chest 914 → 81)
- [ ] Lab: a hand touching the face can still sink into it when the tracked hand angle is off (32 of 6,674 frames on the signer sample); turn the hand at the wrist instead of moving it
- [ ] Two-camera depth test (front + side) for the Python tracker; the main remaining error is depth
- [ ] Dayya v0.2 in VRoid: hair tied back (ears and shoulders free), slimmer sleeves and a flatter, closer-fitting top (her chest is twice a person's depth), same colour codes; then run `recolour_vroid.py` and `tools/avatar-face/add_face_shapes.py` and `calm_hair.py` on the export
- [ ] Python tracker (`tools/tracker-py`): run on a real 20–30 s signing video (start with arms relaxed at the sides); compare separate vs Holistic in report.md and in the lab
- [ ] Avatar lab: retest on webcam (ears, lips, opposite shoulder, joined hands); tune touch thresholds

- [x] HamNoSys codes play on Dayya through the lab (`tools/hamnosys`, Computer B, 2026-11-30; 36/36 checks; 5 test signs checked by eye)
- [ ] HamNoSys: two hands, circles/arcs, more handshapes, face and mouth

Avatar app:

- [ ] Move the `sign-avatar-poc` prototype from Computer B into this repo and confirm 40/40 checks still pass
- [ ] Rename the prototype UI from "Sign Avatar" to "Corea11y Instructor"
- [ ] Create a Claude API key and test the AI step for real (key in `.env`)
- [ ] **Go/no-go 1:** tester writes 15–20 example glosses + reference glosses for 50–100 everyday sentences; score Claude (Haiku vs Opus) against them. Needs no recorded signs, do first.
- [x] Text-step test set from the Sign4PSL paper (`tests/text-step`, Computer B, 2026-12-02): 30 sentences incl. double-meaning words; prototype basic mode 25/30
- [ ] Text step without AI (decision 2026-12-02): rules for double-meaning words plus an "ask the user" choice; target the 4 failing cases in `tests/text-step`
- [ ] Text step: sentence match (recorded sentences + reviewed variants) and pattern sentences with gap word lists
- [ ] Recording list for the first topic: ~100 short sentences from ~150 words, each word also on its own, reviewer gloss per sentence
- [ ] Video tool (Computer B area): anatomical joint limits, One-Euro filter tuned per joint, sign-to-sign blending with rest pose only at sentence edges
- [ ] Try handshape snapping on the first 20 videos
- [ ] **Go/no-go 2:** Deaf users compare avatar vs raw video on the first 20 signs; pass mark set in advance
- [ ] Add quick phrases (recorded as whole sentences), reply pad (icons + Urdu), optional confirm to the app
- [ ] Test the reply pad in role-plays (pharmacy, bank counter, classroom) with Deaf testers; see `docs/SIGN-TO-TEXT.md`
- [ ] Test playback on a real low-end Android phone
- [ ] Choose the launch language: PSL, International Sign, or both
- [ ] Ask Deaf Reach, PSL.org, Spreadthesign and university teams (Sign4PSL, UMT) **in parallel** for 20 sign videos. Written permission must cover avatar use **and** training sign recognition (Phase 3). Ask if they have the same signs from several signers. Record recording tips: good light, plain dark clothes, plain background, side camera if possible.
- [ ] Ask partner Deaf organisations which audience to target first
- [ ] Contact DeafTawk and ConnectHear (partner or competitor?); find out whether ConnectHear's SILA does sign-to-text
- [ ] Confirm the fluent tester and agree how they review
- [ ] Process the 20 videos and show the demo to the tester and a few Deaf users

## Done

- [x] Plan and roadmap written (see `docs/PLAN.md`)
- [x] Proof of concept built on Computer B, 40/40 automatic checks passed (2026-11-26)
- [x] Repo and sync process set up (2026-11-26)

## Not yet verified

- Python tracker: tested on Dayya (waving wrist error 32 cm → 15 cm) and visually on a real signer video (unlicensed, local only). Hands and arms match well; the face was muted with 15 basic expressions; with Dayya v0.2 face (52 shapes) pout and brows now show. Not yet measured on a licensed or own clip.

- Avatar lab on a real signer video and on webcam (synthetic checks 39/39 pass; first webcam test by Frank: avatar follows, smile and left/right movement correct, joined hands and elbow were wrong, now fixed and awaiting retest)

- Sentence to sign with real recorded signs (only placeholders so far)
- Real Claude API (only tested against a fake server)
- Video-to-avatar page on a real signer's video
