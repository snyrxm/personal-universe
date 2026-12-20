import json
import shutil
import tempfile
import unittest
from pathlib import Path

from content import PUBLIC, validate


class PortfolioTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name) / "public"
        shutil.copytree(PUBLIC, self.root)

    def test_portfolio(self):
        self.assertEqual(validate(self.root), 14)

    def test_missing_image(self):
        (self.root / "scenes/garden.jpg").unlink()
        with self.assertRaises(FileNotFoundError):
            validate(self.root)

    def test_bad_specimen(self):
        path = self.root / "laboratory/snowflake/specimens/growth_stellar.json"
        record = json.loads(path.read_text())
        record["seed"] += 1
        path.write_text(json.dumps(record))
        with self.assertRaisesRegex(ValueError, "Invalid specimen"):
            validate(self.root)


if __name__ == "__main__":
    unittest.main()
