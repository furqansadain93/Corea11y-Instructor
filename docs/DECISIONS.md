# Decisions

Settled choices. Do not re-open without Frank. Newest at the top.

| Date | Decision | Why / notes |
|---|---|---|
| 2026-12-04 | **Back to Dayya for Phase 1** (replaces the MetaPerson row below). Use `Dayya-v0.2-face.vrm` (52 face shapes, Computer B) once copied here; until then Dayya (navy top). MetaPerson A stays in avatars/ for later comparison. Accuracy work goes into the sign data (tester review, per-sign fixes, own recordings), not the avatar. | Frank: MetaPerson looked less accurate than Dayya. Accuracy is limited by the video-tracked signs, which every avatar plays; a realistic human makes the errors more visible, and the lab is tuned for Dayya (68/68 checks) |
| 2026-12-04 | **MetaPerson A** (Frank's own face, MetaPerson free export: GLB, Mixamo bones, 51 ARKit face shapes) is the Phase 1 test avatar. The free export is **non-commercial**: fine for the prototype and tests; before launch buy MetaPerson's commercial licence or use an avatar we own outright. Avatar files stay out of git. | Frank's face, his consent; licence noted so it is not forgotten at launch |
| 2026-12-04 | **Phase 1 MVP = about 300 daily-life signs, done properly** (`library/phase1.json`, plan in `docs/PHASE1.md`). Avatar: MetaPerson (realistic, face shapes), Rocketbox as backup. A sign counts as done only when the Deaf/PSL tester passes it on the avatar (handshape, location, movement, palm, face all right, rating 4–5). MVP passes when 27/30 test sentences are ordered right and Deaf viewers understand at least 80% from the avatar alone. | Frank. Prove the core idea on a small, correct vocabulary before scaling; scaling is then adding data with the same process |
| 2026-12-03 | PSL yes/no questions: question face **and** the question sign ("?" drawn in the air) at the end | Frank, from PSL videos. Where/what questions: to confirm with the Deaf tester |
| 2026-12-03 | **Data rule for signs.** Prototype (private testing, nothing published): any public PSL data may be used. Live app: only signs that are open-licensed (e.g. CC BY, credited in the app), used with written permission, or recorded by our own signer (who may learn a sign from any dictionary). Every sign's source is logged in `library/SOURCES.md` and the dictionary; sources are never hidden. Before launch, anything else is replaced or permitted. Show the working prototype to FESF/PSL.org, Deaf Reach and dataset authors to ask for permission or partnership. | Frank: permissions come after a working prototype. Signs belong to the Deaf community, but recordings belong to whoever made them; the Deaf community's trust is the app's biggest asset |
| 2026-12-03 | Reference dictionaries (PSL.org/FESF, all rights reserved): word lists and links only; our own signer records each sign after looking at it. Their videos are not tracked or copied without written permission. Words with more than one PSL sign are never guessed. | Copyright; accuracy (khala ≠ phuppi) |
| 2026-12-03 | Text to sign is rules only (dictionary + code checks, no AI): 50 characters per sentence; user confirms "Will sign"; unknown words or a missing NOT are refused ("Sorry, I don't understand"), never replaced by a similar sentence; placeholder signs are never published | Frank's flow; a wrong or dropped "not" is worse than no answer. Replaces the AI step for now |
| 2026-12-02 | **No AI in the app at runtime.** Text becomes signs only through lookups and fixed rules, in this order: (1) a recorded whole sentence, matched through a reviewed list of ways to say it; (2) a recorded pattern sentence with a gap ("I want to go to [place]"), filled from that pattern's word list; (3) library signs put in PSL order by written rules, fingerspelling anything missing. Words with two meanings use simple rules, and the app asks the user when unsure. Claude is used **only while building**: drafting sentence variants, pattern word lists, ordering rules, meaning notes and tests. A fluent reviewer checks everything before it ships. | Frank. Keeps the CoreA11y AI-free promise; predictable, works offline, no API cost per sentence. Replaces the runtime Claude step in the 2026-11-26 stack row. |
| 2026-11-30 | HamNoSys codes count as library signs when the code is read from a licensed Deaf signer's recording and checked by a fluent reviewer on the avatar | Frank. Codes are small, editable and play on our own avatars (`tools/hamnosys`). Codes written only from unlicensed reference clips (e.g. the PSL dictionary test codes) stay test-only. |
| 2026-11-26 | Avatar design per `AVATAR-SPEC.md`: upper body framing (head to waist), eyebrows and ears free of hair, plain modest long-sleeve outfit in one solid contrasting colour, no accessories | Frank's review of the sample avatar; facial grammar and touch spots must stay visible |
| 2026-11-26 | Content we sign or publish: only public domain, CC BY (not NC/ND), written permission, or our own. No re-uploads of others' videos, no downloading from YouTube (ask the creator for files). | Copyright and YouTube terms. Details in `KIDS-CHANNEL.md`. |
| 2026-11-26 | Avatars must be original characters; no copies or lookalikes of known characters (e.g. Ghulam Rasool) without a licence | Copyright |
| 2026-11-26 | App name: **Corea11y Instructor** | Chosen by Frank. Note: the plan said to launch under a separate brand because CoreA11y products are promoted as AI-free and this app uses AI. Make sure the AI-free messaging is handled (e.g. clearly say this product uses AI). Resolved 2026-12-02: the app has no AI at runtime (see top row). |
| 2026-11-26 | Repo: github.com/furqansadain93/Corea11y-Instructor | Single source of truth for code and docs |
| 2026-11-26 | Version 1 = text in, avatar signing out only | No lessons, camera, speech, payments, store apps |
| 2026-11-26 | Stack: three.js (playback), MediaPipe (tracking), Blender (cleanup), VRoid (Phase 2 avatars), Claude API (Opus for testing, Haiku to save cost) | All free except API usage. Since 2026-12-02 Claude is a build-time tool only, not part of the app. |
| 2026-11-26 | AI may only use signs in the library; anything else is fingerspelled | Safety and accuracy. Since 2026-12-02 this applies to the rule-based text step. |
| 2026-11-26 | Input limit: 20 words / 120 characters per sentence; paragraphs split and queued | From plan |
| 2026-11-26 | Avatars: man, woman, woman wearing a hijab; 3 skin tones | From plan |
| 2026-11-26 | Never claim to replace interpreters | Positioning: helper for everyday phrases and learning |

## Open decisions

- Kids sign language channel (`KIDS-CHANNEL.md`): main direction, side project, or part of the avatar app? Proposed by Frank 2026-11-26
- Partner with DeafTawk / ConnectHear, or compete?
- Launch language: PSL, International Sign, or both
- Library partner: Deaf Reach, PSL.org, Spreadthesign, or a university team (Sign4PSL, PSL SignBank at UMT)
- Fluent (ideally Deaf) tester and review process
- Input language: English only, or also Urdu / Roman Urdu in V1
- First target audience (frontline staff, teachers, families, Deaf children's literacy)
- Quick phrases recorded as whole sentences as a core V1 feature (recommended)
- Confirm step only when meaning changed or fingerspelling is needed (recommended)
- Avatar vs real video for the fixed library: decide after go/no-go 2
- Add Phase 3 sign-to-text (single-sign recognition first) to the roadmap (proposed 2026-11-26, see PLAN.md)
