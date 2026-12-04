"""Turn a rigged human GLB (Avaturn, MetaPerson, Mixamo-style bone names, with or without the "mixamorig:" prefix) into a VRM 1.0
avatar the Avatar Lab can load: adds the VRM humanoid bone map and basic
metadata, and maps the 52 ARKit face shapes to VRM expressions if the model has
them. Nothing in the mesh is changed.

Usage: py tools/avatar-lab/scripts/glb_to_vrm.py model.glb avatars/Human-A.vrm "Human A"
"""
import json
import struct
import sys

# Mixamo / Avaturn bone names -> VRM humanoid bones.
BONES = {
    'Hips': 'hips', 'Spine': 'spine', 'Spine1': 'chest', 'Spine2': 'upperChest', 'Neck': 'neck', 'Head': 'head',
    'LeftEye': 'leftEye', 'RightEye': 'rightEye',
    'LeftUpLeg': 'leftUpperLeg', 'LeftLeg': 'leftLowerLeg', 'LeftFoot': 'leftFoot', 'LeftToeBase': 'leftToes',
    'RightUpLeg': 'rightUpperLeg', 'RightLeg': 'rightLowerLeg', 'RightFoot': 'rightFoot', 'RightToeBase': 'rightToes',
}
for side, S in (('Left', 'left'), ('Right', 'right')):
    BONES.update({
        f'{side}Shoulder': f'{S}Shoulder', f'{side}Arm': f'{S}UpperArm', f'{side}ForeArm': f'{S}LowerArm', f'{side}Hand': f'{S}Hand',
        f'{side}HandThumb1': f'{S}ThumbMetacarpal', f'{side}HandThumb2': f'{S}ThumbProximal', f'{side}HandThumb3': f'{S}ThumbDistal',
    })
    for finger, F in (('Index', 'Index'), ('Middle', 'Middle'), ('Ring', 'Ring'), ('Pinky', 'Little')):
        BONES.update({
            f'{side}Hand{finger}1': f'{S}{F}Proximal', f'{side}Hand{finger}2': f'{S}{F}Intermediate', f'{side}Hand{finger}3': f'{S}{F}Distal',
        })

# ARKit face shapes -> VRM preset expressions (when the model has them).
PRESETS = {
    'happy': {'mouthSmileLeft': 1, 'mouthSmileRight': 1, 'cheekSquintLeft': 0.5, 'cheekSquintRight': 0.5},
    'angry': {'browDownLeft': 1, 'browDownRight': 1, 'mouthFrownLeft': 0.5, 'mouthFrownRight': 0.5},
    'sad': {'browInnerUp': 1, 'mouthFrownLeft': 1, 'mouthFrownRight': 1},
    'surprised': {'browInnerUp': 1, 'browOuterUpLeft': 1, 'browOuterUpRight': 1, 'eyeWideLeft': 1, 'eyeWideRight': 1, 'jawOpen': 0.4},
    'relaxed': {'mouthSmileLeft': 0.4, 'mouthSmileRight': 0.4},
    'aa': {'jawOpen': 1}, 'ih': {'mouthStretchLeft': 0.6, 'mouthStretchRight': 0.6, 'jawOpen': 0.3},
    'ou': {'mouthFunnel': 1}, 'ee': {'mouthStretchLeft': 1, 'mouthStretchRight': 1}, 'oh': {'mouthPucker': 0.6, 'jawOpen': 0.5},
    'blink': {'eyeBlinkLeft': 1, 'eyeBlinkRight': 1}, 'blinkLeft': {'eyeBlinkLeft': 1}, 'blinkRight': {'eyeBlinkRight': 1},
}


def main(src, dst, name):
    b = open(src, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    rest = b[20 + n:]
    nodes = j['nodes']
    by_name = {}
    for i, nd in enumerate(nodes):
        nm = nd.get('name') or ''
        by_name.setdefault(nm.split(':')[-1], i)  # 'mixamorig:Hips' -> 'Hips'
    human = {vrm: {'node': by_name[src_name]} for src_name, vrm in BONES.items() if src_name in by_name}
    missing = [v for v in ('hips', 'spine', 'head', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'rightUpperArm', 'rightLowerArm', 'rightHand',
                           'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot') if v not in human]
    if missing:
        sys.exit(f'Missing required bones: {missing}')

    # Face shapes (ARKit names) on any mesh.
    shapes = {}
    for ni, nd in enumerate(nodes):
        if 'mesh' not in nd:
            continue
        mesh = j['meshes'][nd['mesh']]
        names = (mesh.get('extras') or {}).get('targetNames') or []
        for k, tn in enumerate(names):
            shapes.setdefault(tn, []).append((ni, k))
    expressions = {}
    if shapes:
        for preset, parts in PRESETS.items():
            binds = [{'node': ni, 'index': k, 'weight': w} for tn, w in parts.items() for ni, k in shapes.get(tn, [])]
            if binds:
                expressions[preset] = {'morphTargetBinds': binds, 'isBinary': False}
        # Also every ARKit shape under its own name, so the lab can drive all 52 directly.
        custom = {tn: {'morphTargetBinds': [{'node': ni, 'index': k, 'weight': 1} for ni, k in where]} for tn, where in shapes.items()}
    else:
        custom = {}

    j.setdefault('extensionsUsed', [])
    if 'VRMC_vrm' not in j['extensionsUsed']:
        j['extensionsUsed'].append('VRMC_vrm')
    j.setdefault('extensions', {})['VRMC_vrm'] = {
        'specVersion': '1.0',
        'meta': {
            'name': name, 'version': '0.1', 'authors': ['Corea11y Instructor'],
            'licenseUrl': 'https://vrm.dev/licenses/1.0/', 'avatarPermission': 'onlyAuthor',
            'allowExcessivelyViolentUsage': False, 'allowExcessivelySexualUsage': False,
            'commercialUsage': 'personalNonProfit', 'allowPoliticalOrReligiousUsage': False,
            'allowAntisocialOrHateUsage': False, 'creditNotation': 'required', 'allowRedistribution': False,
            'modification': 'prohibited', 'otherLicenseUrl': '',
        },
        'humanoid': {'humanBones': human},
        **({'lookAt': {'type': 'bone', 'offsetFromHeadBone': [0, 0.06, 0],
                       'rangeMapHorizontalInner': {'inputMaxValue': 90, 'outputScale': 10},
                       'rangeMapHorizontalOuter': {'inputMaxValue': 90, 'outputScale': 10},
                       'rangeMapVerticalDown': {'inputMaxValue': 90, 'outputScale': 10},
                       'rangeMapVerticalUp': {'inputMaxValue': 90, 'outputScale': 10}}}
           if 'leftEye' in human and 'rightEye' in human else {}),
        'expressions': {'preset': expressions, 'custom': custom},
    }
    js = json.dumps(j, separators=(',', ':')).encode()
    while len(js) % 4:
        js += b' '
    total = 12 + 8 + len(js) + len(rest)
    out = struct.pack('<III', 0x46546C67, 2, total) + struct.pack('<I', len(js)) + b'JSON' + js + rest
    open(dst, 'wb').write(out)
    print(f'{dst}: {len(human)} bones mapped, {len(shapes)} face shapes, {len(expressions)} preset expressions')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'Human avatar')
