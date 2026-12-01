# Text-step test set (Sign4PSL sentences)

30 English sentences for the text step (English → list of signs), taken from the Sign4PSL paper:
Sanaullah et al., "A Real-Time Automatic Translation of Text to Sign Language", *Computers, Materials & Continua* 70(2), 2022 (CC BY 4.0).

- 20 sentences from the paper's Table 9, including the Thirsty Crow story. Two printing errors are fixed: "He pebbles in pitcher" becomes "He put pebbles in pitcher", and "The water riseup" becomes "The water rises up".
- 9 sentences with words that have two meanings, from Table 10 (*right*, *fly*, *saw*, *ship*, *I*). The paper's system played the wrong sign for these.
- "Hamid likes Ayesha" (section 4.4): swapping the names changes who likes whom.

## Files

| File | What |
|---|---|
| `cases.json` | The sentences and what each must produce: `must_sign`, `must_not_sign` (the wrong meaning), `must_spell` (names, in order), `never_spell` (words to drop, never fingerspell), `before` (order that matters). `reviewer_gloss` is empty and waits for a fluent PSL reviewer's reference order. |
| `test-lexicon.json` | **Placeholder** glosses, one entry per meaning, each with a `sense`. None is a real or reviewed PSL sign. |
| `run_cases.py` | Runs a `glosser.py` over the set and prints pass/fail per sentence. |
| `test_cases.py` | Checks the set itself and the scorer (no AI, no glosser needed). |

## Run

```
python -m unittest discover -s tests/text-step -v
python tests/text-step/run_cases.py --glosser ../sign-avatar-poc/glosser.py
python tests/text-step/run_cases.py --glosser ../sign-avatar-poc/glosser.py --ai
```

The text step still lives in the prototype (`sign-avatar-poc/glosser.py`, on Computer B) until it moves into `server/`. `--ai` needs `ANTHROPIC_API_KEY` and makes 30 small Claude calls. It is a comparison only: the app has no AI at runtime (decision 2026-12-02), so the rule-based mode is the one that ships.

## Results

| Date | Glosser | Mode | Passed |
|---|---|---|---|
| 2026-12-02 | sign-avatar-poc | basic (no AI) | 25/30 |

Basic mode fails on the second meaning of each double-meaning word, because it takes the first entry that lists the word. It also fingerspells "could". That is the paper's failure, reproduced. Since the app has no AI at runtime, the fix is rules (after "a/the/this" a double-meaning word is a thing) plus asking the user when unsure; these four cases are the target for those rules. Sign order is checked only for names; the real order test needs reviewer glosses (go/no-go 1).
