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


## GastroPilot Social – Website-Feed-Import

| Erkenntnis | Quelle und Datum | Nachweisstatus / Grenze |
|---|---|---|
| RSS-Import kann die bestehende GastroPilot-Social-App ohne Make.com oder Publer um einen automatischen Feed-Scan ergänzen. Zwei freigegebene WordPress-Feeds sind strikt den bestehenden Mandanten zugeordnet. | Supabase Migration `20261128150000_social_website_feed_automation.sql`, Edge Function `social-zentrale` v2, 28.11.2026 | LIVE; Cron alle 6 Stunden; Live-Probelauf HTTP 200, beide Feeds ohne Fehler, 0 neue Entwürfe in diesem Lauf. |
| Importierte Beiträge werden dedupliziert per Mandant + Quell-URL und ausschließlich als Entwürfe angelegt. Feed-Import veröffentlicht nicht bei Social-Plattformen. | `social-zentrale/index.ts`, Unique Index `business_id, source_url`, 28.11.2026 | Im Code implementiert und Live-Scan erfolgreich; echte Social-Veröffentlichung bleibt offen. |
| Originalmedien müssen vor Freigabe manuell geprüft werden. URL/Feed-Quelle beweist keine Bildrechte. | Social-Entwurfsfreigabe und Medien-Check in `social-zentrale`, 28.11.2026 | Prüfsperre implementiert; Rechteprüfung bleibt menschlich. |
| CI-Stand nicht mit Live-Probe verwechseln: letzter erfolgreicher Actions-Lauf #56 lief auf Commit 81fcbb1; spätere Änderungen benötigen eigenen CI-Lauf. | GitHub Actions, 28.11.2026 | Erfolgreich für genannten Commit; Feed-Änderungen separat durch vier lokale Node-Tests und Live-Edge-Probe geprüft. |


## GastroPilot Social – Analytics-Dashboard

| Erkenntnis | Quelle und Datum | Nachweisstatus / Grenze |
|---|---|---|
| Kennzahlen können als pro-Betrieb getrennte, datierte Snapshots angezeigt werden; Dashboard-Daten kommen nur über serverseitige Mitgliedschaftsprüfung. | Migration `social_metric_snapshots`, Edge Function `social-zentrale` v3, 28.11.2026 | LIVE für den Judith-Ausgangsstand; RLS/Clientzugriff gesperrt. Keine automatische Provider-Synchronisierung eingerichtet. |
| Windsor.ai-MCP-Lesedaten sind nicht automatisch Zugangsdaten für die eigenständige Web-App. | Verbindungsprüfung und PWA-Implementierung, 28.11.2026 | Bestätigt; Snapshot ist manuell übernommen, Quelle und Zeitraum stehen in der App. |
| GA4-Käufe/Umsatz sind Trackingwerte und dürfen nicht mit bestätigtem Auftrag oder Buchhaltung gleichgesetzt werden. Fehlende Auszahlungsdaten müssen als nicht verfügbar statt als 0 erscheinen. | Analytics-Implementierung und 4 Unit-Tests, 28.11.2026 | Tests bestanden; Meta-Auszahlungen mangels App-Datenquelle nicht angezeigt. |
| Live-Hostinger-Repository kann von PR-Feature-Branch abweichen; Änderung muss gegen den konfigurierten Deploy-Branch geprüft werden. | Hostinger Git-Repository `deploy/social-zentrale`, Live-Dateiprüfung, 28.11.2026 | Branch identifiziert; nur isolierter Zielordner `/social` aktualisiert, Root-WordPress unverändert. |

| Vollständige Social-Regression umfasst Login-Schutz, Mandantenwechsel, Dashboardmodell, Veröffentlichungs-Gates, RSS-Import und Kennzahlenformatierung. | Node-Testgruppe, Feature-Branch, 28.11.2026 | 33/33 Tests lokal bestanden; kein GitHub-Actions-Lauf für diesen letzten Commit nachgewiesen. |

| Social-Anmeldung: Der Submit-Handler greift nur, wenn der Login-Button `type=submit` hat. | Fix und Regressionstest im PR #237, 28.11.2026 | 4/4 Login-Sicherheitstests bestanden; live im isolierten /social-Ordner ausgerollt. Zugangsdaten nicht verändert. |
