import unittest
from pricing_companion import is_free, approved, digest
class CompanionTests(unittest.TestCase):
    def test_free_is_not_quote(self):
        self.assertTrue(is_free({'price_kind':'free_or_zero_as_listed','plan_name':'Free','price_as_listed':'$0'}))
        self.assertFalse(is_free({'price_kind':'quote_or_contact','plan_name':'Enterprise','price_as_listed':'Quote'}))
    def test_exact_row_and_directory_gate(self):
        r={'fact_id':'a','product_id':'p','source_url':'https://example.com/pricing','checked_on':'2020-01-01','kind':'timed_trial'}
        a={'fact_id':'a','status':'approved','scope':'commercial_redistribution','row_sha256':digest(r),'evidence_ref':'x','reviewer':'r','basis':'b'}
        reg={'schema_version':1,'approvals':[a]}
        self.assertEqual(approved([r],reg,{'p'}),[r])
        self.assertEqual(approved([dict(r,kind='changed')],reg,{'p'}),[])
        self.assertEqual(approved([r],reg,set()),[])
    def test_missing_approval(self):
        self.assertEqual(approved([],{'schema_version':1,'approvals':[]},set()),[])
