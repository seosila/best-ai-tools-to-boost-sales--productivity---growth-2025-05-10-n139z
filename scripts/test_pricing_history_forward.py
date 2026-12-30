import datetime as dt
import unittest
from pricing_history_forward import FIELDS, build

START=dt.date(2026,12,31)
TODAY=dt.date(2027,3,1)
def item(date, amount="29", **changes):
    row=dict.fromkeys(FIELDS,"not_disclosed")
    row.update(product_id="demo",product_name="Demo",category="Software",official_url="https://example.com",plan_name="Pro",pricing_model="subscription",price_status="published",currency="USD",price_amount=amount,price_unit="account",billing_frequency="monthly",commitment_period="not_disclosed",tax_status="excluded",market_region="not_disclosed",observation_month=date[:7],verified_date=date,pricing_source_url="https://example.com/pricing")
    row.update(changes)
    return {"approval":"approved","evidence_ref":"private-reviewed-source","row":row}
class HistoryTest(unittest.TestCase):
    def test_monthly_unchanged_and_change(self):
        a,b,c=item("2026-12-31"),item("2027-01-31"),item("2027-02-28","39")
        x=build([a,b,c,a],START,TODAY)
        self.assertEqual(x["counts"],{"observations":3,"current":1,"changes":1,"months":3})
        self.assertEqual(x["changes"][0]["previous"]["verified_date"],"2027-01-31")
        self.assertEqual(x["current"][0]["price_amount"],"39")
    def test_prior_evidence_and_future_rejected(self):
        for date in ("2026-12-30","2027-03-02"):
            with self.assertRaises(ValueError):build([item(date)],START,TODAY)
    def test_currency_and_unreviewed_rejected(self):
        a=item("2026-12-31",currency="GBP")
        with self.assertRaises(ValueError):build([a],START,TODAY)
        a["currency_exception_reason"]="Only original GBP published"
        self.assertEqual(build([a],START,TODAY)["counts"]["current"],1)
        a["approval"]="pending"
        with self.assertRaises(ValueError):build([a],START,TODAY)
    def test_conflict(self):
        with self.assertRaises(ValueError):build([item("2026-12-31"),item("2026-12-31","39")],START,TODAY)
    def test_tax_scope_separate(self):
        x=build([item("2026-12-31"),item("2026-12-31","35",tax_status="included")],START,TODAY)
        self.assertEqual(x["counts"]["current"],2)
    def test_no_data_is_not_a_price(self):
        self.assertEqual(build([],START,TODAY)["counts"]["observations"],0)
