# Sign library

Processed movement files (JSON), one per sign, named by gloss (e.g. `HOSPITAL.json`).

Raw signer videos are NOT stored in git. Keep them in the shared storage location (to be decided) and record the source and licence for each sign in `library/SOURCES.md`.

## Dictionary (`dictionary.json`)

The list of everything the avatar can sign, keyed by meaning (format `corea11y-dictionary` v1). Used by the lab's *Sentence to sign* (rules only, no AI; see `tools/avatar-lab/README.md`).

- `signs`: `id` (gloss, e.g. `PLAYGROUND`), `words` (English words or phrases that mean it), `file` (motion in `signs/`, or `null`), `placeholder` (recipe for a made-up test gesture while `file` is null), `reviewed` (true only after the Deaf tester approves).
- `phrases`: whole sentences recorded as one sign (e.g. `SORRY-NOT-UNDERSTAND`).
- `fingerspelling`: A–Z, same fields.
- `ambiguous`: English words with more than one PSL sign (aunt = khala or phuppi). The lab never guesses: it asks the user to type the one they mean.
- `ref` / `refTerm` / `topic` (optional): where a signer can see the real sign (e.g. PSL.org), for reference only.
- `grammar`: sign-order rules. `confirmedByDeafTester` stays false until they are checked.

**Placeholders are not PSL.** Never publish anything signed with them. `NOT` is deliberately missing, so negative sentences are refused until it is recorded.

Recorded signs go in `signs/<ID>.motion.json`. What to record, in order: `RECORDING-LIST.md` (alphabet, then core verbs, then vocabulary, then sentences).

## Imported signs

`signs/slt.bundle.json.gz`: 775 PSL dictionary signs (Hamza Foundation Academy for the Deaf, via the sign-language-translator datasets, CC BY 4.0), as Dayya motions in one compressed file. Dictionary entries keep the path `signs/slt/<ID>.motion.json`; the lab finds them in the bundle.

To rebuild (needs the files in `datasets/`): `py tools/avatar-lab/scripts/import_slt.py datasets library/dictionary.json datasets/slt-raw`, convert with `tools/avatar-lab/import.html` (batch run), then `py tools/avatar-lab/scripts/pack_signs.py library/signs/slt library/signs/slt.bundle.json.gz`.
