"""Checks that the test set itself is sound, and that the scorer catches the paper's mistakes.

    python -m unittest discover -s tests/text-step -v

Needs no AI key and no glosser. If SIGN_GLOSSER points at a glosser.py, the basic-mode
baseline is also run and printed (it is not expected to pass: basic mode cannot tell
word meanings apart).
"""

import os
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import run_cases as rc  # noqa: E402

LEX = rc.load_json("test-lexicon.json")
CASES = rc.load_json("cases.json")["cases"]
GLOSSES = {e["gloss"] for e in LEX["entries"]}


def sign(*vals):
    return [{"type": "sign", "value": v, "from": ""} for v in vals]


def spell(*vals):
    return [{"type": "spell", "value": v, "from": ""} for v in vals]


class TestSet(unittest.TestCase):
    def test_ids_unique(self):
        ids = [c["id"] for c in CASES]
        self.assertEqual(len(ids), len(set(ids)))

    def test_every_expected_gloss_is_in_the_lexicon(self):
        for c in CASES:
            for g in c["must_sign"] + c["must_not_sign"]:
                self.assertIn(g, GLOSSES, c["id"])

    def test_lexicon_glosses_unique(self):
        g = [e["gloss"] for e in LEX["entries"]]
        self.assertEqual(len(g), len(set(g)))

    def test_double_meaning_words_have_two_entries(self):
        for w in ("saw", "fly", "right", "ship"):
            n = sum(w in e["words"] for e in LEX["entries"])
            self.assertGreaterEqual(n, 2, w)

    def test_every_entry_says_its_meaning(self):
        for e in LEX["entries"]:
            self.assertTrue(e.get("sense"), e["gloss"])

    def test_size(self):
        self.assertEqual(len(CASES), 30)


class Scorer(unittest.TestCase):
    case = next(c for c in CASES if c["id"] == "t10-3b")  # This saw is very sharp

    def test_right_answer_passes(self):
        self.assertEqual(rc.check(self.case, sign("THIS", "SAW-TOOL", "VERY", "SHARP")), [])

    def test_wrong_meaning_fails(self):
        p = rc.check(self.case, sign("THIS", "SEE", "VERY", "SHARP"))
        self.assertIn("wrong-meaning sign SEE", p)
        self.assertIn("missing sign SAW-TOOL", p)

    def test_spelled_article_fails(self):
        p = rc.check(self.case, spell("THE") + sign("THIS", "SAW-TOOL", "VERY", "SHARP"))
        self.assertIn("fingerspelled a word that should be dropped: THE", p)

    def test_letter_i_fails(self):
        c = next(c for c in CASES if c["id"] == "t10-5")  # I am Alina
        self.assertEqual(rc.check(c, sign("ME") + spell("ALINA")), [])
        self.assertTrue(rc.check(c, spell("I", "ALINA")))

    def test_name_order(self):
        c = next(c for c in CASES if c["id"] == "s4-likes")
        self.assertEqual(rc.check(c, spell("HAMID") + sign("LIKE") + spell("AYESHA")), [])
        self.assertEqual(rc.check(c, spell("HAMID", "AYESHA") + sign("LIKE")), [])
        self.assertTrue(rc.check(c, spell("AYESHA") + sign("LIKE") + spell("HAMID")))

    def test_multiword_name_spelled_in_order(self):
        c = next(c for c in CASES if c["id"] == "t9-07")
        ok = sign("THIS", "CAR", "MECHANIC", "LIVE") + spell("DERA", "ISMAIL", "KHAN")
        self.assertEqual(rc.check(c, ok), [])
        self.assertTrue(rc.check(c, sign("THIS", "CAR", "MECHANIC", "LIVE") + spell("KHAN", "DERA", "ISMAIL")))


@unittest.skipUnless(os.environ.get("SIGN_GLOSSER"), "set SIGN_GLOSSER to a glosser.py to print the baseline")
class Baseline(unittest.TestCase):
    def test_basic_mode_baseline(self):
        passed, total, _ = rc.run(rc.load_glosser(os.environ["SIGN_GLOSSER"]), use_ai=False, out=lambda s: None)
        print(f"\nbasic-mode baseline: {passed}/{total}")
        self.assertGreater(passed, 0)


if __name__ == "__main__":
    unittest.main()
