# Recorded signs

One motion file per sign: `<ID>.motion.json` (ID as in `../dictionary.json`). Point the dictionary entry at it with `"file": "signs/<ID>.motion.json"`. Only signs recorded by (or with permission from) a fluent Deaf signer go here; record the source in `../SOURCES.md`.

## Sign sets (bundles)

Imported sets are packed as `<set>.bundle.json.gz` (`slt` = HFAD reference videos, body and hands; `p205` = person205 holistic, with face). Motion is fitted to one avatar's body so hands land on the face and chest. The plain bundles are fitted to Dayya. A set fitted to another avatar is saved as `<set>@<avatar file name>.bundle.json.gz` (e.g. `slt@MetaPerson-A.bundle.json.gz`); the lab uses it automatically when that avatar is loaded, and says so when an avatar has no fitted set. To make one: open `tools/avatar-lab/import.html` and run `__import.startHolistic({ avatar: 'MetaPerson-A.vrm' })` (person205), or ask Claude to convert the `slt` set.
