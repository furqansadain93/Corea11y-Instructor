# Phase 1 MVP: about 300 daily-life signs, done properly

Decided 2026-12-04 (Frank). Topic: daily life mix. Avatar: MetaPerson (realistic, face shapes) if its export works; Rocketbox as backup. Checker: a Deaf / PSL tester Frank knows.

The goal is to prove the core idea: typed text → correct PSL on a human-like avatar that a Deaf person understands without seeing the text. If Phase 1 works, scaling up is mostly adding data, using the same process.

## Vocabulary

`library/phase1.json` (one list, made from the dictionary):

- **251 signs** in 13 groups: greetings, people and pronouns, family, actions, questions and grammar, time, feelings, food, health, school, places, colours and numbers, weather.
  - 241 have dataset motion (pk-hfad-1 / person205).
  - 10 are placeholders and must be recorded: HELLO, THANK-YOU, BABY, CHILD, PARENTS, WANT, WHERE, QUESTION-MARK, PLAYGROUND, PARK.
- **46 everyday words missing from the dataset** (`toRecord`): sorry, please, yes, ok, need, eat, drink, water, food, sleep, know, understand, why, hungry, tired, big, small, yesterday and others.
- Signs to confirm with the tester because the dataset gives one sign several meanings: GREEN = the NOT sign, 2 = V handshape, 3 = W handshape, Monday/Tuesday/Wednesday = letter signs, Pakistan = double-handed P, "fine" currently maps to PENALTY (must not be used for "I am fine").

Total: about 300 signs.

## What "done" means for one sign

The tester compares the avatar with the real signer, sign by sign, and checks five things. These are the parts that change a sign's meaning:

| Check | Question for the tester |
|---|---|
| Handshape | Are the fingers right, start to end? |
| Location | Is the hand at the right place (face, chin, chest, side)? |
| Movement | Right path, direction, repeats, speed? |
| Palm direction | Is the palm facing the right way? |
| Face and mouth | Right expression and mouthing (if the sign needs one)? |

A sign is **passed** when all five are "yes" and the tester rates it 4 or 5 out of 5 ("I would understand this without context"). A sign is never marked passed by us, only by the tester.

## How a sign gets fixed

In order of cost:

1. **Settings fix** (minutes): timing trim, face strength, contact on or off, sign speed.
2. **Hand fix** (minutes): replace a wrong handshape with the correct shape for that part of the sign; nudge the location or palm turn. (Needs the correction tool, see "Tools to build".)
3. **Better source** (an hour): re-convert from the person205 holistic file, which has better hands and the face.
4. **Re-record** (best): our own signer records the sign, front camera plus a side camera if possible.

Re-recording also solves the licence question for going live (see DECISIONS: the live app uses only open-licensed, permitted or our own recordings). **Recommendation:** for Phase 1, plan to record all ~300 signs with our own signer anyway. The dataset versions are the starting point and the reference, and they let us test now.

## The MVP test (the go/no-go)

After the signs pass one by one:

1. **30 test sentences** that use only Phase 1 words: statements, yes/no questions, wh-questions, negatives, family, school, health. The tester writes the correct PSL order for each first.
2. **Sentence check:** our word picking and order must match the tester's for at least 27 of 30.
3. **Understanding check** with 3–5 Deaf viewers who did not help build it: they watch the avatar only (no text) and say what it means. Target: at least 80% of sentences understood correctly, and the avatar close to the real-video score.
4. **Face check:** viewers can tell a yes/no question, a wh-question and a negative apart from the face alone.

If these pass, the core idea is proven. If understanding is much lower on the avatar than on the real videos, the problem is the avatar (fix or change it); if it is low on both, the problem is the word order rules.

## Tools to build

- **Review mode in the lab:** pick a Phase 1 sign, see the real video and the avatar side by side (looping, slow speed), tick the five checks, rate 1–5, write a note; results saved to `library/phase1-review.json`. Shows progress (passed / fixing / todo).
- **Correction tool:** per-sign overrides saved next to the motion (handshape at a time range, location nudge, palm turn, face strength, trim), so fixes survive re-conversion.
- **MetaPerson avatar:** convert with `scripts/glb_to_vrm.py`, check all 52 face shapes map, tune the retargeter for its proportions.
- **Recording kit** for our own signer: plain background, front camera at chest height, optional side camera, 1 s neutral pose before and after each sign, file naming `<ID>.mp4`.

## Order of work

1. Convert person205 (face) and get the MetaPerson avatar working. (Claude + Frank)
2. Build review mode. (Claude)
3. Tester reviews the 241 dataset signs on the new avatar; failures go to the fix list. (Tester, about 2–3 sessions of 2 hours)
4. Fix signs; record the 56 missing ones (10 placeholders + 46 new) with our signer. (Claude + Frank + signer)
5. Tester re-reviews fixed and recorded signs.
6. MVP test (30 sentences, Deaf viewers).

## Realistic timing

- Steps 1–2: about a week of sessions.
- Steps 3–5: depends on the tester and signer: roughly 3–6 weeks.
- Step 6: one or two sessions.

So about **1.5 to 2 months** to a tested MVP, if the tester and signer are available weekly.

## Review sheet

Private Claude Sheet for the tester: https://claude.ai/artifact/Warx4oWwpM6ghhne8Pxg1f
- **Review:** one row per Phase 1 sign; Yes/No for the five checks, rating 1–5, verdict worked out automatically; counts at the top.
- **To record:** the 56 missing or placeholder words, plus meanings to confirm.
Share it with the tester from the page. Once review mode exists in the lab, results go into `library/phase1-review.json` too.

## Other data checked (2026-12-04)

- **Bakhtyar12/Pakistani-Sign-Language** (Hugging Face, MIT): about 104 MB of MediaPipe hand + upper-body landmarks, 30 frames per sample, made relative to one point, no face, no videos; classes not listed on the card. Built for recognising signs (sign → text), not for animating an avatar: 30 resampled frames lose timing, there is no face, and without videos the tester cannot check them. Use: possibly later for sign-to-text, or as a second opinion on a handshape. Not for Phase 1.
- **sign-language-translator "how to build a translator"** guide: the same data we already use (dictionary videos, `pk-dictionary-mapping.json`, the 13 sentence videos) plus an LLM-made synthetic sentence list. Its own advice matches ours: record several signers and several camera angles. The 13 real sentence videos are worth using as test sentences (word order) once the tester confirms them.
