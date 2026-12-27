import unittest
from urllib.parse import urlsplit
from monitor_pricing import run, fingerprint
from private_research import merge_research, FIELDS
class Monitor(unittest.TestCase):
    def test_signal(self):
        a,_=fingerprint("<script>99</script><p>Pro $29/month</p>")
        b,_=fingerprint("<script>123</script><p>Pro $29/month</p>")
        c,_=fingerprint("<p>Pro $39/month</p>")
        self.assertEqual(a,b);self.assertNotEqual(a,c)
    def test_skip_unapproved(self):
        def fail(url):raise AssertionError("must not fetch")
        _,rows=run([{"product_id":"x","source_url":"https://example.com/pricing"}],{},"today",fail,urlsplit,0)
        self.assertEqual(rows[0]["status"],"pending_source_review")
    def test_robots(self):
        src=[{"product_id":"x","source_url":"https://example.com/pricing","automated_check_approved":True,"terms_review_date":"2026-12-27"}]
        def fetch(url):
            self.assertTrue(url.endswith("robots.txt"));return "User-agent: *\nDisallow: /pricing"
        _,rows=run(src,{},"today",fetch,urlsplit,0)
        self.assertEqual(rows[0]["status"],"robots_disallowed")
    def test_change_candidate(self):
        src=[{"product_id":"x","source_url":"https://example.com/pricing","automated_check_approved":True,"terms_review_date":"2026-12-27"}]
        def first(u):return "User-agent: *\nAllow: /" if u.endswith("robots.txt") else "<p>Pro $29/month</p>"
        def second(u):return first(u).replace("$29","$39")
        old,rows=run(src,{},"today",first,urlsplit,0)
        self.assertEqual(rows[0]["status"],"baseline_signal")
        new,rows=run(src,old,"tomorrow",second,urlsplit,0)
        self.assertEqual(rows[0]["status"],"change_candidate")
        _,rows=run(src,new,"later",second,urlsplit,0)
        self.assertEqual(rows[0]["status"],"same_signal");self.assertTrue(rows[0]["review_pending"])
    def test_unchanged_verified_price(self):
        def r(d,p):return dict(dict.fromkeys(FIELDS,""),product_id="x",kind="price",status="documented",plan_name="Pro",billing_label="monthly",currency="USD",checked_date=d,price_raw=p)
        _,latest,changes=merge_research([{"product_id":"x"}],[r("2026-12-01","$29"),r("2026-12-08","$29"),r("2026-12-15","$39")])
        self.assertEqual(len(changes),2);self.assertEqual(latest[0]["price_raw"],"$39")
if __name__=="__main__":unittest.main()
