"""Import the PSL dictionary signs from the sign-language-translator datasets
(https://github.com/sign-language-translator/sign-language-datasets, CC BY 4.0;
reference clips "pk-hfad-1" from the Hamza Foundation Academy for the Deaf).

What it does:
  1. Reads the MediaPipe landmark CSVs (world + image) for every sign and writes
     one raw tracking file per sign (our lab's "raw" format) plus an index.
     The lab's import page (tools/avatar-lab/import.html) turns these into
     avatar motion files.
  2. Adds the signs to library/dictionary.json: English words (Urdu words kept
     for later), merged into our existing entries where the meaning matches,
     so a placeholder is replaced by the real sign.

Usage (from the repo root):
  py tools/avatar-lab/scripts/import_slt.py datasets library/dictionary.json datasets/slt-raw

Inputs in the datasets folder:
  pk-hfad-1.landmarks-mediapipe-world-csv.zip
  pk-hfad-1.landmarks-mediapipe-image-csv.zip
  sign-language-datasets-0.0.4.zip  (word mappings)

Rights: the dataset is CC BY 4.0 (credit "sign-language-translator / Hamza
Foundation Academy for the Deaf" in the app). Private testing only until the
video source is confirmed with the author (see docs/DECISIONS.md, data rule).
"""
import csv
import io
import json
import math
import os
import re
import sys
import zipfile

FPS = 25  # the reference videos are 25 frames per second, 640x480
W, H = 640, 480
SOURCE = 'slt:pk-hfad-1'
CREDIT = 'sign-language-translator datasets (CC BY 4.0); signs: Hamza Foundation Academy for the Deaf (pk-hfad-1)'

# English words we never sign on their own (our engine drops them anyway).
FUNCTION = {'a', 'an', 'the', 'to', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'of', 'do', 'does', 'did',
            'please', 'and', 'can', 'could', 'will', 'would', 'shall', 'should', 'at', 'in', 'on', 'has', 'have', 'had'}


def r4(v):
    return round(v, 4)


def read_csv(z, name):
    with z.open(name) as f:
        rows = list(csv.reader(io.TextIOWrapper(f, 'utf-8')))
    return [[float(x) if x not in ('', 'nan') else 0.0 for x in row] for row in rows[1:]]


def lm(row, i):
    return row[i * 5:i * 5 + 5]


def hand(world_row, image_row, start):
    pts_w = [lm(world_row, start + k) for k in range(21)]
    pts_i = [lm(image_row, start + k) for k in range(21)]
    if all(abs(p[0]) < 1e-9 and abs(p[1]) < 1e-9 for p in pts_i):
        return None  # hand not detected in this frame
    return {'w': [[r4(p[0]), r4(p[1]), r4(p[2])] for p in pts_w], 'i': [[r4(p[0]), r4(p[1])] for p in pts_i]}


def raw_frames(world, image):
    frames = []
    for wr, ir in zip(world, image):
        frames.append({
            'w': W, 'h': H,
            'p': [[r4(v) for v in lm(wr, k)[:4]] for k in range(33)],
            'pi': [[r4(lm(ir, k)[0]), r4(lm(ir, k)[1]), r4(lm(ir, k)[3])] for k in range(33)],
            'hl': hand(wr, ir, 33),  # signer's left hand
            'hr': hand(wr, ir, 54),  # signer's right hand
            'f': None, 'bs': None,
        })
    return frames


def base_word(w):
    """'like(admire)' -> ('like', 'admire'); 'i(me) come(آؤں)' -> ('i come', ...)."""
    senses = re.findall(r'\(([^)]*)\)', w)
    b = re.sub(r'\([^)]*\)', '', w).replace('-', ' ').lower()
    b = re.sub(r"[^a-z0-9' ]", ' ', b)
    b = re.sub(r'\s+', ' ', b).strip()
    return b, senses


URDU = re.compile(r'[؀-ۿ]')

# Chosen by us where the dataset has several signs for one English word and
# either is right (to be checked by the Deaf tester).
DEFAULTS = {'you': 'aap', 'watch': 'dekhein', 'see': 'dekhein'}

# Romanised Urdu kinship words, so these signs merge with our family entries
# (khala and phuppi are different signs; "aunt" alone is asked, never guessed).
ROMAN = {
    'خالہ': ['khala'], 'پھوپھی': ['phuppi', 'phupho', 'phuphi'], 'ممانی': ['mami', 'mumani'], 'چچی': ['chachi'],
    'خالو': ['khalu'], 'پھوپھا': ['phupha'], 'ماموں': ['maamoo', 'mamu', 'mamoo'], 'چچا': ['chacha'],
    'نانا': ['nana'], 'نانی': ['nani'], 'دادا': ['dada'], 'دادی': ['dadi'], 'بھابھی': ['bhabi', 'bhabhi'],
    'بھانجا': ['bhanja'], 'بھانجی': ['bhanji'], 'بھتیجا': ['bhatija'], 'بھتیجی': ['bhatiji'],
    'باپ': ['abbu', 'abu'], 'ماں': ['ammi', 'ami'], 'بہن': ['behen', 'bahan'], 'بیٹا': ['beta'], 'بیٹی': ['beti'],
    'شوہر': ['shohar'], 'بیوی': ['biwi'], 'دوست': ['dost'],
}


def label_id(label, english, used):
    """Gloss id from the first English word (labels are often romanised Urdu,
    e.g. "tmhara" -> YOUR); add the label when the gloss is taken (AUNT-CHCHI)."""
    clean = lambda x: re.sub(r'[^A-Za-z0-9]+', '-', x).strip('-').upper()
    first = clean(base_word(english[0])[0]) if english else ''
    lab = clean(re.sub(r'\([^)]*\)', '', label))
    for cand in (first, f'{first}-{lab}' if first and lab and lab != first else '', lab):
        if cand and cand not in used:
            return cand
    k = 2
    while f'{lab or "SIGN"}-{k}' in used:
        k += 1
    return f'{lab or "SIGN"}-{k}'


def main(ds_dir, dict_path, raw_dir):
    # Word lists: the newer pk-dictionary-mapping.json (labels match the landmark
    # file names); fall back to the older release's json.
    newer = os.path.join(ds_dir, 'pk-dictionary-mapping.json')
    if os.path.exists(newer):
        coll = json.load(open(newer, encoding='utf-8'))[0]['mapping']
        mapping = {x['label'].split('pk-hfad-1_', 1)[1]: {'english': x['token'].get('en', []), 'urdu': x['token'].get('ur', [])}
                   for x in coll if x['label'].startswith('pk-hfad-1_')}
    else:
        with zipfile.ZipFile(os.path.join(ds_dir, 'sign-language-datasets-0.0.4.zip')) as z:
            name = [n for n in z.namelist() if n.endswith('collection_to_label_to_language_to_words.json')][0]
            mapping = json.loads(z.read(name))['pk-hfad-1']

    zw = zipfile.ZipFile(os.path.join(ds_dir, 'pk-hfad-1.landmarks-mediapipe-world-csv.zip'))
    zi = zipfile.ZipFile(os.path.join(ds_dir, 'pk-hfad-1.landmarks-mediapipe-image-csv.zip'))
    world_files = {n.split('pk-hfad-1_')[-1].split('.landmarks')[0]: n for n in zw.namelist() if n.endswith('.csv')}
    image_files = {n.split('pk-hfad-1_')[-1].split('.landmarks')[0]: n for n in zi.namelist() if n.endswith('.csv')}

    # ---- 1. One entry per sign, with a unique ASCII id ----
    entries = {}
    used = set()
    letters = {}
    for label, langs in mapping.items():
        eng = langs.get('english', [])
        m = re.fullmatch(r'([a-z])\((double|single)-handed-letter\)', label)
        sid = f'LETTER-{m.group(1).upper()}-{m.group(2).upper()}' if m else label_id(label, eng, used)
        used.add(sid)
        words, senses = [], {}
        for w in eng:
            b, s = base_word(w)
            if not b or b in FUNCTION:
                continue
            if m and len(b) == 1:
                continue  # the letter itself is handled as fingerspelling
            if b not in words:
                words.append(b)
            senses.setdefault(b, []).extend(s)
        for r in [x for u in langs.get('urdu', []) for x in ROMAN.get(u, [])] + ROMAN.get(label, []):
            if r not in words:
                words.append(r)
        e = {
            'id': sid, 'words': words, 'file': f'signs/slt/{sid}.motion.json', 'reviewed': False,
            'source': SOURCE, 'sltLabel': label, 'urdu': langs.get('urdu', []), '_senses': senses,
        }
        entries[label] = e
        if m:
            letters.setdefault(m.group(1).upper(), {})[m.group(2)] = e

    # ---- 2. English word -> sign. A word with several signs: grammatical
    #      variants (masculine/feminine/Urdu forms) get a default; different
    #      meanings are asked. ----
    word_to = {}
    for e in entries.values():
        for w in e['words']:
            word_to.setdefault(w, []).append(e)
    chosen, ambiguous = {}, {}
    for w, es in word_to.items():
        if w in DEFAULTS:
            pick = [e for e in es if e['sltLabel'] == DEFAULTS[w]]
            if pick:
                chosen[w] = pick[0]
                continue
        if len(es) == 1:
            chosen[w] = es[0]
            continue
        def rank(e):
            s = ' '.join(e['_senses'].get(w, []))
            if not s:
                return 0  # plain word, no qualifier
            if 'masculine' in s:
                return 1
            if URDU.search(s) and 'feminine' not in s:
                return 2
            if 'feminine' in s:
                return 4
            return 3
        # Grammatical variants of one word (my = میرا/میری/میرے, went = گیا/گئی/گئے)
        # share a gender note or the start of the Urdu word. Different meanings
        # (aunt = خالہ/پھوپھی/ممانی/چچی) do not, and are asked.
        def form_only(sense):
            rest = URDU.sub('', sense)
            rest = re.sub(r'masculine|feminine|plural|[-\s]', '', rest)
            return rest == ''
        grammatical = all(all(form_only(x) for x in e['_senses'].get(w, [])) for e in es)
        if grammatical:
            chosen[w] = sorted(es, key=rank)[0]
        else:
            ambiguous[w] = [e['id'] for e in es]
    for e in entries.values():
        e['alternatives'] = []
    for w, e in chosen.items():
        others = [x for x in word_to[w] if x is not e]
        for x in others:
            if w in x['words']:
                x['words'].remove(w)
            e['alternatives'].append(x['id'])

    # ---- 3. Merge into our dictionary ----
    d = json.load(open(dict_path, encoding='utf-8'))
    # Re-import: remove entries added by an earlier run (merged ones are updated in place).
    d['signs'] = [s for s in d['signs'] if not s.get('imported')]
    merged = 0
    taken = set()
    for s in d['signs']:
        for w in s.get('words', []):
            e = chosen.get(w)
            if e and e['sltLabel'] not in taken:
                taken.add(e['sltLabel'])
                s['file'] = e['file']
                s.pop('placeholder', None)
                s['source'] = SOURCE
                s['sltLabel'] = e['sltLabel']
                s['urdu'] = e['urdu']
                s['reviewed'] = False
                for x in e['words']:
                    if x not in s['words']:
                        s['words'].append(x)
                e['mergedInto'] = s['id']
                merged += 1
                break
    existing_words = {w for s in d['signs'] for w in s.get('words', [])}
    existing_ids = {s['id'] for s in d['signs']}
    added = 0
    for e in entries.values():
        if e.get('mergedInto'):
            continue
        if e['id'] in existing_ids:
            e['id'] = e['id'] + '-PSL'
            e['file'] = f'signs/slt/{e["id"]}.motion.json'
        e['words'] = [w for w in e['words'] if w not in existing_words]
        out = {k: v for k, v in e.items() if not k.startswith('_') and k != 'mergedInto'}
        out['imported'] = True
        if not out['alternatives']:
            out.pop('alternatives')
        d['signs'].append(out)
        existing_ids.add(e['id'])
        added += 1
    # Fingerspelling: two-handed letters first (PSL's English alphabet), else one-handed.
    for L, v in letters.items():
        e = v.get('double') or v.get('single')
        d['fingerspelling'][L] = {'file': e['file'], 'reviewed': False, 'source': SOURCE, 'sltLabel': e['sltLabel'],
                                  'oneHanded': v['single']['file'] if 'single' in v else None}
    d['fingerspellingPlaceholder'] = any(not x.get('file') for x in d['fingerspelling'].values())
    # Words we already ask about (curated, e.g. "sister in law" = bhabi/dewarani/jethani)
    # stay asked, even if the dataset has a sign for one of the meanings.
    curated = dict(d.get('ambiguous', {}))
    for sg in d['signs']:
        sg['words'] = [w for w in sg.get('words', []) if w not in curated]
    # Safety: a word that now belongs to two signs is asked, never guessed.
    owners = {}
    for sg in d['signs']:
        for w in sg.get('words', []):
            owners.setdefault(w, []).append(sg)
    for w, sgs in owners.items():
        if len(sgs) > 1:
            for sg in sgs:
                sg['words'].remove(w)
            d.setdefault('ambiguous', {})[w] = [sg['id'] for sg in sgs]
    for sg in d['signs']:
        if sg.get('alternatives'):
            sg['alternatives'] = sorted(set(sg['alternatives']))
    # Words with a real sign are no longer "ambiguous" in our list.
    all_words = {w for s in d['signs'] for w in s.get('words', [])}
    d['ambiguous'] = {w: o for w, o in d.get('ambiguous', {}).items() if w not in all_words or w in curated}
    final_id = {e['id']: e.get('mergedInto', e['id']) for e in entries.values()}
    for w, ids in ambiguous.items():
        if w not in all_words:
            d['ambiguous'][w] = [final_id.get(i, i) for i in ids]
    # Negation uses the PSL "no/not" sign.
    neg = next((s for s in d['signs'] if 'not' in s.get('words', [])), None)
    if neg:
        d['grammar']['negationSign'] = neg['id']
    d.setdefault('credits', [])
    if CREDIT not in d['credits']:
        d['credits'].append(CREDIT)
    json.dump(d, open(dict_path, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)

    # ---- 4. Raw tracking per sign (for the lab's import page) ----
    os.makedirs(raw_dir, exist_ok=True)
    index = []
    for label, e in entries.items():
        if label not in world_files or label not in image_files:
            continue
        world = read_csv(zw, world_files[label])
        image = read_csv(zi, image_files[label])
        frames = raw_frames(world, image)
        sid = e['file'].split('/')[-1].replace('.motion.json', '')
        json.dump({'label': label, 'id': sid, 'fps': FPS, 'frames': frames},
                  open(os.path.join(raw_dir, f'{sid}.raw.json'), 'w', encoding='utf-8'), separators=(',', ':'))
        index.append({'id': sid, 'label': label, 'frames': len(frames)})
    json.dump(index, open(os.path.join(raw_dir, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(f'signs {len(entries)}, merged into existing {merged}, added {added}, raw files {len(index)}, '
          f'letters {len(letters)}, ambiguous words {len(ambiguous)}')


if __name__ == '__main__':
    main(*sys.argv[1:4])
