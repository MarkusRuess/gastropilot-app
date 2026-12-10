import unittest
from unittest.mock import Mock, MagicMock, call
from friedrich_imap_readonly import probe, verify_store_readonly

class ProbeTests(unittest.TestCase):
    def mail(self):
        client = Mock()
        client.select.return_value = ("OK", [b"3"])
        client.response.side_effect = [(None,[b"122"]), (None,[b"51"])]
        client.uid.side_effect = [("OK", [b"29 50"]), ("OK", [(b"50", b"Subject: Test\r\n"), b")"])]
        return client
    def test_reads_header_without_marking_read(self):
        c = self.mail()
        self.assertEqual(verify_store_readonly(c), {"readonly": True, "message_seen": True})
        self.assertEqual(c.method_calls, [call.select("INBOX", readonly=True),
            call.response("UIDVALIDITY"),call.response("UIDNEXT"), call.uid("SEARCH",None,"UID","26:50"),
            call.uid("FETCH","50","(BODY.PEEK[HEADER.FIELDS (SUBJECT)])")])
    def test_wrong_business_never_connects(self):
        connect = Mock()
        with self.assertRaises(ValueError):
            probe("office@judithwalli.at", "fake", connect)
        connect.assert_not_called()
    def test_failed_select_does_not_read(self):
        c=self.mail()
        c.select.return_value=("NO", [None])
        with self.assertRaises(RuntimeError):
            verify_store_readonly(c)
        c.uid.assert_not_called()
    def test_connects_with_verified_tls(self):
        conn=MagicMock()
        conn.__enter__.return_value=self.mail()
        conn.__enter__.return_value.login.return_value=("OK",[])
        connect=Mock(return_value=conn)
        self.assertTrue(probe("office@dasfriedrich.at","fixture-only",connect)["readonly"])
        args, kwargs=connect.call_args
        self.assertEqual(args, ("ws29.inname.net",993))
        self.assertTrue(kwargs["ssl_context"].check_hostname)
        conn.__exit__.assert_called_once()
