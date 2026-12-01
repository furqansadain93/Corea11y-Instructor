"""Run the Sign4PSL test sentences through a text step and score the result.

    python tests/text-step/run_cases.py --glosser PATH/TO/glosser.py            # basic mode (no AI)
    python tests/text-step/run_cases.py --glosser PATH/TO/glosser.py --ai       # Claude (needs ANTHROPIC_API_KEY, costs a little)

The glosser module must have basic_gloss(text, lexicon) and gloss(text, lexicon), both
returning {"items": [{"type": "sign"|"spell"|"number", "value": ..., "from": ...}, ...]}.
Until the text step moves into server/, use the prototype's glosser.py (Computer B).
"""

import argparse
import importlib.util
import json
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent


def load_json(name):
    return json.loads((HERE / name).read_text(encoding="utf-8"))


def check(case, items):
    """Return a list of problems (empty list = pass)."""
    signs = [str(i.get("value", "")).upper() for i in items if i.get("type") == "sign"]
    spelled = [str(i.get("value", "")).upper() for i in items if i.get("type") == "spell"]
    have = Counter(signs)
    problems = []
    for g, n in Counter(case["must_sign"]).items():
        if have[g] < n:
            problems.append(f"missing sign {g}")
    for g in case["must_not_sign"]:
        if g in have:
            problems.append(f"wrong-meaning sign {g}")
    rest = iter(spelled)  # must_spell has to appear in this order (other spellings may sit between)
    if not all(any(s == w for s in rest) for w in case["must_spell"]):
        problems.append(f"spelling should include {case['must_spell']} in order, got {spelled}")
    for w in case["never_spell"]:
        if w in spelled:
            problems.append(f"fingerspelled a word that should be dropped: {w}")
    if "I" in spelled and "ME" in case["must_sign"]:
        problems.append("spelled the letter I instead of signing ME")
    order = [str(i.get("value", "")).upper() for i in items]
    for a, b in case["before"]:
        if a in order and b in order and order.index(a) > order.index(b):
            problems.append(f"{a} must come before {b}")
    return problems


def load_glosser(path):
    spec = importlib.util.spec_from_file_location("glosser_under_test", path)
    mod = importlib.util.module_from_spec(spec)
    sys.path.insert(0, str(Path(path).resolve().parent))
    spec.loader.exec_module(mod)
    return mod


def run(glosser, use_ai=False, out=print):
    lex = load_json("test-lexicon.json")
    cases = load_json("cases.json")["cases"]
    passed = 0
    rows = []
    for case in cases:
        r = glosser.gloss(case["text"], lex) if use_ai else glosser.basic_gloss(case["text"], lex)
        problems = check(case, r.get("items", []))
        seq = " ".join(("~" if i["type"] == "spell" else "") + i["value"] for i in r.get("items", []))
        ok = not problems
        passed += ok
        rows.append({"id": case["id"], "ok": ok, "mode": r.get("mode"), "got": seq, "problems": problems})
        out(f"{'PASS' if ok else 'FAIL'}  {case['id']:8} {case['text']}\n      got: {seq}"
            + "".join(f"\n      - {p}" for p in problems))
    out(f"\n{passed}/{len(cases)} passed ({'AI' if use_ai else 'basic'} mode). ~ = fingerspelled.")
    return passed, len(cases), rows


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--glosser", required=True, help="path to glosser.py")
    ap.add_argument("--ai", action="store_true", help="use the Claude step (needs an API key)")
    ap.add_argument("--json", help="also write the results to this JSON file")
    a = ap.parse_args()
    p, n, rows = run(load_glosser(a.glosser), a.ai)
    if a.json:
        Path(a.json).write_text(json.dumps(rows, indent=1, ensure_ascii=False), encoding="utf-8")
