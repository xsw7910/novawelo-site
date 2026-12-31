"""Prevent the retired 7-day trial wording from returning to public website copy."""
import pathlib
import re
import unittest

ROOT=pathlib.Path(__file__).resolve().parents[1]
OLD_DURATION=re.compile(r'\b(?:7|seven)\s*[-–]?\s*(?:free\s+)?days?\b',re.I)

class TrialCopyTests(unittest.TestCase):
    def test_no_retired_duration_in_public_html_or_app_scripts(self):
        paths=list(ROOT.rglob('*.html')) + [ROOT/'app.js', ROOT/'help.js']
        for path in paths:
            if '.git' in path.parts:
                continue
            self.assertIsNone(OLD_DURATION.search(path.read_text(encoding='utf-8')),str(path.relative_to(ROOT)))

if __name__=='__main__': unittest.main()
