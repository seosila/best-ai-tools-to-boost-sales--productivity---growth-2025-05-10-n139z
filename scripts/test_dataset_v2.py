import unittest
from dataset_v2 import observation, normalize_price, merge_history

class Observations(unittest.TestCase):
    def make(self, price, source_date="2026-12-18", collected="2026-12-27"):
        return observation("example", "Plus", price, "/month", source_date,
                           collected, "profile_price_card", "https://example.com/pricing",
                           "https://sellbetterai.com/tools/example/", "abc", "USD")
    def test_unchanged_preserves_first_seen(self):
        old = self.make("$20")
        new = self.make("$20", collected="2026-12-28")
        self.assertEqual(merge_history([old],[new]), [old])
    def test_change_retains_old(self):
        old, new = self.make("$20"), self.make("$30", "2026-12-28", "2026-12-28")
        self.assertEqual(len(merge_history([old],[new])), 2)
        self.assertEqual({r["price_as_listed"] for r in merge_history([old],[new])}, {"$20","$30"})
    def test_unknown_dollar(self):
        self.assertEqual(normalize_price("$20", "/month", "")[:3], ("20","","month"))
    def test_complex_no_false_amount(self):
        self.assertEqual(normalize_price("$9/mo · $79/yr", "Published price", "USD")[:3], ("","",""))
    def test_annual_commitment_not_guessed(self):
        self.assertEqual(normalize_price("$19", "/ agent/month annually", "USD")[2], "")
    def test_quote_not_numeric(self):
        self.assertEqual(normalize_price("Quote", "", "")[3], "quote_or_contact")

if __name__ == "__main__":
    unittest.main()
