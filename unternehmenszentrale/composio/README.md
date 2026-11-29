# Composio – zentrale Ergänzung nur bei fehlender MCP-Schnittstelle

**Stand 29.11.2026 · Vorprüfung zu [Issue #239](https://github.com/MarkusRuess/gastropilot-app/issues/239)**

- Upstream [ComposioHQ/composio](https://github.com/ComposioHQ/composio), Quellcode MIT, SDKs für TypeScript (Node 22+) und Python (3.11+).
- Upstream-API-SDK verlangt einen Composio-API-Schlüssel; ein lokal installierter SDK-Klient allein ist **keine aktive Schnittstelle** und macht keine OAuth-Verbindung.
- Das Composio Free-Angebot ist laut [Plattformpreisen](https://composio.dev/pricing/platform) begrenzt; **nicht alle Aktionen sind kostenfrei**. Premium-/Instant-Tools können separat kostenpflichtig sein. Keine automatischen Provider-Aufrufe bis feste Freigaben, Preisprüfung, kein kostenpflichtiger Tarif und technische Ausgabensperre nachgewiesen sind.
- [Datenschutz-/Sicherheitsinformation](https://docs.composio.dev/docs/security/vendor-security-review) und [DPA](https://composio.dev/legal/dpa): Ohne nachgewiesene Annahme der DPA, Betreiber-/Regionenprüfung und Betriebsfreigaben keine echten Kunden-/Personal-/Maildaten und keine OAuth-Verbindung über Composio.

## Wiederverwendung
Vor jeder Neuverbindung prüfen, ob GitHub, Supabase, WordPress, Hostinger oder Windsor.ai bereits per MCP bereitstehen. Für fehlende Schnittstellen ist `policy.py` der **lokale, in Python-Standardbibliothek ausführbare Sicherheitsvertrag**, der Mandantenzuordnung, erlaubte Integrationen, den Vorrang vorhandener MCP und strikte Sperren prüft.

```bash
python3 unternehmenszentrale/composio/policy.py --check
python3 -m unittest discover -s unternehmenszentrale/composio -p 'test_*.py' -v
```

Der Vertrag enthält derzeit **keinen Netzwerkaufruf und keine Composio-SDK-Installation**. Er bewahrt die Nulleuro-Sperre: Alle Composio-Aufrufe bleiben deaktiviert. Er kann in GastroPilot, Judith AI, Friedrich, GastroPilot Social und künftigen Kundenprojekten mit getrenntem `tenant` genutzt werden. Der `authenticated_tenant` darf ausschließlich aus einer serverseitig nachgeprüften Anmeldung/Betriebsmitgliedschaft stammen. Ein frei gesetzter Parameter ist keine Autorisierung.

## Für einen echten Anschluss zwingend nötig
1. Auf bereits autorisiertem Hosting-Backend installierbare SDK-Laufzeit (vorzugsweise bestehendes TypeScript/Node, nicht zusätzliches VPS), sicherer Secret-Speicher.
2. Composio-Zugang und API-Key (niemals im Repository oder im Browser), separate OAuth-Authorisierung **pro Betrieb/Benutzer**.
3. DPA und Drittland-/Verarbeitungsprüfung sowie Preis- und Kontotypverifikation; Premium-Tools und Paid-Overages verbieten, Konto ohne hinterlegte Zahlungsart.
4. Eine serverseitige, **atomare** und kostenfreie Aufruf-/Budgetgrenze sowie verbindliche Allowlists für Toolkits und Einzelaktionen; keine willkürlichen Tool- oder LLM-Operationen.
5. Mit Testkonten: Autorisierung, echte Unternehmenstrennung, Deduplizierung, Idempotenz, Berechtigungsentzug, Audit und Rücknahme testen, erst danach produktive Einbindung.
6. Aktive Veröffentlichungen, Mailversand, Kalenderbuchungen und externe Zusagen nur mit konkreter fachlicher Freigabe und Plattformberechtigung.

Der vorhandene `uz-cli` kann die Offline-Policy lokal prüfen. Sie ist **kein Beweis einer installierten SDK- oder Live-Integration**.

## Abgrenzung
Composio ersetzt keine bestehende direkte MCP-Verbindung; der Einsatz beschränkt sich auf nachweislich fehlende Funktionen. Social-Media-Konten, Gmail/Outlook oder Kalender werden nicht ohne OAuth verbunden. `policy.py` protokolliert oder überträgt keine sensiblen Inhalte.