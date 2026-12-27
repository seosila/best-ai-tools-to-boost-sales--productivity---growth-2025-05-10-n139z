import datetime as dt
import unittest
from release_datasets import approvals,classify,digest,csv_bytes,release_projection,DIRECTORY_RELEASE_FIELDS,PRICE_RELEASE_FIELDS,price_release_eligible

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

    def test_price_projection_and_quality_gate(self):
        row={"observation_id":"id","product_id":"demo","plan_name":"Basic","amount":"10","currency":"USD","billing_period":"month","price_kind":"listed_amount","source_check_date":"2026-12-19","first_collected_date":"2026-12-27","evidence_type":"profile_price_card","source_url":"https://example.com/pricing","profile_url":"https://directory.example/demo","price_as_listed":"private original text"}
        fields,projected=release_projection("ai-software-pricing",list(row),row)
        self.assertEqual(fields,list(PRICE_RELEASE_FIELDS))
        self.assertNotIn("price_as_listed",projected)
        self.assertTrue(price_release_eligible(projected,self.today))
        self.assertEqual(classify("ai-software-pricing",{**projected,"currency":None},{},self.today),"data_quality_hold")
        self.assertEqual(classify("ai-software-pricing",{**projected,"evidence_type":"profile_schema_offer"},{},self.today),"data_quality_hold")
        self.assertEqual(classify("ai-software-pricing",{**projected,"source_check_date":None},{},self.today),"data_quality_hold")
        self.assertEqual(classify("ai-software-pricing",projected,{},self.today),"pending")


    def test_public_factual_price_policy(self):
        from release_datasets import price_fact_policy, PRICE_FACT_POLICY
        policy={"id":PRICE_FACT_POLICY,"scope":"commercial_redistribution","enabled":True,"reviewed_on":"2026-12-27","evidence_ref":"private-owner-approval"}
        self.assertTrue(price_fact_policy({"pricing_fact_policy":policy},self.today))
        self.assertFalse(price_fact_policy({},self.today))
        with self.assertRaises(ValueError):
            price_fact_policy({"pricing_fact_policy":{**policy,"evidence_ref":""}},self.today)
        row={"observation_id":"id","product_id":"demo","plan_name":"Basic","amount":"10","currency":"EUR","billing_period":"month","price_kind":"listed_amount","source_check_date":"2026-12-19","first_collected_date":"2026-12-27","evidence_type":"profile_price_card","source_url":"https://example.com/pricing","profile_url":"https://directory.example/demo"}
        name="ai-software-pricing"
        self.assertEqual(classify(name,row,{},self.today,True),"approved")
        self.assertEqual(classify(name,row,{},self.today,False),"pending")
        self.assertEqual(classify(name,row,{(name,"id"):{"status":"excluded"}},self.today,True),"excluded")
        self.assertEqual(classify(name,row,{(name,"id"):{"status":"pending"}},self.today,True),"pending")
        self.assertEqual(classify(name,{**row,"amount":"-1"},{},self.today,True),"data_quality_hold")
        self.assertEqual(classify(name,{**row,"source_url":"http://example.com"},{},self.today,True),"data_quality_hold")
        self.assertEqual(classify(name,{**row,"source_check_date":None},{},self.today,True),"data_quality_hold")
        self.assertEqual(classify(name,{**row,"price_kind":"free_or_zero_as_listed","amount":"0","currency":None,"billing_period":None},{},self.today,True),"approved")
        self.assertEqual(classify(name,{**row,"price_kind":"quote_or_contact","amount":None,"currency":None,"billing_period":None},{},self.today,True),"approved")
        self.assertEqual(classify(name,{**row,"price_kind":"quote_or_contact","amount":"0"},{},self.today,True),"data_quality_hold")
        self.assertEqual(classify(name,{**row,"price_kind":"free_or_zero_as_listed","amount":"0","evidence_type":"profile_schema_offer"},{},self.today,True),"data_quality_hold")
        self.assertEqual(classify(name,{**row,"price_kind":"complex_raw_price"},{},self.today,True),"data_quality_hold")
        self.assertEqual(classify(self.name,self.row,{},self.today,True),"pending")


    def test_automatic_published_catalog_policy(self):
        from release_datasets import catalog_fact_policy, CATALOG_FACT_POLICY, automatic_interface_projection
        policy={"id":CATALOG_FACT_POLICY,"scope":"commercial_redistribution","enabled":True,"reviewed_on":"2026-12-27","evidence_ref":"private-owner-approval"}
        self.assertTrue(catalog_fact_policy({"catalog_fact_policy":policy},self.today))
        self.assertFalse(catalog_fact_policy({},self.today))
        p={"product_id":"demo","product_name":"Example","category_id":"seo","category_name":"SEO","group":"Marketing","group_id":"marketing","official_url":"https://example.com","profile_url":"https://sellbetterai.com/tools/seo-ai-tools/demo/"}
        for name in ("ai-tools-directory","ai-marketing-tools"):
            self.assertEqual(classify(name,p,{},self.today,catalog_policy=True),"approved")
            self.assertEqual(classify(name,p,{},self.today,catalog_policy=False),"pending")
            self.assertEqual(classify(name,{**p,"profile_url":"https://other.example/tools/demo/"},{},self.today,catalog_policy=True),"data_quality_hold")
            self.assertEqual(classify(name,p,{(name,"demo"):{"status":"excluded"}},self.today,catalog_policy=True),"excluded")
            self.assertEqual(classify(name,p,{(name,"demo"):{"status":"pending"}},self.today,catalog_policy=True),"pending")
            self.assertEqual(classify(name,p,{(name,"demo"):{"status":"approved","row_sha256":"old","expires_on":"2026-01-01"}},self.today,catalog_policy=True),"expired")
            self.assertEqual(classify(name,p,{(name,"demo"):{"status":"approved","row_sha256":"old"}},self.today,catalog_policy=True),"approved")
        name="ai-tools-api-mcp"
        r={"product_id":"demo","kind":"mcp","status":"documented","checked_date":"2026-12-27","source_url":"https://example.com/docs","authentication":"API key","transport":"HTTP","endpoint_url":"https://example.com/mcp","rate_limits":None,"access_pricing":None,"notes":"Private notes"}
        auto=automatic_interface_projection(r)
        self.assertIsNone(auto["notes"])
        self.assertEqual(auto["endpoint_url"],r["endpoint_url"])
        self.assertIsNone(automatic_interface_projection({**r,"endpoint_url":"https://example.com/mcp?token=secret"})["endpoint_url"])
        self.assertEqual(classify(name,auto,{},self.today,catalog_policy=True),"approved")
        self.assertEqual(classify(name,{**auto,"checked_date":None},{},self.today,catalog_policy=True),"data_quality_hold")
        self.assertEqual(classify(name,auto,{(name,"demo:mcp"):{"status":"excluded"}},self.today,catalog_policy=True),"excluded")

    def test_interface_status_and_projection(self):
        from release_datasets import FIELDS, interface_release_eligible
        name="ai-tools-api-mcp"
        fields=FIELDS[name][1].split()
        row={k:None for k in fields}
        row.update(product_id="demo",kind="mcp",status="needs_review",checked_date="2026-12-27",source_url="https://example.com",authentication="reported token",endpoint_url="https://example.com/mcp",rate_limits="unconfirmed",notes="Vendor claim unverified.")
        _,projected=release_projection(name,fields,row)
        self.assertIsNone(projected["endpoint_url"])
        self.assertIsNone(projected["authentication"])
        self.assertIsNone(projected["rate_limits"])
        self.assertEqual(projected["status"],"needs_review")
        self.assertTrue(interface_release_eligible(projected,self.today))
        self.assertFalse(interface_release_eligible({**projected,"source_url":None},self.today))
        self.assertEqual(classify(name,{**projected,"status":"invented"},{},self.today),"data_quality_hold")
        _,documented=release_projection(name,fields,{**row,"status":"documented"})
        self.assertEqual(documented["endpoint_url"],row["endpoint_url"])
