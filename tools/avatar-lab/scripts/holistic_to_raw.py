"""Convert MediaPipe Holistic JSON files (sign-language-translator "holistic"
releases, e.g. datasets/person205/*.json) into the lab's raw tracking files,
including face points and the 52 face shapes, for tools/avatar-lab/import.html.

Usage: py tools/avatar-lab/scripts/holistic_to_raw.py datasets/person205 datasets/p205-raw library/dictionary.json
Each output file is named after the dictionary sign id that uses that label.
"""
import json
import os
import re
import sys


def r4(v):
    return round(v, 4)


def hand(img, world):
    if not img or not world:
        return None
    return {'w': [[r4(p['x']), r4(p['y']), r4(p['z'])] for p in world], 'i': [[r4(p['x']), r4(p['y'])] for p in img]}


def convert_frame(fr, W, H):
    pose = fr.get('pose_world_landmarks')
    pimg = fr.get('pose_landmarks')
    face = fr.get('face_landmarks')
    bs = fr.get('face_blendshapes')
    return {
        'w': W, 'h': H,
        'p': [[r4(q['x']), r4(q['y']), r4(q['z']), r4(q.get('visibility', 1))] for q in pose] if pose else None,
        'pi': [[r4(q['x']), r4(q['y']), r4(q.get('visibility', 1))] for q in pimg] if pimg else None,
        'hl': hand(fr.get('left_hand_landmarks'), fr.get('left_hand_world_landmarks')),
        'hr': hand(fr.get('right_hand_landmarks'), fr.get('right_hand_world_landmarks')),
        'f': {'i': list(range(len(face))), 'p': [[r4(q['x']), r4(q['y']), r4(q['z'])] for q in face]} if face else None,
        'bs': {b['category_name']: r4(b['score']) for b in bs if b.get('category_name') != '_neutral' and b['score'] > 0.003} if bs else None,
    }


def main(src, out, dict_path):
    d = json.load(open(dict_path, encoding='utf-8'))
    label_to_id = {}
    for s in d['signs']:
        if s.get('sltLabel'):
            label_to_id[s['sltLabel']] = s['file'].split('/')[-1].replace('.motion.json', '')
    for L, v in d['fingerspelling'].items():
        if v.get('sltLabel'):
            label_to_id[v['sltLabel']] = v['file'].split('/')[-1].replace('.motion.json', '')
    os.makedirs(out, exist_ok=True)
    index = []
    for name in sorted(os.listdir(src)):
        m = re.match(r'pk-hfad-1_(.+)_person(\d+)_front\.landmarks-mediapipe-.*holistic\.json$', name)
        if not m:
            continue
        label = m.group(1)
        sid = label_to_id.get(label)
        if not sid:
            continue
        data = json.load(open(os.path.join(src, name), encoding='utf-8'))
        W = data['metadata']['size']['width']
        H = data['metadata']['size']['height']
        frames = data['frames']
        ts = [f['timestamp_ms'] for f in frames]
        fps = round(1000 * (len(ts) - 1) / max(1, ts[-1] - ts[0])) if len(ts) > 1 else 30
        raw = {'label': label, 'id': sid, 'fps': fps, 'person': 'person' + m.group(2), 'frames': [convert_frame(f, W, H) for f in frames]}
        json.dump(raw, open(os.path.join(out, f'{sid}.raw.json'), 'w', encoding='utf-8'), separators=(',', ':'))
        index.append({'id': sid, 'label': label, 'frames': len(frames)})
    json.dump(index, open(os.path.join(out, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print(f'{len(index)} signs converted')


if __name__ == '__main__':
    main(*sys.argv[1:4])
