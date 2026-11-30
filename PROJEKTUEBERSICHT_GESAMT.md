## 2026-11-27 – Gemeinsamer Außenrahmen
Nach Betreiber-Screenshot 13:41:35 unteren Kartenbereich mit weißem Außenrahmen, 12px Innenabstand und 20px Radius wie Wirtschaftsanalyse versehen. CSS-only Commit a5d0d9be zurückgelesen; keine Datenänderung. Liveprüfung offen.

## 2026-11-27 – Einheitliches Kacheldesign
Betreiberfreigabe: obere Wirtschaftsanalyse und untere Betriebskarten mit gleichen dezenten grünen/rosa Flächen, Rahmen, Radius, Überschriftengröße und 8px Abstand. CSS-only Commit 6dbc8bf2, zurückgelesen. Keine Daten- oder Funktionsänderung; neue Liveansicht und CI offen.

## 2026-11-27 – Einheitliche Dashboard-Mittelachse
Betreiberfreigabe: 8px Mittelabstand für Wirtschaftsanalyse und Betriebskarten, gleiche Spaltenbreiten, 13px Außenversatz der unteren Karten entsprechend oberem Rahmen, 10px Innenabstand und 14px Radius. CSS-only Commit 15102192, zurückgelesen; keine Datenänderung. Exakte optische Bündigkeit und CI/Pages noch nicht live geprüft.

## 2026-11-27 – Dashboard-Abstände
Screenshot 13:33 bestätigt Motivation und Resttage live. Betreiberauftrag: Mittelabstand und Zeilenabstände beider Karten vereinheitlicht, Resttage rechtsbündig, übergroße Umsatzzeile kompakter. CSS-only Commit c1fb1dee, zurückgelesen; keine Datenänderung. Neue Liveansicht und CI offen.

## 2026-11-27 – Zielerreichung hervorgehoben
Betreiberfreigabe für beide Hauptdashboard-Karten: Resttage neben Betriebsnamen, größere Zielquote und Balken, fehlender Bruttoumsatz und Bedarf je verbleibendem Kalendertag. Commits 22ccc9c und ebd3362, Code zurückgelesen. Keine Datenänderung, Judith AI unverändert. CI/Pages und angemeldete Liveprüfung offen.

## 2026-11-27 – Motivation im Hauptdashboard
Betreiberfreigabe: dynamischer kurzer Motivationstext unter beiden Betriebsnamen, Schwellen 50/75/90/100 Prozent des vorhandenen Brutto-Monatsziels. Nur laufender Monat mit Umsatzdaten; keine KI-Aufrufe oder Datenänderungen. Commits b42ad120 und 25870685 auf main. Code zurückgelesen, Schwellenlogik separat geprüft; CI/Pages und angemeldete Liveansicht offen. Judith AI unverändert.

## 2026-11-27 – Betrieb öffnen mittig
Betreiberauftrag: beide Buttons im gemeinsamen Hauptdashboard horizontal zentriert, Farben und Navigation unverändert. Commit eb82e075 auf main, CSS zurückgelesen. Keine Datenänderung; CI/Pages und angemeldete Liveansicht offen.

## 2026-11-27 – Judith historische Personalquoten
Geprüfte Saldenlistenwerte für gewichtete historische Personalquoten (Personal / Nettoerträge) verwendet, letzte drei zusammenhängende geprüfte Monate und Jahreszeitraum beschriftet. Nur Judith; Friedrich und Judith AI unverändert. Commits d06c8d8 und e01b2c35. Code zurückgelesen, Kontrollrechnung durchgeführt; CI und Liveanzeige offen. Keine DB-Änderung.

## 2026-11-27 – Kompakte Kennzahlentabellen
Betreiber-Screenshot 13:11:21 bestätigt neue Tabellen, lesbare Buttons und Friedrich-Monatsziel 55.000 EUR / 73,2 %, Judith 60.000 EUR / 78,2 %. Supabase-Ziele lesend bestätigt. Commits 0de4c30 und 870658d; exakter Bruttoumsatz für Berechnungen separat erhalten. Keine DB-Änderung. Unabhängige Browser-/CI-Prüfung offen.

## 2026-11-27 – Live-Sichtprüfung Geschäftsjahreslayout
Betreiber-Screenshot 13:07:07 bestätigt beide Karten mit zwölf Monatszeilen, Friedrich Oktober–September, Judith Jänner–Dezember, fehlende Monate als Strich sowie bündige Umsatzfelder und Summenzeilen. Sichtprüfung anhand Screenshot; keine unabhängige Browser-/CI-Prüfung. Keine Datenänderung.

## 2026-11-27 – Zwölf Geschäftsjahresmonate
Betreiberfreigabe: Friedrich Oktober–September, Judith Jänner–Dezember, fehlende geprüfte Monate als grauer Strich statt Null; Summen unverändert, einheitliche Desktop-Höhen. Commit 54d31cd; Code zurückgelesen und beide Monatsfolgen geprüft. Keine DB-Änderung, Judith AI unverändert. CI und neue Liveansicht offen.

## 2026-11-27 – Dashboard-Ausrichtung
Screenshot 13:02:52 bestätigt vorheriges Tabellenlayout live für beide Betriebe. Neue CSS-Ausrichtung (8b1f7ec): gemeinsame Desktop-Zeilen, gleiche Kartenhöhe, einheitliche Ledger-Schrift und Summenzeile am unteren Rand; mobil weiterhin gestapelt. Keine Datenänderung. Code zurückgelesen; Browser/CI und neue Liveansicht offen.

## 2026-11-27 – Einheitliches Steuerberater-Tabellenlayout
Betreiberfreigabe für beide Hauptdashboard-Kacheln: Monatsname links, Ergebnis rechts, alternierende Zeilen, ganze EUR, Vorzeichen und Summenzeile; betriebliche Farben und getrennte Abfragen unverändert. Commit 8551455; Code zurückgelesen, Zahlenformat geprüft. Keine DB-Änderung, Judith AI unverändert. CI/Pages und Liveansicht nicht bestätigt.

**2026-11-14 Friedrich:** Drei neue Originalfotos `pending`; der automatische Archiv-Wiederanlauf war nach einem Fehlversuch für die gesamte Sitzung blockiert. Branch `fix/friedrich-resume-pending-20261114` erlaubt erneuten Versuch nach fünf Minuten. Originalerkennung, Buchung und iPhone-Liveprüfung noch offen; Judith unverändert. Siehe `PROJEKTSTAND_FRIEDRICH.md`.

# GastroPilot – gemeinsame Projektübersicht

**2026-11-17 Friedrich-Mehrseiten-Code:** PR #133 (`f66afa5`) nach GitHub-CI veröffentlicht; Supabase `analyze-receipt` v61 aktiv. Kopf, Steuersummen und Zahlarten werden getrennt gelesen, Artikel bei Abweichung unabhängig erneut geprüft; eine korrekt gegengeprüfte Steuerlesung wird nicht mehr vom zweiten OCR-Durchlauf überschrieben. Neue angemeldete Drei-Seiten-Verarbeitung noch nicht live nachgewiesen. Siehe `PROJEKTSTAND_FRIEDRICH.md`.

**2026-11-17 Friedrich Z 1866:** Die drei am 17.11. hochgeladenen Originalfotos belegen den Geschäftstag 16.11. (1.581,10 € brutto, 66 Artikelzeilen). Die Automatik erkannte den Geschäftstag, scheiterte aber an Steuer-, Zahlungs- und Artikellesung. Bewachte Originalkorrektur einmalig in Supabase ausgeführt und dort auf 1 Abschluss/66 Artikel/1.581,10 € geprüft; Fotos erhalten. App-Kalender wegen Anmeldegrenze nicht live kontrolliert. Automatische Mehrseitenverarbeitung weiterhin offen. Details in `PROJEKTSTAND_FRIEDRICH.md`.

**2026-11-15 Friedrich Z 1865 – Abschluss:** Die drei Originalseiten vom Geschäftstag 14.11. sind nach manuellem Abgleich einmalig mit 3.286,50 € und 84 Artikelzeilen in Supabase erfasst. Im angemeldeten Novemberkalender waren 14.11.: 3.286,50 €, 12 Umsatztage und 22.332,10 € Monatsbrutto sichtbar. Originale erhalten; automatische OCR für dichte Mehrseitenberichte weiterhin offen. Details in `PROJEKTSTAND_FRIEDRICH.md`.

**2026-11-15 Friedrich Z 1865:** Die drei am 15.11. hochgeladenen Originalseiten gehören zum Geschäftstag 14.11. (3.286,50 €; 84 Artikelzeilen). Die automatische Erkennung blieb wegen falscher Artikel-/Steuerlesung in `auto_review`, ohne Tages- und Artikelbuchung. Friedrich-spezifische Ausrichtung von Querfotos für OCR und Originalseitenprüfung vorbereitet und lokal geprüft; produktiver erneuter Durchlauf separat nachzuweisen. Details in `PROJEKTSTAND_FRIEDRICH.md`.

**2026-11-13 Friedrich Z 1863:** Drei im Archiv gesicherte Originalseiten zeigen Geschäftstag 12.11.2026, 1.350,90 € brutto; der Upload erfolgte erst 13.11. Der authentifizierte Wiederanlauf stoppte bei unvollständiger Seitenzuordnung. Friedrich-spezifischer Original-Fallback in PR #119, Edge Function v59 aktiv; automatische Artikel- und Umsatzbuchung sowie Liveanzeige werden nach Pages-Veröffentlichung geprüft. Andere Betriebe unverändert. Details in `PROJEKTSTAND_FRIEDRICH.md`.

**2026-11-13 Friedrich-Upload:** Drei neue Originalfotos gesichert, weiterhin `other/pending`, ohne neue Tages- oder Artikelbuchung. Der Friedrich-Erkennungszweig liest Artikelseiten und Schlusswerte getrennt; Wiederanlauf berücksichtigt `pending`. PR #118 nach lokaler und GitHub-CI zusammengeführt, Edge Function Version 58 aktiv und öffentliche App-Version geprüft. Neuer Originaldurchlauf und angemeldete Liveprüfung bleiben offen. Siehe `PROJEKTSTAND_FRIEDRICH.md`.

**2026-11-12 Friedrich Z 1862:** Drei Originalseiten vom 11.11. abgeglichen und genau einmal verbucht: 1.423,10 € brutto, 62 Artikelzeilen, getrennte 10-/20-%-Steuer und Bar/Karte. Archivoriginale erhalten; Lagerverkaufsquelle enthält 62 Zeilen. Nachbuchung fachlich geprüft, automatische künftige Handy-Erkennung und angemeldete Liveansicht bleiben offen. Siehe `PROJEKTSTAND_FRIEDRICH.md`.


**2026-11-12 Friedrich:** Drei Handyfotos wurden gespeichert, aber nach Erkennungsfehler/Timeout nicht verbucht. PR #115 ergänzt einen einmaligen Wiederanlauf aus dem Archiv beim Öffnen von Friedrich; CI erfolgreich, Code am bisherigen Pages-Link ausgeliefert. Erneute OCR, Buchung und angemeldete Dashboard-Anzeige noch nicht live bestätigt. Details in `PROJEKTSTAND_FRIEDRICH.md`.


**2026-11-11 Judith-Handyberichte:** Drei vorhandene Archivoriginale geprüft; ein zuvor unbearbeitetes Original im gleichen Judith-Datensatz nach Fotoabgleich freigegeben. Die gemeinsame Erkennung behandelt im Judith-Zweig bezahlte alte Kundenforderungen getrennt vom heutigen Barumsatz; PR #114 nach zwei erfolgreichen CI-Läufen übernommen, Edge Function Version 56 aktiv. Angemeldete Smartphone-Liveprüfung weiterhin offen. Friedrich und Judith AI unverändert. Detailstand in `PROJEKTSTAND_JUDITH.md`.

**2026-11-06 Nachweis:** PR #85 nach CI übernommen, `analyze-receipt` Version 50 produktiv aktiv. Der Judith-Archivabschluss 06.11.2026 ist nach Originalabgleich einmalig `auto_imported`. Öffentliche Live-Seite erreichbar; authentifizierte Dashboard-/Handyprüfung mangels Sitzung offen. Siehe Judith-Projektstand.

**2026-11-06 Judith-Tagesbericht:** Vorhandener Archivbeleg mit Originalfoto abgeglichen und einmalig freigegeben. Die gemeinsame Erkennung erhält im Judith-Zweig eine Prüfung von Warengruppen, Steuersätzen und negativen Kassen-Gegenbuchungen; Kundenforderungen bleiben eine eigene Zahlungsart. Friedrich bleibt unverändert. Details und Abnahmegrenzen im Judith-Projektstand.

**2026-11-06 Veröffentlichung:** PR #84 nach CI #62 zusammengeführt (`c925366`), Edge Function Version 49 aktiv, neue Oberfläche am bestehenden Pages-Link ausgeliefert. Friedrich Z 1857 separat originalgeprüft und einmalig gebucht. Die authentifizierte Live-Handy-Verarbeitung beider Betriebe bleibt offen; kein vollständiger End-to-End-Nachweis.


**2026-11-06 Zwischenstand:** Friedrich-Handyabschluss Z 1857: PR #84 enthält gezielte Nachprüfung von Original-Zahlarten, Cent-Rundung und automatische Folgeprüfung. Programmtests und simulierte Chromium-/WebKit-Pickertests (CI #57) bestanden; mobile End-to-End-Automatik und Live-Bedienung offen. Keine Produktionsfreigabe.

**Nachtrag:** Z 1857 wurde aus drei Originalfotos separat geprüft und einmalig in Friedrichs Tages- und Artikeldaten nachgebucht (ein Abschluss, 62 Artikelzeilen, 1.383,80 €). Der gemeinsame Neuaufbau für zukünftige Friedrich- und Judith-Uploads bleibt PR #84; keine Produktionsfreigabe oder Live-Handy-Abnahme aus der Nachbuchung ableiten.

**Stand:** 2026-11-02 · **Status:** dokumentierte Bestandsaufnahme im Entwicklungsbranch; keine Produktionsfreigabe.  
**Repository (nachgewiesen):** `MarkusRuess/gastropilot-app` (Standardbranch `main`, Dokumentations-/QA-Branch `qa/automated-checks-20261102`).  
**Supabase (nachgewiesen):** `gastropilot`, Projekt-ID `sjnwfwcpgwsavygewwzb`, Region `eu-west-1`, PostgreSQL 17.11, Status `ACTIVE_HEALTHY`.

## 1. Vier ChatGPT-Projekte und Zuständigkeiten

| Projekt | Zuständigkeit | Verbindlicher Projektstand |
|---|---|---|
| **GastroPilot Zentrale** | Gemeinsame Startseite, Navigation, Gesamtumsatz, zentrale UI, Infrastruktur, Sicherheit, projektübergreifende Tests und Schnittstellenkontrolle | [PROJEKTSTAND_ZENTRALE.md](PROJEKTSTAND_ZENTRALE.md) |
| **GastroPilot Friedrich** | Bonit-Kassa, Einzelartikel/Top 30, Umsatz, Einkauf, Lager, Inventur, Rezepturen, Kosten und Auswertungen **nur** Brot & Wasser RA GmbH | [PROJEKTSTAND_FRIEDRICH.md](PROJEKTSTAND_FRIEDRICH.md) |
| **GastroPilot Judith** | Umsatz, Tagesabschlüsse, Beleg-/Rechnungsimport, Banktransaktionen, Zahlungserkennung, Kosten und Controlling **nur** J.W. GmbH | [PROJEKTSTAND_JUDITH.md](PROJEKTSTAND_JUDITH.md) |
| **Judith AI** | Kunden, Tortenanfragen/-aufträge, Kalender, Backstube, Mitarbeiterzugänge, Abholstatus und **lesende** Kundenzahlungsanzeige | [PROJEKTSTAND_JUDITH_AI.md](PROJEKTSTAND_JUDITH_AI.md) |

**ChatGPT-Projekte** sind organisatorische Arbeitsräume, keine automatisch miteinander synchronisierten Software-Repositories. Verbindliche gemeinsame Referenz ist diese Datei samt den vier Projektständen im GitHub-Branch.

## 2. Tatsächliche GitHub-Repositories und Code

Die GitHub-Repositoriesuche im erreichbaren Benutzerkonto `MarkusRuess` lieferte **ein Repository**: `MarkusRuess/gastropilot-app`. Ein separates Repository für Judith AI oder einzelne GastroPilot-Betriebe wurde **nicht nachgewiesen**; außerhalb der erreichbaren Kontoberechtigungen können weitere Repositories existieren.

- `index.html`: gemeinsame GastroPilot-Weboberfläche für Friedrich und Judith; zentrale und betriebsspezifische Logik muss bei Änderungen getrennt getestet werden.
- `judith-ai/postfach.html`: separate Judith-AI-Oberfläche **im selben Repository**.
- `QUALITAETSSICHERUNG.md`: Sicherheits- und QA-Befunde, Testgrenzen.
- `scripts/qa-static.mjs` und `.github/workflows/qa-gastropilot.yml`: statische QA-Prüfungen im Entwicklungsbranch.
- QA-PR #46 ist offen und nicht zusammengeführt; erfolgreicher GitHub-Actions-Lauf #12 belegt **nur statische Checks**, keine vollständige End-to-End-Abnahme.
- Vollständige Repository-Inventur und exakte produktive Deployment-Version stehen noch aus.

## 3. Supabase und Datenverbindungen

Bei der aktuellen Projektauflistung wurde **ein erreichbares Supabase-Projekt** gefunden: `gastropilot` (`sjnwfwcpgwsavygewwzb`). Die vier Anwendungen/Arbeitsbereiche nutzen damit nach gegenwärtigem Befund **eine gemeinsame Datenbank**, keine vier isolierten Datenbanken.

| Bereich | Nachgewiesene relevante Tabellen / Funktionen |
|---|---|
| Mandanten und Berechtigungen | `businesses`, `business_members`, RLS-Policies und `business_id` |
| Friedrich | `bonit_daily_closings`, `bonit_article_sales`, `gp_inventory_items`, `gp_inventory_snapshots`, `documents`, `expenses` |
| Judith Finanzen | `bank_transactions`, `bank_invoice_matches`, `sales_invoices`, `documents`, `expenses`, `cash_reports`, `gp_ledger_monthly` |
| Judith AI | `judith_ai_access`, `judith_ai_customers`, `judith_ai_inquiries`, `judith_ai_prospects`, weitere `judith_ai_*`-Tabellen sowie Schema `judith_ai` |
| Schnittstellen | Supabase Edge Function `judith-ai-payment-inflows` (zuvor als aktive Version 3 geprüft); weitere aktive Edge Functions für Bonit, Belegerkennung und Judith AI |

Tabellen- und Funktionsnamen sind keine Garantie für erfolgreiche Laufzeitabläufe. RLS-Policies schützen nur, wenn sämtliche relevanten Lese-, Schreib-, RPC- und Edge-Function-Pfade korrekt autorisieren.

## 4. GastroPilot Judith ↔ Judith AI

```text
Judith: Bank-PDF / Beleg
  → GastroPilot-Import und Rechnungsnummernerkennung
  → bank_transactions [business_id = Judith]
  → judith-ai-payment-inflows [JWT + aktive Judith-AI-Zugangsprüfung]
  → Judith AI: Zahlungseingänge (Datum, Name, Betrag, Rechnungsnummer)
```

- Anzeige in Judith AI ist **read-only**; keine Ausgänge, Kontostände, Prüfen-/Verbuchen-Schaltflächen und **keine automatische ETRON-Verbuchung**.
- Monatsfilter und Kundenzahlungsfilter sind implementiert bzw. teilweise geprüft; Anzeige Juli–Oktober wurde historisch im Betrieb bestätigt, jedoch nicht aktuell vollständig E2E reproduziert.
- Bankimport: `UNIQUE(business_id,source_hash)` vorhanden; gleiche Buchung mit anderem Hash bleibt ein mögliches Dublettenrisiko.
- Zuordnung von Rechnungsnummern zu Kunden/Aufträgen und semantische Dublettenvermeidung sind **nicht vollständig verifiziert**.
- Schnittstelle niemals ohne konkreten Auftrag ändern; nach Änderungen **beide** betroffenen Projektstände und diese Übersicht aktualisieren.

## 5. Entwicklungsstand und offene Aufgaben

| Bereich | Stand | Offene Aufgabe |
|---|---|---|
| Gemeinsames Dashboard | Code vorhanden | Gesamtumsatz, Quellen und Doppelzählung E2E prüfen |
| Friedrich Bonit und Lager | Tabellen und Datensätze vorhanden | Einzelartikel-Vollständigkeit, Lagerwert, Monatsinventur/Export testen |
| Judith Bank/PDF | Daten vorhanden; Importentwicklung dokumentiert | Wiederholungsimport, Rechnungsnummern, Dubletten und Monatszuordnung testen |
| Judith AI | Fotoannahme PR #252 live; offene Anfrage und bestätigter Auftrag getrennt; Foto-KI isoliert budgetiert | Echtes Foto-Ende-zu-Ende und Mitarbeiterrechte weiter prüfen |
| Judith-Zahlungsanzeige | Schnittstellenaufruf und Edge Function vorhanden | Kundenzahlungsfilter, Berechtigungen, Duplikate, mobile Ansicht E2E prüfen |
| Mandantentrennung | RLS-Policies vorhanden; eingeschränkte read-only Tests | Negative API-/Schreibtests mit getrennten Testkonten durchführen |
| Supabase Security Advisor | 23 Tabellen mit RLS ohne Policy gemeldet | Erreichbarkeit/Notwendigkeit einzeln bewerten; nicht pauschal als Datenleck einstufen |
| Datensicherung | Backup/Restore nicht nachgewiesen | Wiederherstellbarkeit sicher und ohne produktiven Eingriff klären |
| QA | Statische Checks erfolgreich | Browser-/Mobil-/Integrationstests ergänzen |

## 6. Verbindliche Trennungs- und Entwicklungsregeln

1. **Friedrich und Judith strikt getrennt:** sämtliche Lese- und Schreiboperationen über autorisierte `business_id`; Frontend-Filter allein reichen nicht. Keine Betriebsdaten in fremden Dashboards, Auswertungen oder Schnittstellen.
2. **Zentrale koordiniert, verändert aber keine Fachmodule ohne Auftrag.** Judith AI bleibt separat. Gemeinsame Dateien nur nach Auswirkungsprüfung auf beide Betriebe ändern.
3. **Keine Löschung, Überschreibung, Produktivmigration, Rollen-/RLS-Änderung, Deployment oder Merge ohne passende ausdrückliche Freigabe.**
4. **Nur Entwicklungsbranch:** Änderungen erst nach Code-/Schema-/Schnittstellenprüfung; Tests vor Merge; keine Betriebsdaten für Tests manipulieren.
5. **Dokumentationspflicht:** Nach jeder künftigen Änderung die **betroffenen** `PROJEKTSTAND_*.md` mit Datum, Commit, Dateien, Tests und offenen Risiken aktualisieren; diese Gesamtübersicht aktualisieren, wenn Architektur, Repository, Schnittstelle, Zuständigkeit oder projektübergreifende Regeln betroffen sind.
6. Nachweise präzise kennzeichnen: **geplant / Code vorhanden / Daten vorhanden / getestet / produktiv bestätigt**. Keine unbelegten Erfolgsmeldungen.
7. Zugangsdaten, Kundendaten, Bankdaten und vertrauliche Einzelvorgänge nicht in GitHub-Dokumentationen veröffentlichen.

## 7. Nachweise und weitere Referenzen

- [Zentrale](PROJEKTSTAND_ZENTRALE.md)
- [Friedrich](PROJEKTSTAND_FRIEDRICH.md)
- [Judith](PROJEKTSTAND_JUDITH.md)
- [Judith AI](PROJEKTSTAND_JUDITH_AI.md)
- [Qualitätssicherung](QUALITAETSSICHERUNG.md)

**2026-11-02:** Gemeinsame Übersicht ausschließlich im Entwicklungsbranch erstellt. GitHub-Repositoriesuche, Supabase-Projektliste, aktive Edge-Function-Liste und vier Projektstanddateien lesend geprüft. Keine Änderungen an Anwendung, produktiven Daten oder Berechtigungen.


## 2026-11-02 – Preisberater (ausdrücklich beauftragte Produktivveröffentlichung)
- Neue gemeinsame Judith-Schnittstelle `judith-ai-price-advisor`: GastroPilot-Kosten werden ausschließlich serverseitig für Judith gelesen; Mitarbeiter erhalten eine vorläufige Empfehlung, keine internen Finanzdaten.
- Judith AI: Kachel Preisberater, Fotoauslesung, geöffnete E-Mail und Kalenderdetails. Kundenpreise werden nicht geändert, E-Mails nicht versandt.
- [Projektstand Preiskalkulation](PROJEKTSTAND_PREISKALKULATION.md) ist die verbindliche Detailreferenz.
- Dieser Auftrag erlaubt Entwicklung, Migration der separaten Einschätzungs-Tabelle, Veröffentlichung und Livekontrolle; die frühere Beschränkung dieser Bestandsaufnahme auf den QA-Branch gilt nicht als Sperre dieses konkreten Auftrags. QA-Branch geprüft, nicht pauschal zusammengeführt.


Preisberater: PR #56 produktiv zusammengeführt, Pages-Deployment 41452819480 erfolgreich. Live-DOM enthält die Kachel; 16 Tests und anonymer HTTP-401-Test erfolgreich. Authentifizierte fachliche Abnahme offen, siehe [Projektstand](PROJEKTSTAND_PREISKALKULATION.md).

## Preisberater Phase 2 – 2026-11-02
Ausdrücklich beauftragte Judith-Schnittstellenentwicklung: Dokument→sichere Zutatenpreis-/Rezeptzuordnung (Judith-only Trigger), frische Kostenbasis und dauerhafte Empfehlung/Einschätzung→Auftrag. Neue service-only Tabellen, Entwurfs-UUID und transaktionale Zuordnung. Friedrich und gemeinsame Importfunktionen unverändert. 24 Programmtests + 19 PostgreSQL-Assertions bestanden; echte Mitarbeiter-Browserabnahme mangels Sitzung offen. Details: [PROJEKTSTAND_PREISKALKULATION.md](PROJEKTSTAND_PREISKALKULATION.md).


## Phase 2 – Veröffentlichungsnachweis 2026-11-02
- PR [#58](https://github.com/MarkusRuess/gastropilot-app/pull/58) zusammengeführt; Produktivcommit `81f9ed0814c90c637fd0043ef8e72f8cc46443eb`.
- [GitHub-CI 41457462938](https://github.com/MarkusRuess/gastropilot-app/actions/runs/41457462938) erfolgreich: 24 Programmtests, Inline-/Modulsyntax und echter anonymer Live-POST wird mit HTTP 401 abgewiesen. Vor Merge ebenfalls CI 41457386215 erfolgreich.
- [Pages-Deployment 41457462905](https://github.com/MarkusRuess/gastropilot-app/actions/runs/41457462905) erfolgreich. Live-Seite neu geladen: Phase-2-Modulkennung und Foto-Entwurfsübergabe im tatsächlich ausgelieferten DOM nachgewiesen; keine Anwendungsfehler in der Browserkonsole beobachtet.
- Preisberater und Foto-Auftragsfunktion jeweils Version 4 ACTIVE, verify_jwt=true; tatsächlich deployte Quelldateien exakt mit geprüftem GitHub-Stand verglichen.
- 19 PostgreSQL-Assertions mit ROLLBACK erfolgreich; keine QA-Zutaten verblieben. Direkter Mitarbeiter-/anonymer Tabellenzugriff und RPC-Ausführung gesperrt, Service-Zugriff nachgewiesen.
- 18 geänderte Repository-Dateien geprüft: kein Friedrich-Code, keine gemeinsame GastroPilot-Startseite, kein gemeinsamer Belegimport geändert.
- **Keine vollständige authentifizierte Live-Bedienabnahme:** Browser meldet weiterhin „Keine Anmeldung vorhanden“. Foto-/Mail-/Kalenderabläufe sind durch Programm-/Datenbanktests geprüft, aber nicht als echte Mitarbeiter-Browsersitzung bestätigt. Keine Testkonten angelegt.
- Sechs Positionen aus drei echten Rechnungen weiterhin `review_source`; keine ungeprüfte Preisübernahme erzwungen. [Detailstand](PROJEKTSTAND_PREISKALKULATION.md).


Preisberater-QA 2026-11-02: Rechenfehler bei numerischen Dezimalwerten sowie Hochzeitstag-/Portionsinterpretation korrigiert. 26 echte Datensätze lesend geprüft; 28 Programmtests + 19 PostgreSQL-Assertions bestanden. Keine Betriebsdatenänderung, keine Friedrich-Änderung. Angemeldete Live-Bedienung und belastbare wirtschaftliche Freigabe bleiben offen. [Prüfbericht](PROJEKTSTAND_PREISKALKULATION.md).


## QA-Veröffentlichungsnachweis 2026-11-02
- PR [#60](https://github.com/MarkusRuess/gastropilot-app/pull/60) zusammengeführt, Produktivcommit `21810dfe9da1e545e6e4b560010612b8b85edeae`.
- [GitHub-CI 41460682804](https://github.com/MarkusRuess/gastropilot-app/actions/runs/41460682804) erfolgreich: 28 Programmtests, Syntax und echter anonymer Live-POST (HTTP 401). Vor Merge ebenfalls CI 41460549473 erfolgreich.
- [Pages-Deployment 41460682915](https://github.com/MarkusRuess/gastropilot-app/actions/runs/41460682915) erfolgreich. Preisberater-Edge-Function Version 5 ACTIVE, verify_jwt=true; beide tatsächlich deployten Quelldateien exakt mit geprüftem Repository-Stand verglichen.
- Originalbelege: alle drei Fotos anhand SHA-256 exakt mit den gespeicherten Quellverweisen abgeglichen und visuell gelesen. Keine Kopien/Beleginhalte/Kunden- oder Finanzrohdaten ins Repository geschrieben.
- Echte Daten nur lesend geprüft: 26 Datensätze, 14 mit vorhandenen Angaben berechenbar, 12 ohne eindeutige Portionen. Vorher-/Nachher-Prüfsummen von Aufträgen, Kunden, Dokumenten und bestehenden Einschätzungen identisch.
- 19 PostgreSQL-Assertions mit vollständigem Rollback erfolgreich. Keine tatsächliche Mitarbeiter-Einschätzung erzeugt oder bestehende Kundendaten verändert.
- Acht geänderte Dateien kontrolliert; kein Friedrich-Code oder gemeinsame GastroPilot-Startseite geändert.
- **Abnahmestatus: technisch geprüfte Korrektur veröffentlicht, keine vollständige fachliche/angemeldete Live-Freigabe.** Fehlende Browser-Sitzung, fehlende Portionen und unbestätigte betriebliche Zeit-/Kapazitätsansätze bleiben ausdrücklich offen. Die sechs Rechnungspositionen bleiben ohne ungeprüfte Kostenübernahme im bisherigen Prüfstatus.


## 2026-11-02 – Friedrich Lager & Inventur
Ausdrücklich beauftragte Friedrich-only Entwicklung: eigener Lagerbereich, gemeinsame Supabase-Bestandsberechnung für Einkauf und Inventur, belegbezogene Lieferungen, Einzelzählungen, Bonit-Rezeptverbrauch, getrennte Verluste und versionierte Monatsstände mit PDF/CSV. Neue Objekte ausschließlich `gp_f_stock_*` und `gp_stock_private`; Details, Tests und Abnahmegrenzen in [PROJEKTSTAND_FRIEDRICH.md](PROJEKTSTAND_FRIEDRICH.md). Der zentrale Upload erhält ausschließlich im Friedrich-Zweig zusätzliche Mengen-/Gebindefelder; Judith AI und Judiths Schnittstellen bleiben unverändert. QA-Branch lesend verglichen, nicht pauschal übernommen. Dieser konkrete Auftrag erlaubt getestete Migration und Veröffentlichung.


## 2026-11-05 – Gemeinsame mobile Fotoauswahl, PR #79
Vorhandene native Kamera-/Dateiauswahlkorrektur für Judith und Friedrich; bestehende Erkennung, Datentrennung und Berechtigungen unverändert. Zusatztests für Touch-/Tastaturaktivierung in Chromium/WebKit und betriebsgebundene Wiederholungsimporte ergänzt. Details und Live-Abnahmegrenzen in den Projektständen Zentrale, Judith und Friedrich. Judith AI unverändert.

### Automatischer Abnahmenachweis PR #79
- [Mobile-CI 42065717559](https://github.com/MarkusRuess/gastropilot-app/actions/runs/42065717559) erfolgreich auf `0c5852478cc4d20f4141b057d2e79da1e88de4cc`: 18 Komponenten-/Hashszenarien in Chromium und WebKit, je Judith/Friedrich bei 390px mit Touch; Kamera-/Galerie-Dateidialog, Auswahlübernahme, Leeren, Enter/Leertaste, betriebsgebundener Wiederholungsimport. Zusätzlich Inline-/Edge-Syntax und 19 Belegseitentests erfolgreich.
- Erste Zusatztestausführung scheiterte am unvollständigen Testaufbau (deaktivierter Leeren-Button); Test verwendet inzwischen unveränderte echte `drawQueue`-Funktion. Kein zusätzlicher App-Fehler und keine Neuentwicklung.
- Veröffentlichung über vorhandenen Pages-Workflow nach Merge von [PR #79](https://github.com/MarkusRuess/gastropilot-app/pull/79), bestehender Link `https://markusruess.github.io/gastropilot-app/`, Bereich Betrieb → Hochladen. Aktueller Merge-/Deploymentnachweis im PR.
- Keine vollständige Live-Fertigmeldung: physisches Smartphone, angemeldeter Upload, echte OCR und anschließende Datenpersistenz bleiben offen.

- Paralleler zweiter CI-Lauf zeigte einen intermittierenden Fokus-/Dateidialog-Timeout im Tastatur-Test nach Dialogabbruch. Tastaturtests deshalb in frischen isolierten Seiten ausgeführt; Touch-Tests und App-Code unverändert. Erneute CI vor Merge erforderlich.


## 2026-11-05 – Button HOCHLADEN: reproduzierter Fehler
`gpUploadShortcut` öffnete den äußeren Detailbereich, ließ aber `intake.mobileHidden` aus `showMobilePanel('monthlyReference')` bestehen. Deshalb blieb der Upload am Handy (max. 680px) unsichtbar. Korrektur: `openArea('upload')` entfernt diese Klasse nur am bestehenden Uploadbereich. Keine Änderung an OCR, Uploadverarbeitung, Betriebszuordnung, Datenbank oder Berechtigungen.
Vorher scheiterten zwei neue Regressionstests (Judith/Friedrich); nachher bestanden 55 Programmtests und Inline-/Edge-Syntax. Bestehender Browsertest prüft zusätzlich echten HOCHLADEN-Klick, sichtbaren Uploadbereich und erneutes Öffnen für beide Betriebe bei 390/1200px. Prüfungen im bestehenden Workflow qa-friedrich-stock.yml gebündelt; experimentellen separaten Picker-Workflow entfernt. Aktueller Prüf-/Veröffentlichungsnachweis in PR #79. Echte angemeldete Kameraaufnahme/OCR/Persistenz bleiben bis tatsächlicher Bedienprüfung offen.


### Veröffentlichungsnachweis HOCHLADEN – 2026-11-05
- PR [#79](https://github.com/MarkusRuess/gastropilot-app/pull/79) zusammengeführt; Produktivcommit `b681a564481828a970d60ac5914268b34203a3be`.
- [CI vor Merge](https://github.com/MarkusRuess/gastropilot-app/actions/runs/42070264088) und [CI nach Merge](https://github.com/MarkusRuess/gastropilot-app/actions/runs/42070535454) erfolgreich: 55 Programmtests, Syntax und tatsächliche HOCHLADEN-Browserklicks im bestehenden Cockpit für Judith/Friedrich bei 390/1200px. Initial ausgeblendeter Upload wird sichtbar und lässt sich erneut öffnen. Browser verwendet isolierte Testdaten, keine produktive Anmeldung.
- [Pages-Deployment](https://github.com/MarkusRuess/gastropilot-app/actions/runs/42070535439) erfolgreich; zusätzlicher Pages-Lauf 42070535186 ebenfalls erfolgreich. Bestehender Link unverändert: `https://markusruess.github.io/gastropilot-app/`.
- Tatsächlich ausgeliefertes Live-HTML per HTTPS geladen und bytegenau mit dem getesteten index.html verglichen: identisch; SHA-256 `f10e536bd311ccc7db6e04651a7598f02c6c618df51adb75c2eedff63a83913c`. HOCHLADEN-Korrektur und native Fotoauswahl enthalten.
- Technische Veröffentlichung bestätigt; vollständige angemeldete Smartphone-Kameraaufnahme/OCR/Persistenz weiterhin nicht behauptet. Keine Betriebsdaten-/Berechtigungsänderung; Judith AI unverändert.
**2026-11-18 Friedrich Z 1867:** Drei Chat-Originalseiten vom Geschäftstag 17.11. belegen 1.513,60 € brutto. Am 18.11. noch kein Pilot-Upload oder Abschluss in Supabase. Friedrich-Zahlartenprüfung für auf Seiten 2/3 geteilte Bar-/Karten-/Gratiszeilen korrigiert und lokal getestet; produktive Veröffentlichung und erneuter echter Upload gesondert nachweisen. Siehe `PROJEKTSTAND_FRIEDRICH.md`.

**2026-11-19 Friedrich Z 1868:** Originaltag 18.11.2026, 2.049,50 € und 66 Artikelzeilen einmalig originalgeprüft gebucht; drei Chat-Fotos referenziert. Z 1867 blieb ohne Doppelbuchung. PR #135 nach CI in `main`, Supabase `analyze-receipt` v62 ACTIVE. Automatischer neuer Upload und angemeldete Live-Kalenderansicht noch offen. Siehe `PROJEKTSTAND_FRIEDRICH.md`.


**2026-11-20 Friedrich Z 1869:** Geschäftstag 19.11.2026, 1.708,60 € und 65 Artikelzeilen aus drei Chat-Originalfotos einmalig in Supabase gebucht und gegen 10-/20-%-Steuergruppen sowie Bar/Karte geprüft. App-Upload/angemeldete Kalenderansicht nicht live bestätigt. Siehe `PROJEKTSTAND_FRIEDRICH.md`.


## 2026-11-30 – Judith AI Fotoannahme
- PR #252 auf `main` veröffentlicht. Live-App zeigt getrennte Aktionen für offene Anfrage und verbindlich bestätigten Auftrag.
- Supabase-Foto-Edge-Function Version 8 ACTIVE; JWT erforderlich. Featurelimit 15 €/Monat, globale kostenpflichtige KI weiterhin gesperrt.
- GitHub Pages, Browser-Smoke und Judith-/Kalender-/Archiv-/Registry-/Testprüfungen grün.
- Vollständiger Foto-Extraktionslauf mit echtem Upload noch nicht nachgewiesen; Details und Grenze siehe [Judith-AI-Projektstand](PROJEKTSTAND_JUDITH_AI.md).
