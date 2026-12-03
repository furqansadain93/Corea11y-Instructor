"""Pack a folder of sign motion files into one compressed bundle the lab loads:
  py tools/avatar-lab/scripts/pack_signs.py library/signs/slt library/signs/slt.bundle.json.gz "credit text"
Each library/dictionary.json entry keeps its logical path (signs/slt/<ID>.motion.json);
the lab finds it inside the bundle.
"""
import glob
import gzip
import json
import os
import sys

src, out = sys.argv[1], sys.argv[2]
credit = sys.argv[3] if len(sys.argv) > 3 else ''
motions = {}
for f in sorted(glob.glob(os.path.join(src, '*.motion.json'))):
    motions[os.path.basename(f)[:-len('.motion.json')]] = json.load(open(f, encoding='utf-8'))
data = json.dumps({'format': 'corea11y-motion-bundle', 'version': 1, 'source': credit, 'motions': motions},
                  separators=(',', ':'), ensure_ascii=False).encode('utf-8')
with open(out, 'wb') as fh:
    fh.write(gzip.compress(data, 9))
print(f'{len(motions)} signs, {len(data) / 1e6:.1f} MB -> {os.path.getsize(out) / 1e6:.1f} MB')
