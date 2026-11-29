#!/usr/bin/env python3
"""Offline, tenant-scoped conversion. NEVER an accounting import or OCR substitute."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import sys

EXT = {".pdf",".docx",".xlsx",".xls",".pptx",".csv",".txt",".md",".html",".htm",".json",".xml"}
TENANT = re.compile(r"^[a-z0-9][a-z0-9_-]{0,62}$")
LIMIT = 12 * 1024 * 1024

class IntakeError(ValueError):
    pass

def convert(workspace, tenant, filename):
    if not TENANT.fullmatch(tenant) or not filename or Path(filename).name != filename or "\\" in filename:
        raise IntakeError("Invalid tenant or basename")
    root_arg = Path(workspace)
    if root_arg.is_symlink():
        raise IntakeError("Symlink workspace")
    root = root_arg.resolve(strict=True)
    tenant_dir = root / tenant
    inbox = tenant_dir / "inbox"
    outbox = tenant_dir / "outbox"
    if tenant_dir.is_symlink() or inbox.is_symlink() or not inbox.is_dir():
        raise IntakeError("Tenant inbox missing or symlinked")
    if inbox.resolve() != root / tenant / "inbox":
        raise IntakeError("Unsafe inbox")
    source = inbox / filename
    if source.is_symlink() or not source.is_file() or source.resolve().parent != inbox.resolve():
        raise IntakeError("Unsafe source")
    extension = source.suffix.lower()
    if extension not in EXT:
        raise IntakeError("Unsupported format; existing image OCR remains responsible")
    size = source.stat().st_size
    if size == 0 or size > LIMIT:
        raise IntakeError("Empty or oversized file")
    data = source.read_bytes()
    if len(data) > LIMIT:
        raise IntakeError("Oversized input")
    if extension == ".pdf" and not data.startswith(b"%PDF-"):
        raise IntakeError("Invalid PDF signature")
    if extension in {".docx",".xlsx",".pptx"} and not data.startswith(b"PK"):
        raise IntakeError("Invalid Office signature")
    if outbox.is_symlink() or (outbox.exists() and not outbox.is_dir()):
        raise IntakeError("Unsafe output folder")
    outbox.mkdir(mode=0o700, exist_ok=True)
    digest = hashlib.sha256(data).hexdigest()
    markdown_file = outbox / (digest + ".md")
    metadata_file = outbox / (digest + ".json")
    if markdown_file.exists() or metadata_file.exists():
        if markdown_file.is_symlink() or metadata_file.is_symlink() or not markdown_file.is_file() or not metadata_file.is_file():
            raise IntakeError("Incomplete or unsafe duplicate output")
        value = json.loads(metadata_file.read_text(encoding="utf-8"))
        if value.get("tenant") != tenant or value.get("source_sha256") != digest:
            raise IntakeError("Inconsistent duplicate output")
        return {**value, "duplicate": True}
    # Local bytes only: no URL, plugins, LLM client, paid API, or alternate OCR.
    from markitdown import MarkItDown
    result = MarkItDown(enable_plugins=False).convert_stream(io.BytesIO(data), file_extension=extension)
    markdown = str(result.markdown or "")
    payload = markdown.encode("utf-8")
    if len(payload) > 2 * 1024 * 1024:
        raise IntakeError("Output too large")
    metadata = {
        "schema_version": 1, "tenant": tenant,
        "source_sha256": digest, "format": extension,
        "markdown_bytes": len(payload),
        "markdown_table_lines": sum(line.count("|") >= 2 for line in markdown.splitlines()),
        "needs_review": True,
        "review_reasons": ["validate_original_amounts_tables_and_business"],
        "import_allowed": False, "duplicate": False,
    }
    if extension == ".pdf" and len(markdown.strip()) < 30:
        metadata["review_reasons"].append("no_readable_text_keep_existing_ocr_route")
    # Exclusive writes with private Unix file permissions; no plaintext in metadata.
    fd = os.open(markdown_file, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(payload)
        fd = os.open(metadata_file, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        with os.fdopen(fd, "wb") as stream:
            stream.write((json.dumps(metadata, sort_keys=True) + "\n").encode())
    except BaseException:
        markdown_file.unlink(missing_ok=True)
        raise
    return metadata

def main(argv=None):
    parser = argparse.ArgumentParser(description="Review-only offline document converter")
    parser.add_argument("--workspace", required=True)
    parser.add_argument("--tenant", required=True)
    parser.add_argument("--input", required=True, help="Tenant inbox basename, not URL")
    args = parser.parse_args(argv)
    try:
        print(json.dumps(convert(args.workspace, args.tenant, args.input)))
        return 0
    except (IntakeError, OSError, ImportError, ValueError):
        print('{"ok":false,"error":"conversion_rejected"}', file=sys.stderr)
        return 1

if __name__ == "__main__":
    sys.exit(main())
