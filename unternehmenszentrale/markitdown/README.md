# Microsoft MarkItDown: kostenfreier gemeinsamer Offline-Adapter

Originalprojekt: https://github.com/microsoft/markitdown · MIT-Lizenz · Python 3.10–3.14.
Installationsversion in `requirements.txt` festgelegt. `lxml==6.1.3` behebt den im CI real nachgewiesenen DOCX-Konvertierungsfehler mit lxml 6.2.0.

## Installation (nur auf autorisiertem, isoliertem Python-Host)
```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r unternehmenszentrale/markitdown/requirements.txt
```

## Nutzung für bestehende und künftige Kunden
Vorher muss der aufrufende, **authentifizierte Dienst** den Tenant aus einer geprüften Betriebsmitgliedschaft ableiten, nicht aus ungeprüften Nutzereingaben. Unterschiedliche Unternehmen benötigen getrennte Betriebskonten und Speicherberechtigungen.

```bash
mkdir -p /private/documents/judith/inbox /private/documents/friedrich/inbox
# Eine bereits autorisiert abgelegte PDF-Datei in /private/documents/judith/inbox:
.venv/bin/python unternehmenszentrale/markitdown/worker.py --workspace /private/documents --tenant judith --input rechnung.pdf
```

Derselbe Python-Adapter gilt für `friedrich`, `judith-ai`, `gastropilot` oder künftige Kundenslugs. Formate: PDF, DOCX, XLSX/XLS, PPTX, CSV, TXT/MD, HTML, JSON, XML. Ausgang: Markdown und JSON im **nur für diesen Tenant zugänglichen** Outbox-Ordner. SHA-256 ermöglicht idempotente Konvertierung pro Tenant. Es werden weder Originale noch Inhalte in GitHub/CI hochgeladen.

**Keine automatischen Datenbankimporte:** `needs_review=true`, `import_allowed=false`; alle Tabellen, Beträge, Steuergruppen und Rechnungsnummern gegen den Beleg und vorhandene Buchungsregeln verifizieren. Bereits vorhandene lokale Bank-PDF-Verarbeitung, Supabase-Rechnungs-RPC, OCR-Bildverarbeitung und Dublettensperren bleiben unverändert. Gescannten PDFs mit kaum extrahierbarem Text wird `no_readable_text_keep_existing_ocr_route` zugewiesen. MarkItDown nutzt weder externe Web-Anfragen noch kostenpflichtige KI oder Plugins.

MarkItDown ist **Python**, nicht in den bestehenden Supabase-Deno-Funktionen oder Browsern ausführbar. Produktive Anbindung benötigt zusätzlich einen autorisierten, erreichbaren Python-Worker; Code und CI allein beweisen keine Live-Verfügbarkeit. Keine Kundendokumente auf öffentlichen GitHub-Runnern verarbeiten.

## Tests
```bash
python3 -m unittest discover -s unternehmenszentrale/markitdown -p 'test_*.py' -v
```
Der Workflow `.github/workflows/qa-markitdown.yml` installiert MarkItDown in GitHub Actions und prüft ausschließlich synthetische PDF-, Excel-, Word- und CSV-Testdateien sowie Tenant-Trennung, Dateihash und OCR-Fallback. Tests sind kein Ersatz für getrennte Nutzerkonten und die Abnahme echter Belege.