# Gemeinsames Wissen für neue Projektchats

Stand: 27.11.2026. Dies ist ein **lesbarer Auszug** aus der geschützten Zentralen Wissensdatenbank, kein zweites führendes Register und keine automatische Synchronisierung. Bei Widersprüchen gilt der aktuellere, belegte Eintrag im [Space](https://chatgpt.com/space/page_80fd71ad87b48191b12685eb158edf16) beziehungsweise in `public.central_knowledge`. Wenn der Space im neuen Chat nicht erreichbar ist, diesen Auszug nutzen und die Zugriffslücke nennen. Keine Kunden-, Personal-, Bank-, Betriebszahlen- oder Zugangsdaten hier speichern.

## Verbindliche allgemeine Arbeitsregeln

| Regel | Projekt / Geltungsbereich | Quelle und Datum | Nachweisstatus |
|---|---|---|---|
| Judith und Friedrich bei Daten und Berechtigungen strikt trennen; nur bereinigte technische Regeln teilen. Für neue Kunden dieselbe Trennung verwenden. | Alle Projekte | Zentrale Wissensdatenbank, Geschäftsregel GR-01, 25.11.2026 | FREIGEGEBEN; getrennte echte Konten für Live-Abnahme noch offen |
| Bestehende produktive Links, Zugänge und Design erhalten. | Websites | Geschäftsregel GR-02, 25.11.2026 | FREIGEGEBEN als Nutzervorgabe; je Website prüfen |
| Bei technischen Website-Reparaturen keine Preise, Produkte, Bestellungen oder Zahlungen ändern; nur Originalfotos verwenden. | Websites | Geschäftsregel GR-03, 25.11.2026 | FREIGEGEBEN als Nutzervorgabe |
| Fehlende Preise als offen markieren statt erfinden. | Angebote und Verkauf | Geschäftsregel GR-04, 25.11.2026 | FREIGEGEBEN als Nutzervorgabe |
| Keine Budgeterhöhung und keine neuen kostenpflichtigen Dienste ohne Freigabe. | Alle Projekte | Geschäftsregel GR-05, 25.11.2026 | FREIGEGEBEN als Nutzervorgabe |

## Bereinigte, geprüfte Einträge aus der Datenbank

| Erkenntnis | Projekt | Quelle und Datum | Nachweisstatus / Grenze |
|---|---|---|---|
| **Betriebszugriff über Mitgliedschaft:** Betriebsbezogene Daten folgen der Mitgliedschaft in `business_members` über `private.is_business_member(business_id)`. | GastroPilot | Datenbankschema und RLS, 24.11.2026 | Quelle geprüft; Trennung mit zwei echten Betriebskonten noch offen |
| **Wissen erst nach Prüfung freigeben:** Allgemeines Wissen erst nach Bereinigung und Prüfung freigeben; personenbezogene Daten, Betriebszahlen und Geheimnisse bleiben im jeweiligen Bereich. | Unternehmenszentrale | Datenbankschema und Richtlinie, 24.11.2026 | Quelle geprüft |
| **Geldbeträge mit Dezimalkomma einlesen:** Die Funktion `number` liest `1.250,50 €` als `1250.5`. | GastroPilot | `unternehmenszentrale/learning.mjs`, `learning.test.mjs`, PR #211, 24.11.2026 | Synthetischer Funktionstest; keine allgemeine Live-Freigabe für alle Belege |
| **Einheiten nur innerhalb derselben Dimension umrechnen:** `unitPrice` rechnet kg zu g und weist kg zu l zurück. | GastroPilot | `unternehmenszentrale/learning.mjs`, `learning.test.mjs`, PR #211, 24.11.2026 | Synthetischer Funktionstest; keine Live-Abnahme aller Gebinde |
| **Zitierte E-Mail-Teile vom aktuellen Text trennen:** `currentMail` trennt im geprüften Beispiel aktuellen Text vom zitierten Mailteil. | GastroPilot | `unternehmenszentrale/learning.mjs`, `learning.test.mjs`, PR #211, 24.11.2026 | Synthetischer Funktionstest; kein Live-Versandnachweis |
| **Kostenpflichtige KI nur mit harter Vorabprüfung:** Kostenpflichtige KI nur nach verlässlichem Maximalpreis und atomarer monatlicher Reservierung vor dem Anbieteraufruf. Bis dahin blockieren. | Unternehmenszentrale | PR #233 und Supabase-Budgetpolicy, 27.11.2026 | Quelle und aktiver Code geprüft; sieben Stellen gesperrt, bezahlte Freigabe offen |

## Relevante offene Fehler

- Mehrseiten-Foto-Uploads und Wiederanlauf: wiederkehrend gemeldet; dauerhafte Live-Lösung nicht nachgewiesen. Quelle: Zentrale Wissensdatenbank, Fehler F-05, 25.11.2026.
- KI-Kostenkontrolle: sieben direkte Stellen wurden über den Guard gesperrt; belastbare Preisobergrenze und kostenpflichtige Freischaltung fehlen. Quelle: [Issue #232](https://github.com/MarkusRuess/gastropilot-app/issues/232), 27.11.2026.
- Betriebsisolation: ein angemeldetes Konto gehört derzeit zu Judith und Friedrich. Ein Live-Test mit zwei getrennten Konten steht aus. Quelle: [Issue #232](https://github.com/MarkusRuess/gastropilot-app/issues/232), 27.11.2026.

## Nutzung im neuen Chat

1. Vor einem Vorschlag bestehende Regeln, Module und offene Fehler mit Quelle und Datum prüfen.
2. Nur allgemein freigegebene Regeln auf andere Kunden übertragen; synthetische Tests als solche benennen.
3. Projektbezogene Daten und Zugriffe ausschließlich im jeweiligen Kundenprojekt bearbeiten.
4. Neue Erkenntnisse mit Projekt, Quelle, Datum, Nachweisstatus und Datenklassifikation in der geschützten Wissensdatenbank dokumentieren. Dieser GitHub-Auszug ist nur eine Lesehilfe und ersetzt keine Freigabe.


## Bestätigte Social-Erkenntnisse (28.11.2026)

| Erkenntnis | Projekt | Quelle und Datum | Nachweisstatus / Grenze |
|---|---|---|---|
| Browser laden Social-Module nur mit passendem JavaScript-MIME-Typ. Hostinger lieferte .mjs als text/plain; die Anmeldung scheiterte vor jedem Supabase-Aufruf. App-Einstieg und lokales Auth-Modul auf .js umgestellt; SW-Cache v4. | GastroPilot Social | Live-Dateiantworten und Hostinger-Deploy, 28.11.2026 | Login-Seite live ohne Modulfehler; kein Passwort eingegeben, echter Auth-Login und iPhone-Abnahme offen |
| Ein lokaler Supabase-Auth-Client kann Passwort-Login, User-Abfrage, Refresh und Logout über die vorhandenen Auth-Endpunkte ausführen, ohne CDN-Abhängigkeit oder persistente Token-Speicherung. | GastroPilot Social | auth.test.mjs, Social CI Run #36, 28.11.2026 | Vier synthetische Auth-Tests plus Projekt-CI erfolgreich; reale Anmeldung nicht getestet |


## Zentraler Browser-Teststandard – 29.11.2026
- Bestehende Suite `qa/playwright/` und Workflow `.github/workflows/central-playwright.yml` aus PR #240 bei jedem neuen Projekt zuerst prüfen und wiederverwenden.
- Nachweis: CI-Lauf 46246571095, 14 bestanden, 16 übersprungen; vier öffentliche Websites, Desktop und mobile Chromium-Emulation. Ubuntu 24.04 statt ubuntu-latest verwenden (Installationsfehler unter 26.04).
- PR #241 erweitert WebKit und PR-Abdeckung; Erfolg und Merge separat prüfen. App-URLs, isolierte Testkonten, Pflichtstatuscheck und echte iPhone-Kamera bleiben offen. Keine vollständige Freigabe aus Smoke-Tests ableiten.

## Zentraler Dokumentkonverter – 29.11.2026

- Wiederverwendbare, lokale Microsoft-MarkItDown-Integration auf Branch `feature/central-markitdown`: `unternehmenszentrale/markitdown/worker.py`, Einstieg über vorhandenes `uz-cli document` statt zweiten Befehlssystems.
- Vorhandene `bank-import.js`, `analyze-receipt`, `judith-mail-invoice` und ihre OCR-, Buchungs- und Duplikatregeln bleiben unverändert. PDF, Word, Excel, CSV und weitere Office-/Textformate können in Markdown konvertiert werden, sobald ein autorisierter Python-Worker installiert ist.
- Datenschutzstandard: nur lokaler Tenant-Inbox/Outbox-Pfad, kein fremder Mandantenpfad, keine URL-Konvertierung, Plugins und kostenpflichtige KI deaktiviert; Ausgaben sind immer `import_allowed=false` und vor Zahlen-/Tabellenübernahme prüfpflichtig.
- **Nachweisstatus (29.11.2026):** PR #242 in `main` gemergt (Commit `8ccbec32`); GitHub Actions [MarkItDown CI](https://github.com/MarkusRuess/gastropilot-app/actions/runs/46247780868) mit 4 erfolgreichen synthetischen Tests; bestehende Unternehmenszentrale- und CLI-Workflows erfolgreich. `lxml==6.1.3` ist wegen eines reproduzierten DOCX-Fehlers bei 6.2.0 fixiert. Der wiederverwendbare Baustein wurde zusätzlich in `public.central_knowledge` als `shared`/`verified` mit `proof_status=synthetic_test` geschrieben und durch Read-back bestätigt. **Nicht nachgewiesen:** dauerhafter produktiver Python-Host, authentifizierte App-Anbindung, echte Betriebskonten und Live-OCR-Fallback. Keine automatische Buchung.

## Composio – zusätzliche Schnittstellen (29.11.2026)

- [GitHub Issue #239](https://github.com/MarkusRuess/gastropilot-app/issues/239), zentraler Offline-Policy-Adapter unter `unternehmenszentrale/composio/policy.py`, Einstieg über vorhandenes `uz-cli --json composio --check`. Keine Dopplung vorhandener MCP und keine zusätzlichen kostenpflichtigen KI-Aufrufe.
- Composio SDK-Quellcode laut Upstream MIT; Python 3.11+, Node 22+, kostenlose Plattformstufe laut Anbieter vorhanden, Premium-/Instant-Tools können dennoch abrechenbar sein.
- Unternehmenstrennung: bestehende RLS/Authentifizierung ist Voraussetzung, synthetischer Prüfadapter vergleicht Mandant und authentifizierten Mandanten und blockiert externe Übertragungen. Er **ersetzt keine echte Authentifizierung**.
- **Nachweisstatus 29.11.2026:** [PR #243](https://github.com/MarkusRuess/gastropilot-app/pull/243) in `main` gemergt (Commit `4be175e0`), [Composio-CI](https://github.com/MarkusRuess/gastropilot-app/actions/runs/46249374785) mit **7/7 synthetischen Tests erfolgreich**; bestehende Unternehmenszentrale-/CLI-/MarkItDown-Workflows ebenfalls erfolgreich. Geschütztes `public.central_knowledge`: Eintrag als `shared`/`verified` mit `proof_status=synthetic_test` geschrieben und durch direkten SQL-Read-back bestätigt. **Kein SDK/OAuth-Livebetrieb:** Composio-API-Zugang, pro Betrieb OAuth, DPA/Datenschutzprüfung, technische Kosten-/Tool-Allowlist-Sperre fehlen. Keine Live-Anbindung und keine externen Kundendatenaufrufe. Dokumentation `unternehmenszentrale/composio/README.md`.

## Hermes Agent – Bestandsprüfung 29.11.2026
- Offizielles Projekt [NousResearch/hermes-agent](https://github.com/NousResearch/hermes-agent) identifiziert; MIT-Lizenz bestätigt. Sicherheitskritische, eigenständig ausführende Agent-Funktion nicht ohne isolierte Laufzeit und verlässliche Kostenkontrolle freigeben.
- Hostinger-Abfrage `vps_virtual-machines_list` ergab `[]`; ein bereits vorhandener dauerhafter Agent-Host oder eine kostenlose, gesicherte Modellanbindung ist nicht nachgewiesen. Installations- und Live-Test daher offen. Vorhandene GitHub Actions, MCP-Verbindungen und Tagesautomatisierung bleiben vorrangig.
- **Nachweisstatus:** Upstream-Quelle und Hostinger-Bestand geprüft; keine Hermes-Installation oder produktive Funktion bestätigt.

## Arbeitsrichtlinie – Einfachheit und wirtschaftlicher Nutzen (01.12.2026)

- Ein Wunsch, eine Freigabe: bereits freigegebene Aufgaben ohne wiederholte Startbefehle bearbeiten. Nur zwingende Mitwirkung anfordern.
- GitHub, Supabase und WordPress direkt bevorzugen; Work nur bei konkretem Bedarf. Bestehende Module wiederverwenden. Keine neue Software ohne nachweisbaren Nutzen.
- Priorität: Fehlerfreiheit Judith AI und GastroPilot, Umsatzsteigerung, anschließend Automatisierung. Änderungen testen und erst bei Erfolg aktivieren. Nur belegte Ergebnisse und konkrete Blockaden melden.
- Hermes bleibt optional und darf kein Engpass sein. Der lokale Dokumententest wurde über Issue #253 bestätigt; vollständige Fernsteuerung, unbeaufsichtigte Ausführung und Zeitersparnis sind nicht nachgewiesen. Weitere Installationen zurückstellen, bis ein konkreter wirtschaftlicher Bedarf besteht.
- Lehre: Der Nutzer berichtet sechs Stunden Einrichtungsaufwand für Hermes; Aufwand und Nutzen künftig vorab abwägen, bei fehlendem Fortschritt auf bestehende direkte Schnittstellen zurückgreifen.
- Bestehende Mandantentrennung, Freigabegrenzen und monatliche KI-Kostensperre von 15 EUR unverändert erhalten.

Quelle: Nutzerentscheidung und Arbeitsbesprechung 01.12.2026; technischer Teilnachweis GitHub Issue #253. Richtlinie, kein Nachweis einer vollständigen technischen Umsetzung.
