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


class SnapshotSync(unittest.TestCase):
    """Exercise the actual exporter with a new listing and a changed price."""
    def test_snapshot_preserves_history_and_private_research(self):
        import csv
        import importlib.util
        import json
        from pathlib import Path
        import tempfile
        from private_research import FIELDS as RESEARCH_FIELDS

        spec = importlib.util.spec_from_file_location(
            "snapshot_builder", Path(__file__).with_name("build-commercial-dataset.py"))
        builder = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(builder)

        with tempfile.TemporaryDirectory() as tm:
            tmp = Path(tm)
            root = tmp / "repo"
            (root / "data").mkdir(parents=True)
            archive = root / "data" / "ai-tools-pricing-2026.csv"
            with archive.open("w", newline="") as f:
                csv.writer(f).writerow(builder.ARCHIVE_FIELDS[1:])

            def profiles(items):
                cat = {"groups": [{"id": "marketing", "label": "Marketing",
                    "categories": [{"id": "content-copywriting", "label": "Content",
                                    "path": "/tools/content/", "primaryProfiles": list(items)}]}]}
                (root / "data" / "category-taxonomy.json").write_text(json.dumps(cat))
                for pid, (price, source_date) in items.items():
                    canonical = "https://sellbetterai.com/tools/content/" + pid + "/"
                    vendor = "https://example.com/" + pid
                    schema = {"@type": "SoftwareApplication", "name": pid, "url": vendor,
                              "offers": {"@type": "Offer", "name": "Pro", "price": str(price),
                                         "priceCurrency": "USD", "url": vendor + "/pricing"}}
                    folder = root / "tools" / "content" / pid
                    folder.mkdir(parents=True, exist_ok=True)
                    checked = "USD pricing checked " + source_date if source_date else "USD pricing"
                    (folder / "index.html").write_text(
                        f'<link rel="canonical" href="{canonical}">'
                        f'<script type="application/ld+json">{json.dumps(schema)}</script>'
                        f'<section id="pricing"><p class="profile-section-intro">{checked}</p>'
                        f'<a href="{vendor}/pricing">Official pricing</a>'
                        f'<article class="profile-price-card"><h4>Pro</h4>'
                        f'<div class="profile-price"><strong>${price}</strong><span>per month</span></div>'
                        '</article></section>')

            research = tmp / "research.json"
            api = dict.fromkeys(RESEARCH_FIELDS, "")
            api.update(product_id="alpha", kind="api", checked_date="2026-12-18",
                       source_url="https://example.com/docs", status="documented",
                       endpoint_url="https://example.com/api", authentication="API key")
            research.write_text(json.dumps([api]))
            profiles({"alpha": (20, "December 18, 2026")})
            first = tmp / "first"
            builder.run(root, first, "first", private_research=research)
            first_history = json.loads((first / "price-history.json").read_text())
            first_schema = next(r for r in first_history if r["evidence_type"] == "profile_schema_offer")
            self.assertEqual(first_schema["source_check_date"], "2026-12-18")

            # Repeat the exact snapshot (including the corrected schema date).
            repeat = tmp / "repeat"
            builder.run(root, repeat, "repeat", first / "price-history.json", research)
            self.assertEqual(json.loads((repeat / "price-history.json").read_text()), first_history)

            # Change alpha's price and publish a new product without a source-check date.
            profiles({"alpha": (30, "December 19, 2026"), "beta": (15, "")})
            later = tmp / "later"
            builder.run(root, later, "later", repeat / "price-history.json", research)
            history = json.loads((later / "price-history.json").read_text())
            self.assertEqual(len(history), 6)
            self.assertTrue({r["observation_id"] for r in first_history} <=
                            {r["observation_id"] for r in history})
            self.assertEqual({r["source_check_date"] for r in history if r["product_id"] == "beta"}, {""})
            self.assertEqual({r["price_as_listed"] for r in history
                              if r["product_id"] == "alpha" and r["evidence_type"] == "profile_schema_offer"},
                             {"20", "30"})
            products = json.loads((later / "products.json").read_text())
            self.assertEqual({p["product_id"] for p in products}, {"alpha", "beta"})
            self.assertEqual(next(p for p in products if p["product_id"] == "alpha")["api_endpoint_url"],
                             "https://example.com/api")
            self.assertEqual(json.loads((later / "private-provider-research.json").read_text()), [api])

if __name__ == "__main__":
    unittest.main()
