import json
import re
import unittest
from pathlib import Path

class LibraryTest(unittest.TestCase):
    def test_library(self):
        data=json.loads(Path(__file__).with_name("library.json").read_text())
        self.assertEqual(data["license"],"CC0-1.0")
        ids=[p["id"] for p in data["prompts"]]
        self.assertEqual(len(ids),len(set(ids)))
        self.assertEqual(set(ids),{"reuse-first","release-check","document-review","cost-control"})
        for p in data["prompts"]:
            self.assertRegex(p["id"],r"^[a-z-]+$")
            self.assertTrue(p["purpose"].strip())
            self.assertGreater(len(p["text"]),50)

if __name__=="__main__":
    unittest.main()
