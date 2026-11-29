import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import unittest

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("composio_policy", HERE/"policy.py")
policy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(policy)

class ComposioPolicyTests(unittest.TestCase):
    def request(self, tenant="judith", authenticated_tenant="judith", toolkit="instagram", action="list_posts", **extra):
        return dict(tenant=tenant, authenticated_tenant=authenticated_tenant,
                    toolkit=toolkit, action=action, **extra)
    def test_isolation_and_disallow_untrusted_actor(self):
        for other in ("friedrich", "futurecustomer", "", "Judith", "../../friedrich"):
            with self.subTest(other=other), self.assertRaises(policy.PolicyError):
                policy.approve(self.request(authenticated_tenant=other))
    def test_direct_mcp_precedence(self):
        for toolkit in policy.DIRECT_MCP:
            with self.subTest(toolkit=toolkit):
                result=policy.approve(self.request(toolkit=toolkit,action="read_profile"))
                self.assertEqual(result["decision"],"use_existing_mcp")
                self.assertFalse(result["approved_for_network"])
    def test_allowlisted_connectors_never_send_data_without_external_checks(self):
        for tenant in ("judith","friedrich","future-customer"):
            for toolkit in policy.TOOLKITS:
                with self.subTest(tenant=tenant, toolkit=toolkit):
                    result=policy.approve(self.request(tenant=tenant,authenticated_tenant=tenant,toolkit=toolkit))
                    self.assertEqual(result["decision"],"awaiting_oauth_dpa_budget_guard")
                    self.assertFalse(result["approved_for_network"])
    def test_secrets_and_unsupported_tools_fail_closed(self):
        for extra in (dict(api_key="synthetic-secret"),dict(token="synthetic-token"),dict(payload={"email":"synthetic@example.test"})):
            with self.assertRaises(policy.PolicyError):
                policy.approve(self.request(**extra))
        for toolkit,action in (("payroll","read_metrics"),("gmail","delete_messages"),("instagram","publish_post")):
            with self.assertRaises(policy.PolicyError):
                policy.approve(self.request(toolkit=toolkit,action=action))
    def test_write_needs_explicit_approval(self):
        for action in policy.WRITE:
            result=policy.approve(self.request(action=action))
            self.assertEqual(result["decision"],"needs_explicit_publish_approval")
            self.assertFalse(result["approved_for_network"])
    def test_identity_namespace_is_per_tenant(self):
        self.assertNotEqual(policy.identity_key("judith","test_account"), policy.identity_key("friedrich","test_account"))
        self.assertEqual(policy.identity_key("judith","test_account"),policy.identity_key("judith","test_account"))
        with self.assertRaises(policy.PolicyError):
            policy.identity_key("../judith", "test_account")
    def test_cli_selfcheck_and_rejection(self):
        p=subprocess.run([sys.executable,str(HERE/"policy.py"),"--check"],capture_output=True,text=True)
        self.assertEqual(p.returncode,0,p.stderr)
        self.assertTrue(json.loads(p.stdout)["passed"])
        request=json.dumps(self.request(authenticated_tenant="friedrich"))
        p=subprocess.run([sys.executable,str(HERE/"policy.py"),"--request",request],capture_output=True,text=True)
        self.assertEqual(p.returncode,2)
        self.assertFalse(json.loads(p.stdout)["approved_for_network"])

if __name__=="__main__":
    unittest.main()
