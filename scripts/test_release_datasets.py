import datetime as dt
import unittest
from release_datasets import approvals,classify,digest,csv_bytes,release_projection,DIRECTORY_RELEASE_FIELDS

class RightsGate(unittest.TestCase):
    def setUp(self):
        self.name="ai-tools-directory"
        self.row={"product_id":"demo","product_name":"Example"}
        self.record={"dataset":self.name,"row_id":"demo","status":"approved","row_sha256":digest(self.row),"scope":"commercial_redistribution","reviewer":"test","basis":"synthetic test","evidence_ref":"test-only","reviewed_on":"2026-01-01"}
        self.today=dt.date(2026,12,27)
    def decisions(self,record):
        return approvals({"schema_version":1,"approvals":[record]})
    def test_no_approval(self):
        self.assertEqual(classify(self.name,self.row,{},self.today),"pending")
    def test_exact_approval(self):
        self.assertEqual(classify(self.name,self.row,self.decisions(self.record),self.today),"approved")
    def test_changed_row(self):
        self.assertEqual(classify(self.name,{**self.row,"product_name":"Changed"},self.decisions(self.record),self.today),"changed_requires_review")
    def test_wrong_scope(self):
        with self.assertRaises(ValueError):self.decisions({**self.record,"scope":"monitoring"})
    def test_empty_evidence(self):
        with self.assertRaises(ValueError):self.decisions({**self.record,"evidence_ref":""})
    def test_expired(self):
        self.assertEqual(classify(self.name,self.row,self.decisions({**self.record,"expires_on":"2026-01-02"}),self.today),"expired")
    def test_csv_escape(self):
        self.assertIn(b"'=1+1",csv_bytes(["value"],[{"value":"=1+1"}]))
    def test_duplicate_decision(self):
        with self.assertRaises(ValueError):approvals({"schema_version":1,"approvals":[self.record,self.record]})

    def test_directory_projection_excludes_vendor_derived_fields(self):
        row={k:"example" for k in DIRECTORY_RELEASE_FIELDS}
        row.update(trial_status="unknown",price_as_listed="restricted",pricing_source_url="private")
        fields,projected=release_projection("ai-tools-directory",list(row),row)
        self.assertEqual(fields,list(DIRECTORY_RELEASE_FIELDS))
        self.assertEqual(set(projected),set(DIRECTORY_RELEASE_FIELDS))
        self.assertNotIn("trial_status",projected)
        self.assertNotIn("pricing_source_url",projected)

    def test_marketing_projection_excludes_vendor_derived_fields(self):
        row={k:"example" for k in DIRECTORY_RELEASE_FIELDS}
        row.update(trial_status="unknown",pricing_source_url="private")
        fields,projected=release_projection("ai-marketing-tools",list(row),row)
        self.assertEqual(fields,list(DIRECTORY_RELEASE_FIELDS))
        self.assertEqual(set(projected),set(DIRECTORY_RELEASE_FIELDS))
        self.assertNotIn("pricing_source_url",projected)
