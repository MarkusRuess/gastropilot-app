"""Synthetic files only. Tests the real installed Microsoft MarkItDown package."""
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("document_worker", HERE / "worker.py")
worker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(worker)

def pdf(text):
    stream = f"BT /F1 14 Tf 50 750 Td ({text}) Tj ET".encode("ascii")
    objects = [
      b"<< /Type /Catalog /Pages 2 0 R >>",
      b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
      b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
    ]
    b = io.BytesIO()
    b.write(b"%PDF-1.4\n")
    offsets = []
    for n, obj in enumerate(objects,1):
        offsets.append(b.tell())
        b.write(f"{n} 0 obj\n".encode()+obj+b"\nendobj\n")
    xref = b.tell()
    b.write(f"xref\n0 {len(objects)+1}\n0000000000 65535 f \n".encode())
    for i in offsets:
        b.write(f"{i:010d} 00000 n \n".encode())
    b.write(f"trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    return b.getvalue()

def docx():
    b=io.BytesIO()
    with zipfile.ZipFile(b,"w") as z:
        z.writestr("[Content_Types].xml","<Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Default Extension='xml' ContentType='application/xml'/><Override PartName='/word/document.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'/></Types>")
        z.writestr("_rels/.rels","<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument' Target='word/document.xml'/></Relationships>")
        z.writestr("word/document.xml","<w:document xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'><w:body><w:p><w:r><w:t>SyntheticWordDocument</w:t></w:r></w:p></w:body></w:document>")
    return b.getvalue()

def xlsx():
    from openpyxl import Workbook
    b=io.BytesIO()
    book=Workbook()
    book.active.append(["label","value"])
    book.active.append(["SyntheticExcel",12.34])
    book.save(b)
    return b.getvalue()

class TestWorker(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        for tenant in ("judith","friedrich","customer-3"):
            (self.root/tenant/"inbox").mkdir(parents=True)
    def write(self,tenant,name,data):
        (self.root/tenant/"inbox"/name).write_bytes(data)
    def test_real_conversion_and_repeat_for_multiple_tenants(self):
        samples=[
            ("judith","statement.csv",b"item,amount\nSyntheticCSV,12.34\n","SyntheticCSV"),
            ("friedrich","report.pdf",pdf("SyntheticPDFReceipt 2026"),"SyntheticPDFReceipt"),
            ("customer-3","document.docx",docx(),"SyntheticWordDocument"),
            ("judith","table.xlsx",xlsx(),"SyntheticExcel"),
        ]
        for tenant,name,data,expected in samples:
            with self.subTest(tenant=tenant,name=name):
                self.write(tenant,name,data)
                result=worker.convert(self.root,tenant,name)
                self.assertEqual(result["tenant"],tenant)
                self.assertTrue(result["needs_review"])
                self.assertFalse(result["import_allowed"])
                self.assertNotIn(expected,json.dumps(result))
                output=self.root/tenant/"outbox"/(result["source_sha256"]+".md")
                self.assertIn(expected,output.read_text(encoding="utf-8"))
                self.assertTrue(worker.convert(self.root,tenant,name)["duplicate"])
    def test_shared_cli_reuses_converter(self):
        self.write("friedrich","cli.csv",b"label,value\nSyntheticCLI,19.90\n")
        cli = HERE.parent / "cli-anything" / "enterprise_cli.py"
        p = subprocess.run([sys.executable, str(cli), "--json", "document",
                            "--workspace", str(self.root), "--tenant", "friedrich",
                            "--input", "cli.csv"], capture_output=True, text=True, check=True)
        self.assertFalse(json.loads(p.stdout)["import_allowed"])
        self.assertIn("duplicate", json.loads(p.stdout))

    def test_security_and_ocr_fallback(self):
        self.write("judith","secret.csv",b"secret,amount\nJudithPrivate,123\n")
        for t,n in (("friedrich","../judith/inbox/secret.csv"),("../judith","secret.csv"),("judith","../../etc/passwd")):
            with self.assertRaises(worker.IntakeError):
                worker.convert(self.root,t,n)
        (self.root/"friedrich"/"inbox"/"secret.csv").symlink_to(self.root/"judith"/"inbox"/"secret.csv")
        with self.assertRaises(worker.IntakeError):
            worker.convert(self.root,"friedrich","secret.csv")
        self.write("judith","photo.jpg",b"fake photo")
        with self.assertRaises(worker.IntakeError):
            worker.convert(self.root,"judith","photo.jpg")
        self.write("judith","fake.pdf",b"fake PDF")
        with self.assertRaises(worker.IntakeError):
            worker.convert(self.root,"judith","fake.pdf")
        self.write("friedrich","scan.pdf",pdf(""))
        out=worker.convert(self.root,"friedrich","scan.pdf")
        self.assertIn("no_readable_text_keep_existing_ocr_route",out["review_reasons"])
    def test_command_line_and_no_booking(self):
        self.write("friedrich","test.csv",b"label,value\nOnlySynthetic,55\n")
        p=subprocess.run([sys.executable,str(HERE/"worker.py"),"--workspace",str(self.root),
                          "--tenant","friedrich","--input","test.csv"],
                         check=True,capture_output=True,text=True)
        self.assertFalse(json.loads(p.stdout)["import_allowed"])
        self.assertEqual(list((self.root/"friedrich"/"outbox").glob("*.json")).__len__(),1)

if __name__=="__main__":
    unittest.main()
