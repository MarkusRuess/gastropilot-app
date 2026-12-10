## 2026-11-30 – Stundenumsätze Friedrich
Betreiberfreigabe: vorhandener Stoßzeitenbereich zeigt 24 Monatsstunden, Summe und Spitzenstunde aus monthly_hourly_sales, ausschließlich Friedrich, lesend, mit Monats-/Mandantenwechsel-Schutz und Fehleranzeige. Bestehende Owner-RLS bestätigt. November: 24 Werte, 47.199 EUR per SQL bestätigt. Codecommit 84dcddca, zurückgelesen; CI, Pages und angemeldete Liveprüfung offen. Keine weiteren Datenänderungen, keine KI-Kosten. Zentrale Wissensabfrage ohne passende BONit-Regel.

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

## 2026-11-27 – Live-Abnahme Steuerberater-Kachel
Betreiber-Screenshot 12:57:47 bestätigt die sichtbare Friedrich-Kachel im gemeinsamen Hauptdashboard: offizieller Gesamtwert, Erträge, zwölf Monatswerte, grüne Gestaltung, Ziel 55.000 EUR; Judith-Kachel weiterhin sichtbar. Automatischer Neuimport und vollständiger Kostenabgleich weiterhin offen; keine unabhängige Browser-/CI-Abnahme.

## 2026-11-27 – Steuerberater-Kachel Friedrich
Original LMG Periodensaldenliste 30.09.2026 geprüft; 11 vorhandene Monate abgeglichen, sechs September-Kennzahlen ausschließlich Friedrich konfliktfrei ergänzt. Offizieller Gesamtwert in Notiz des neuen Ergebnisdatensatzes gespeichert, da bestehender Metric-Check keinen separaten Schlüssel erlaubt; Rundungsdifferenz zu Monatswerten 1 EUR. Dashboard-Kachel getrennt von Judith, Geschäftsjahr Oktober–September, Commit e2f3031 und ce2a6d8. Code zurückgelesen; CI, Pages und angemeldete Liveprüfung nicht bestätigt. Automatischer Neuimport, vollständige Einzelkonten und kalkulatorischer Abgleich noch offen. Keine bestehenden Beträge überschrieben.

## 2026-11-27 – Kompakte Umsatzgrenzen im Dashboard
Betreiberfreigabe nach Layoutvorschlag: fünf Planstufen 35/40/45/50/55 Tsd. EUR mit Ergebnissen −1446/+1736/+4918/+8100/+11282 EUR und Ampel neben Zielquote; höchste erreichte Stufe markiert, mobil umbruchfähig. Nur Friedrich, keine DB-Änderung; Planwerte ausdrücklich kein Ist-Gewinn. Commit b4c0546 auf main; Code zurückgelesen, Stufenlogik für 40.263,20 EUR geprüft. Browser/CI/Pages nicht bestätigt. Monatsziel 55.000 EUR zuvor vom Betreiber per Screenshot live bestätigt.

## 2026-11-27 – Monatsumsatzziel 55.000 EUR
Betreiberauftrag: Friedrich-Bruttoziel in gp_revenue_targets von 50.000 auf 55.000 EUR geändert und zurückgelesen. Dashboard index.html Commit 3466d3d: Friedrich 55.000, gemeinsames Ziel 115.000, Judith unverändert 60.000. Code zurückgelesen; keine Umsatzbuchungen verändert. CI/Pages und angemeldete Liveansicht noch nicht bestätigt.

## 2026-11-21 – Lachs-Baguette Rezept-EK in Friedrich Supabase hinterlegt
Nach Betreiberauftrag in `public.gp_article_costs` für Friedrich (`6a5484d1-daf6-4263-897d-24cdf536aa29`) Artikel `Lachs Baguette` **nur falls nicht vorhanden** angelegt: `cost_net=1.144470`, `cost_basis=recipe_estimate`, detaillierte Quellnotiz. Berechnung 25 g Lachs zu 31,50 EUR/kg + 1/8 gewichtetes Annamühle-Baguette (131×2,38 + 17×1,96)/148 + 5 g Steirer Kren zu 13,10 EUR/kg laut Screenshot (Netto-Annahme). Ob Steirer Kren dem verwendeten Oberskren entspricht, ist nicht bestätigt; fehlende Garnitur/Verluste nicht eingerechnet. Keine Lager- oder Buchhaltungsbuchung, keine Änderung an Judith. Datenbank-Insert bestätigt, aber keine Live-UI-Prüfung/Deployment bestätigt.

## 2026-11-21 – Betreiberfreigabe: gewichteter Baguette-EK
Betreiber bestätigt für Lachs-Baguette: Annamühle Baguette 300 g und Baguette mittel je nach Verfügbarkeit; **gewichteter Durchschnitt anhand Rechnung 41761** (Oktober 2026). 131×2,38 EUR netto + 17×1,96 EUR netto = 345,10 EUR / 148 Stück = 2,33175676 EUR netto je ganzes Baguette. Bei 8 Portionen = 0,2914696 EUR je Portion. Lachs 25 g zu 31,50 EUR/kg = 0,7875 EUR. **Vorläufiger Rezepturteilbetrag 1,0789696 EUR ≈ 1,08 EUR netto je Lachs-Baguette, zuzüglich 5 g Oberskren** (EK nicht bestätigt). Gewichtung beruht auf Oktober-Einkaufsmengen, nicht auf belegtem tatsächlichem Verbrauch. Kein vollständiger Wareneinsatz, keine Umsatzsteuerquote. Keine Lager-/Buchhaltungsbuchung, kein Live-Test.

## 2026-11-21 – Ø Tagesumsatz: einzeilige Zahl
Ausschließlich die Kachel „Ø Tagesumsatz“ unter Friedrich → Tagesabschlüsse angepasst: Betrag bleibt per `white-space:nowrap` auf einer Zeile; Schriftgröße und rechte/seitliche Abstände für Desktop und Mobilansicht gezielt reduziert. Keine Änderung an übrigen Kacheln, Berechnung, Beträgen oder Daten. Commit `008cdff`. Inline-Skript-Syntaxprüfung erfolgreich; angemeldete Liveansicht nicht geprüft.

## 2026-11-21 – HOFER Barbon vom 20.11.2026 (12:32)
Originalfoto vom Betreiber. HOFER KG Baden, 52 Artikel, **149,50 EUR brutto bar bezahlt**. Steueraufteilung laut Bon: A 10 % 60,75 EUR netto + 6,08 EUR USt; B 20 % 68,68 EUR netto + 13,74 EUR USt; C 0 % 0,25 EUR netto (Einwegpfand). Summe 129,68 EUR netto + 19,82 EUR USt. Zuordnung: Lebensmittel/Getränke Wareneinkauf, Kerzen/Hygiene Betriebsmaterial, Pfand separat. Belegdatum 20.11.2026, Fiskalsequenz 5127, Kassenidentifikation 633/048. Lesende Prüfung `documents` für Friedrich/HOFER/2026-11-20 ohne Treffer; keine Buchung durchgeführt und keine Live-Prüfung. Barzahlung bei späterem Bankabgleich nicht erneut als Zahlung buchen.

## 2026-11-21 – Annamühle Originalrechnung 41761 (31.10.2026)
Vom Betreiber bereitgestellte fünfseitige Originalrechnung Backhaus Annamühle GmbH an Brot & Wasser RA GmbH, Lieferzeitraum 01.–31.10.2026, geprüft. Baguette 300 g: 131 Stück, Listenpreis 3,40 EUR/Stück, 30 % Rabatt, Endpreis 311,78 EUR netto, also 2,38 EUR netto/Stück; bei 8 Portionen 0,2975 EUR/Portion. Baguette mittel: 17 Stück, Listenpreis 2,80 EUR, 30 % Rabatt, Endpreis 33,32 EUR netto, also 1,96 EUR/Stück; bei 8 Portionen 0,245 EUR/Portion. Gesamtrechnung 879,28 EUR netto / 924,22 EUR brutto. Lachs-Baguette bei *vorläufig angenommener* 300-g-Sorte: 25 g Transgourmet-Lachs 0,7875 EUR + 1/8 Annamühle Baguette 0,2975 EUR = 1,085 EUR netto ohne 5 g Oberskren und sonstige Zutaten. Baguettesorte noch nicht bestätigt; Oberskren-EK fehlt. Nur Kalkulationsreferenz, keine automatische Lager-/Kostenbuchung und keine Live-Änderung.

## 2026-11-21 – Lachs-Baguette: Betreiber-Rezeptur für kalkulatorischen Wareneinsatz
Vom Betreiber bestätigt: 1 Portion Lachs-Baguette = 1/8 eines ganzen Baguettes (Lieferant Der Mann oder Annamühle), 5 g Oberskren, 25 g Lachs Transgourmet (2 Scheiben zusammen). Transgourmet-Lachs netto 31,50 €/kg, somit 25 g = 0,7875 € netto. Baguette- und Oberskren-Netto-EK sind derzeit nicht verifiziert; kein vollständiger Wareneinsatz oder 26-%-Vergleich behaupten. Die aktuelle Abfrage `gp_article_costs` lieferte keine passenden Lachs-/Baguette-/Oberskren-Kosten. Keine erfundenen Preise, keine Buchungen, keine Änderung an Judith. Rezeptur ist dokumentiert, aber noch nicht in der App als vollständig kalkuliert hinterlegt; kein Live-Test.

## 2026-11-21 – Kalkulatorischer WE: QA-Hinweis zur Steuerunsicherheit
QA-Branch `qa/automated-checks-20261102`, Commit `12b367d9`: vorhandene Rentabilitätsanzeige kennzeichnet nun die 20-%-Steuerannahme und unvollständige Rezepturkosten ausdrücklich als vorläufig. Es handelt sich **nicht** um eine 10-/20-%-Artikelsteuerzuordnung oder fertige 26-%-Gesamtquote. Eine Änderung an `index.html` im produktiven Branch wurde nicht vorgenommen; kein automatischer Test und kein Live-Test nachgewiesen. GitHub-Konflikt beim ersten Versuch wurde durch gezieltes Lesen/Schreiben des QA-Branch behoben. Keine Betriebsdaten geändert, Judith nicht geändert.

## 2026-11-21 – Top-30 kalkulatorischer Wareneinsatz: Codeprüfung
Im aktuellen `index.html` ist `drawProfitability()` bereits vorhanden: Artikelkosten werden über `gp_article_costs` mit BONit-Top-30 gruppiert; fehlende Kosten werden ausgeschlossen. **Kritischer Fehler vor Freigabe:** `const revenue=x.gross/1.2` setzt pauschal 20 % USt an; Speisen können 10 % haben. Die Anzeige meldet zwar Näherung, kann aber für gemischte Steuergruppen keine belastbare 26-%-Quote liefern. Vor Korrektur sind Bonit-Steuergruppen je Artikel und Rezeptur-Vollständigkeit zu prüfen. Keine produktive Codeänderung, keine Datenänderung, kein Live-Test; Judith unverändert.

## 2026-11-21 – Kalkulatorischer Wareneinsatz: Transgourmet-Netto-Referenzpreise
Beginn der getrennten Rezeptur-/Wareneinsatzprüfung ohne Lager- oder Buchhaltungsbuchung. Aus Lieferschein 8919650 (20.11.) nach Betreiberbestätigung netto: Philadelphia Classic 1,65 kg / 18,00 € = 10,9091 €/kg; Gervais 1 kg / 11,42 €; Lachs TK 40 × 25 g / 31,50 € = 31,50 €/kg (Portion 25 g = 0,7875 €); Crodino Rosso 3 × 0,175 l / 4,47 € = 1,49 €/Flasche; Freixenet Italian Spumante Rosé 0,75 l / 7,75 € = 1,0333 € je 0,1 l; Canella Prosecco 0,75 l / 8,24 € = 1,0987 € je 0,1 l. Achtung: Produktvarianten und ältere Rechnungspreise in `gp_article_costs` dürfen nicht stillschweigend überschrieben werden; reine Warenkosten, keine Garnitur/Verlust-/Schwundannahmen. DB-Schema `gp_article_costs` und `sales_items` geprüft; `sales_items` hat für Friedrich bei dieser Abfrage keine Verkaufszeilen geliefert, daher derzeit keine verifizierbare Gesamt-Wareneinsatzquote aus diesen Daten. Keine neuen Kosten-/Lagerbuchungen, keine Veröffentlichung, Judith unverändert.

## 2026-11-21 – Transgourmet 12 Lieferscheine: Datenbank-Vorabgleich
Friedrich `gp_f_stock_lines` enthält derzeit **772** Zeilen. Suche nach den zwölf Lieferscheinnummern in `source_key` ergibt **0 direkte Treffer**. Dies ist ausdrücklich **kein Nachweis fehlender Buchungen**, da vorhandene Rechnungsimporte andere Schlüssel benutzen können. Eine sichere Übernahme erfordert Abgleich der Lieferanten-/Artikelnummer, Rechnungsbelege und Einheitenkonversion; die 12 XLSX sind bereits im Chat vorhanden und müssen nicht erneut hochgeladen werden. Keine neuen Lagerbuchungen, keine Preisüberschreibungen und keine Änderungen an Judith. Kein Live-Test.

## 2026-11-21 – Transgourmet: 12 Excel-Lieferscheine vollständig ausgelesen und summiert
Direkt aus den 13 hochgeladenen XLSX-Dateien (davon `8896694.xlsx` und `8896694-2.xlsx` inhaltlich doppelt) die 12 unterschiedlichen Belege anhand Art.-Nr., Artikel, Geliefert, EH, Einzelpreis, Total geprüft. **267 Positionen, 9.065,39 EUR netto** (vom Betreiber ausdrücklich bestätigt). Belege: 8841358 (12 Pos./563,67 €), 8850081 (1/22,11 €), 8856222 (29/1.169,86 €), 8865081 (38/1.193,72 €), 8871385 (35/988,03 €; 2 Nullpositionen), 8882689 (14/448,11 €), 8891146 (24/1.026,24 €), 8896694 (23/834,91 €), 8904963 (39/1.021,47 €), 8910310 (1/14,74 €), 8910712 (29/777,14 €), 8919650 (22/1.005,39 €; 1 Nullposition). Die Spalten enthalten teilweise Kartonmengen und Stückpreise; `Geliefert` darf nicht pauschal als Basiseinheit gebucht werden. Die bestehende Friedrich-Datenbankstruktur `gp_f_stock_lines` und `gp_purchase_price_queue` wurde lesend geprüft. Noch kein Produkt-/Rechnungs-Matching und keine sichere automatische Lagerverbuchung nachgewiesen, deshalb **keine Bestands- oder Kostenbuchungen**; Judith unverändert. Live-App nicht geprüft.

## 2026-11-21 – Transgourmet 8919650: Preisbasis netto vom Betreiber bestätigt
Betreiber bestätigt ausdrücklich: **alle Preise des Transgourmet-Excel-Exports sind netto**. Damit können Positionseinzelpreise und Fakturapreise für Friedrich ohne Brutto-Umrechnung als Netto-EK-Basis verwendet werden. Steuersätze bleiben bis zum Rechnungsabgleich offen. Pfand, TG-Transportmaterial und Kontaktgrill getrennt vom Warenverbrauch; 0-Mengen ohne Lagerzugang; Duplikatschutz zwischen Shopauftrag, Lieferschein und Rechnung zwingend. Diese Bestätigung wurde dokumentiert; keine Änderung an bereits gespeicherten Artikelkosten, keine Lager-/Rechnungsbuchung, keine Live-Veröffentlichung.

## 2026-11-21 – Transgourmet Excel-Export Lieferschein 8919650 geprüft
Original `Bestellung_8919650.xlsx` (Kunde 5290994, 20.11.2026, 22 Positionen) eingelesen. Spalten: Art. Nr., Artikelbezeichnung, Geliefert, EH, Einzelpreis, Total. Besonderheiten: Karton Wein 1 KT = 6 FL (z.B. 2 KT Mayer/Pfaffl = 12 FL); 0 PK Neni Hummus = kein Zugang; Einwegpfand und TG-Transportmaterial getrennt, Kontaktgrill Anlage/Ausstattung. Excel enthält weder Umsatzsteuersätze noch explizite Brutto-/Netto-Angabe. Keine automatische Buchung, da Lieferschein und bereits vorhandene Rechnung/Bestellung doppelte Wareneingänge verursachen könnten. Zuordnung und eindeutiger Importbelegschlüssel vor produktivem Import nötig. Keine Judith-Änderung, kein Deploy/Live-Test.

## 2026-11-21 – Aperol und Sarti: 5 cl Soda je Glas bestätigt und gespeichert
Betreiber bestätigt beide Rezepturen mit 6 cl Aperol bzw. Sarti, 9 cl Frizzante, **5 cl selbst erzeugtem Soda** (statt 3 cl), 4 selbst erzeugten Eiswürfeln und 1 Scheibe Orange oder Limette. In `gp_article_costs.source_note` für die beiden Friedrich-BONit-Artikel dauerhaft hinterlegt. Vorläufige Netto-EK unverändert (Aperol 0,97725 €, Sarti 2,00925 €), da Soda bisher ohne Kostenansatz kalkuliert; Garnitur/Eis/Eigenkosten und Schwund weiterhin offen. Supabase-RETURNING für beide Datensätze erfolgreich, kein Frontend-Deploy, kein Browser-Live-Test; keine Judith-Änderung und keine Lagerbuchung.

## 2026-11-21 – Aperol/Sarti Garnitur ergänzt
Betreiber bestätigt je Spritzer 4 selbst erzeugte Eiswürfel und 1 Scheibe Orange oder Limette. Die beiden bestehenden Friedrich-Artikelkosten (`Aperol Spritzer` 0,97725 € und `Sarti Spritzer` 2,00925 € netto) wurden NICHT verändert; in `gp_article_costs.source_note` ist die Garnitur und der offene Frucht-/Eis-/Soda-Kostenansatz dokumentiert. Vorhandene Annahmen 6 cl Likör, 9 cl Frizzante, 3 cl Soda bleiben vorläufig, bis Betreiber bestätigt. Keine Lagerbewegungen oder Judith-Änderungen. Supabase-Update durch RETURNING bestätigt; Live-App nicht geprüft.

## 2026-11-21 – Transgourmet-Screenshots 9 Festpreise abgeglichen
Neun konkrete Preise aus den vier Friedrich-Screenshots geprüft. Sieben waren in `gp_article_costs` bereits vorhanden (Coca-Cola 1,09 €, Höllinger Apfelsaft 2,03 €, Gösser Naturgold 1,32 €, Gösser Naturradler 1,32 €, Aumann Harterberg 20,19 €, Aperol 13,92 €, Campari 17,57 €); keine Doppeländerung. Neu gespeichert: `Crodino Rosso 0,175l` 1,40 €/Flasche (4,20 €/3er-Pack) und `Thomas Henry Tonic Water 0,2l` 0,93 €/Flasche, jeweils als vorläufige Preislistenreferenz (`recipe_estimate`, nicht Rechnungsbeleg). Bereits vorhandene generische Crodino-Rezeptur (anderer älterer Preis) nicht automatisch überschrieben, da Varianten-/Rezepturabgleich offen. „ab“-Preise konsequent ausgeschlossen. Keine Lager- oder Rechnungsbuchung, keine Änderungen Judith/Judith AI. Supabase-Schreibantwort bestätigt, angemeldeter Live-Test noch offen.

## 2026-11-21 – Transgourmet-Rechnungen Friedrich: Quellenprüfung, keine unsichere Überschreibung
Vorhandene Originaldateien `Transgourmet-Rechnung 0036504468.PDF` (31.10.2026, netto 902,13 €, 3 Seiten) und `0036457869.PDF` (26.09.2026, netto 899,66 €, 2 Seiten) geprüft. Oktoberpositionen u.a. Gösser Naturradler 1,40 €/0,33l, Aumann Harterberg 21,48 €/0,75l, Canella 8,24 €/0,75l, Freixenet Rosé 7,75 €/0,75l, Keringer Heideboden 7,80 €/0,75l, Neumeister GB 14,26 €/0,75l, Pfaffl GV 5,70 €/0,75l, Taittinger 48,41 €/0,75l, Höllinger Apfelsaft 2,16 €/l, NÖM Milch 1,25 €/l, Abrahams TK-Lachs 31,50 €/40x25g. Bereits hinterlegte Artikelkosten für mehrere Weine/Produkte unterscheiden sich (teils neuerer Rechnungsstand, teils älterer anderer Beleg); daher keine pauschale Überschreibung ohne belegdatierte Preis-Historie. Septemberrechnung hat keine einzelnen Lieferartikel auf den vorhandenen Seiten, nur Sammelbeträge und Gebinderetoure. Keine Änderungen an Betriebsdaten; nächste Umsetzung: belegdatierte Einkaufspreise mit Lieferantenartikelnummern speichern und Rezeptur-/BONit-Verknüpfung nur bei sicherer Identität. Judith-Dokumente ausdrücklich nicht verwendet.

## 2026-11-21 – Del-Fabro-Rechnungen vollständig für Artikel-EK ergänzt
Die beiden vorhandenen Originalrechnungen 9637836055 (29.10., 8 Warenpositionen) und 9637842616 (19.11., 3 Warenpositionen) für Friedrich ausgelesen und ihre rabattierten Netto-Einkaufspreise in `gp_article_costs` ergänzt/aktualisiert: Canella Prosecco 10,3017 €/0,75l, Freixenet Rosé 9,08 €/0,75l, FX Pichler Unendlich 198,78 €/0,75l, Hirtzberger Grauburgunder Smaragd 37,10 €/0,75l, Rotes Tor 22,52375 €/0,75l, Honivogl Smaragd 83,11 €/0,75l, Riesling Setzberg 38,06 €/0,75l, Averna 18,93 €/1l. Für identifizierte BONit-Namensvarianten exakt passende Artikelkosten hinterlegt; Freixenet Rosé 0,1l als vorläufige Rezepturkalkulation 1,21067 € netto/Glas (ohne Schwund). Originalrechnungen bleiben unverändert, keine zusätzlichen Lagerzugänge oder Kostenbuchungen. Rechnungstransportpauschale von 4,50 € je Rechnung nicht auf Artikel verteilt. Nicht nachgewiesene Zuordnungen (insbesondere Canella vs. andere Prosecco-Marken und Averna Sour mit weiteren Zutaten) bewusst nicht geschätzt. Supabase-Schreibantworten geprüft; angemeldete Live-App-Prüfung noch offen.

## 2026-11-21 – Hirtzberger Rotes Tor: Del-Fabro-EK der Top-30-Kalkulation zugeordnet
Originalrechnung Del Fabro Kolarik Nr. 9637842616 vom 19.11.2026 (8 Flaschen Hirtzberger Grüner Veltliner Federspiel Rotes Tor 2025 à 0,75 l, netto 180,19 € nach Rabatt) aus vorhandener Nutzerdatei geprüft. Artikelkosten in `gp_article_costs` ausschließlich für Friedrich auf 22,52375 € netto/Flasche mit `cost_basis=invoice` und Rechnungsreferenz gesetzt. BONit-Artikelname exakt zugeordnet, 6 Novemberverkäufe zu je 58 € brutto vorhanden. Keine neue Einkaufs-/Lagerbuchung, kein Eingriff in Judith. Wareneinsatz der 6 Flaschen 135,14 € netto; Nettoverkauf bei 20 % USt 290,00 €; vorläufiger DB 154,86 € und WE-Quote 46,6 %, ohne weitere Kosten. Supabase-Schreibantwort bestätigt, authentifizierte Browseransicht noch offen.

## 2026-11-21 – Friedrich Top 30 um Wareneinsatzquote und Deckungsbeitrag erweitert
In `index.html` (Commit `2f250c6`) Top-30-Artikelkarten um kumulierten Wareneinsatz netto, vorläufige Wareneinsatzquote und vorläufigen Deckungsbeitrag netto erweitert. Bestehende `gp_article_costs` werden je BONit-Variante mit verkaufter Menge multipliziert; fehlende EK bleiben offen. BONit-Variante `Cappucino` wird zur bereits hinterlegten `Cappuccino`-Kalkulation zugeordnet; `Espresso klein` zu `Kleiner Schwarzer`, ohne Ursprungsbuchungen zu verändern. Steuergruppen sind auf Artikelebene noch nicht gesichert: Quote und DB ausdrücklich mit pauschaler 20-%-USt-Näherung markiert, daher nicht als geprüfte Nettoergebnisse verwenden; Personalkosten und Fixkosten fehlen. Nur Friedrich-Anzeige; Judith und Judith AI unverändert. Code nach Commit zurückgelesen und Vorhandensein der Ergänzungen geprüft; automatisierte JS-/Browser-Tests, GitHub-Pages-Auslieferung und angemeldeter Live-Test noch offen.

## 2026-11-21 – Kaffeekalkulation Friedrich produktiv in Supabase erfasst
Auf ausdrückliche Freigabe „go live“ sieben ausschließlich Friedrich zugeordnete Netto-Artikelkosten in `gp_article_costs` per `ON CONFLICT (business_id,article_name)` angelegt bzw. aktualisiert: Kleiner Schwarzer 0,2856 €, Großer Schwarzer 0,5712 €, Kleiner Brauner 0,300736 €, Großer Brauner 0,601472 €, Verlängerter 0,2856 €, Melange 0,36128 €, Cappuccino 0,383984 €. Basis: Illy 35,70 €/kg, HOFER Milch 12 l/9,99 € brutto mit 10 % USt, 8 g bzw. 16 g Kaffee, 20/40/100/130 ml Milch laut abgestimmter vorläufiger Rezeptur; Brauner ausschließlich Milch, kein Obers. `cost_basis=recipe_estimate`; Zucker, Schwund, Energie und weitere Nebenkosten nicht enthalten. Keine Rechnungs-, Lager- oder Verkaufsbuchung; Judith/Judith AI unverändert. Supabase-Schreibantwort bestätigte sieben Zeilen. Bestehende Friedrich-Wareneinsatzanzeige verwendet `gp_article_costs` für passende BONit-Artikel. Angemeldete Live-UI und tatsächlicher Browserabruf noch nicht nachgewiesen; eine neue Frontend-Veröffentlichung war für diese Datenaktualisierung nicht erforderlich.

## 2026-11-21 – Brau-Union-Rechnung: zwei gesicherte Fotos noch nicht erkannt
Supabase-Leseprüfung: Friedrich hat zwei Uploads vom 21.11. (11:57:22 und 12:10:47 Ortszeit), beide `documents.other/pending`, `import_warning=Original gesichert; Erkennung ausstehend.` Kein Beleg wurde daraus gebucht. Der Archiv-Wiederanlauf wählte bisher nur die neueste Fotogruppe; deshalb kann ein älteres Einzelfoto unerledigt bleiben. Commit `a0a9feb` ergänzt in den letzten Uploads **je pending/error-Friedrich-Foto** einen gezielten Knopf „Dieses Foto jetzt auslesen“. Er lädt das vorhandene Original aus `invoice-originals` und nutzt `process()` mit der bestehenden SHA-256-Deduplizierung und Rechnungs-Zahlungsstatusabfrage. Keine Datenbank-Schreiboperation durch die Entwicklung; Judith unverändert. **Offen:** Browser-Syntax-/CI-Tests, GitHub-Pages-Auslieferung, angemeldete Liveausführung und tatsächliche Rechnungsbuchung. Das Foto wurde nicht durch den Connector selbst OCR-gelesen.

## 2026-11-21 – Hängende Friedrich-Ansicht: automatischen OCR-Wiederanlauf beim Öffnen deaktiviert
Nach Meldung, dass die Seite nicht mehr lädt, wurde im aktuellen `index.html` festgestellt, dass `openBusiness()` im `finally` eine automatische Archiv-/OCR-Wiederaufnahme anstößt. Diese Kopplung ist mit Commit `49f521a` entfernt: Die Ansicht startet keine aufwendige Dokumentverarbeitung mehr beim Öffnen; die explizite Schaltfläche „Gesicherte Fotos gemeinsam erkennen“ bleibt erhalten. Keine Datenbankänderung; gesicherte Fotos bleiben erhalten; Judith unverändert. **Nachweisgrenze:** Code auf GitHub gespeichert, Live-Browser-/iPhone-Test und Pages-Auslieferung noch nicht bestätigt. Ursache des konkreten Hängers ohne Browserlogs nicht endgültig bewiesen.

## 2026-11-21 – Einzelnes gesichertes Foto erneut verarbeiten
Screenshot und Supabase bestätigen für 21.11. 11:57 Uhr ein gesichertes Friedrich-Original mit `other/pending`, ohne Erkennung. Code-Ursache: `retrySavedPhotoGroup()` brach bei weniger als zwei Fotos ab, obwohl der Upload auch einzelne Rechnungsfotos zulässt. Commit `e55c102` erlaubt die Wiederaufnahme eines einzelnen Originalfotos über den bestehenden `process()`-Einzeldokumentpfad; die vorhandene SHA-256-Deduplizierung in `secureOriginal()` wird weiterverwendet. Kein SQL-Schreibzugriff, keine Änderungen an Judith. **Status:** GitHub-Code geändert; automatische Tests, GitHub-Pages-Auslieferung und angemeldete Live-Wiederaufnahme des konkreten Fotos noch nicht nachgewiesen. Das bestehende Foto bleibt `pending`, bis die Wiederaufnahme tatsächlich ausgeführt wurde.

## 2026-11-21 – Fehlende November-Steuergruppen in Friedrich ergänzt (nur Anzeige)
Ursache: Die Tagesabschlussansicht las 10/20-%-Steuergruppen nur aus `tax_breakdown` und ignorierte bei älteren Friedrich-BONit-Abschlüssen die bereits gespeicherten `raw_data.gross_10_percent`/`gross_20_percent`. In `index.html` Fallback für diese Original-Bruttogruppen ergänzt: Nettowerte werden aus den Steuersätzen berechnet und nur nach Brutto-/Nettoabgleich mit dem betreffenden Geschäftstag berücksichtigt. Für 05.11. existiert die passende Steueraufteilung im bereits vorhandenen `documents`-Archiv (Status `auto_review`); diese wird nur bei Übereinstimmung mit dem BONit-Tagesabschluss verwendet, ohne Archivstatus zu verändern. 13.11. bleibt ausgeschlossen: BONit-Bruttogruppen summieren sich auf 2.261,40 EUR statt 2.311,40 EUR; der Archivbeleg weist zusätzlich eine nicht abschließend geprüfte 0-%-Gruppe von 50 EUR aus. Keine erfundenen oder doppelt gebuchten Steuerwerte. Offene Geschäftstage werden in der Steuer-Notiz genannt. Commit `5e5d6bd`; alle 27 Inline-Skripte auf Syntax geprüft (keine Fehler). Produktiver Browser-Livetest nicht nachgewiesen. Supabase-Daten unverändert; Judith unberührt.

## 2026-11-18 – Freigegebene Umsatzskizze: Icon- und Layout-Fix
Der Live-Screenshot zeigte fehlerhafte geometrische Platzhalter statt der Symbole der freigegebenen Skizze. In `index.html` die CSS-Pseudozeichen entfernt und durch echte SVG-Symbole für Umsatz, Zahlungsarten, Bons, Kalender, Durchschnitt, Wareneinsatz und Steuergruppen ersetzt. Responsives Layout angepasst; dynamische Monatsüberschrift korrigiert. Die echten November-Werte, die vorsichtige Wareneinsatz-Teilquote und die bestehende Rechnungsnavigation bleiben erhalten. Commit `f458e1d`. Inline-Skripte nach dem Commit syntaktisch geprüft; angemeldete Liveansicht und End-to-End-Anmeldung nicht nachgewiesen. Keine Änderung an Datenbank, Preisen, Zahlungen oder Judith.

## 2026-11-18 – Umsatzdesign an freigegebene Grafik angepasst
Nach Gegenüberstellung von Ist-Screenshot und freigegebener Referenzgrafik wurde der Friedrich-Umsatzbereich in `index.html` erneut gestaltet: dunkelpetrolfarbener Kopfbereich mit dynamischem Auswertungsmonat, kräftigere farbcodierte Umsatzkarten, größere Kennzahlen und Symbole, kräftigere Zahlungsbalken, grün abgesetzter Wareneinsatz und stärker gegliederte Steuergruppen. Bestehende Rechnungsnavigation und echte Kennzahlen unverändert; insbesondere keine Übernahme der Beispielwerte aus der Referenzgrafik. Responsives Layout für Mobilgeräte ergänzt. Commits `246179b`, `6400cfb`, `fd8e59a`. Nach letzter Änderung nichtmodulare Inline-Skripte auf Syntax geprüft, ohne Fehler; authentifizierter Live-Browsertest weiterhin offen. Keine Betriebsdaten geändert.

## 2026-11-18 – Friedrich KPI-Design und Wareneinsatz-Teilquote
Nach Screenshot/Feedback visuelles Layout der Tagesabschluss-Kennzahlen näher an die freigegebene ruhige Skizze angepasst: weiße kompakte Karten, zurückhaltende Akzente, kleinere Schrift, optimierte Abstände und Mobilansicht. Kachel „Vorläufig · Keine“ ausgeblendet. Kalkulierter Wareneinsatz zeigt jetzt zusätzlich die rechnerische **Teilquote** aus bisher zugeordneten Artikelkosten geteilt durch BONit-Nettoumsatz, statt „Nicht belastbar“; fehlende Kalkulationen und Abdeckungsgrad bleiben ausdrücklich sichtbar. Solange Artikelkosten fehlen, wird die Teilquote **nicht** als vollständiger Wareneinsatz oder als Zielerreichung bewertet. Keine Datenbankänderung, Judith unverändert. Commit `f9a583f`. 23 Inline-Skripte nach Commit syntaktisch geprüft; angemeldeter Browser-Livetest offen.

## 2026-11-18 – Login-Blockade nach KPI-Änderung behoben
Ursache in `index.html`: Fünf als Literal `\\n` gespeicherte Zeilenumbrüche innerhalb des Hauptscripts bei `previousStartForKpi` und den zusätzlichen Supabase-Abfragen führten zu JavaScript-Syntaxfehler und verhinderten die Initialisierung der Anmeldung. Mit Commit `4ab6565` in echte Zeilenumbrüche korrigiert. Nach Commit sämtliche Inline-Skripte einschließlich Hauptscript auf Syntax geprüft; keine Syntaxfehler. Anmeldung im authentifizierten Browser und GitHub-Pages-Livebereitstellung noch nicht bestätigt. Kein Eingriff in Passwörter, Sitzungen, Supabase oder andere Betriebe.

## 2026-11-18 – Friedrich Tagesabschlüsse: neues Umsatz-KPI-Design und verkaufsbasierter Wareneinsatz
Auftrag für Friedrich in `index.html` umgesetzt (Commits `59a5a80`, `3bd51eb`, `9391881`, `7f062e1`): Kennzahlen neu gruppiert in BONit-/Rechnungs-/Gesamtumsatz, Brutto/Netto, Bar/Karte mit Prozentanteil der Zahlungsarten, Bons/Öffnungstage, Ø BONit-Bon, Ø Gesamtumsatz je Öffnungstag mit Vergleich zum Vormonat, MwSt.-Gruppen mit kurzen Produktbeispielen. Die Rechnungsumsatzkachel behält ihre bestehende Klickfunktion. Große Analyse-Schnellkacheln werden nur in Friedrichs Umsatzbereich ausgeblendet, die zugehörigen Funktionen nicht gelöscht. Wareneinsatz wird aus BONit-Artikelmengen und vorhandenen `gp_article_costs` (netto pro Artikel) kalkuliert; fehlende Artikel-EK, nicht vollständig erfasste Bon-Daten oder eine mögliche 1000-Zeilen-Abfragegrenze verhindern eine belastbare grün/rot-Bewertung. Kalkulationsabdeckung wird angezeigt, Zielquote 26 %. Wareneinsatzquote bezieht sich auf BONit-Nettoumsatz, nicht auf unbepreiste Ausgangsrechnungsartikel. Die bisherige pauschale Zuordnung sämtlicher Ausgangsrechnungen zur 10-%-Steuergruppe wurde entfernt, um falsche Steuergruppenwerte zu vermeiden. Datenbank nur lesend geprüft (100 Friedrich-Artikel-EK, darunter Schätzungen; November 986 BONit-Artikelzeilen, nur teilweise mit Kosten gematcht). Keine Buchungen oder Schemaänderungen, Judith unverändert. Alle 21 nichtmodularen Inline-Skripte wurden nach Commit auf JS-Syntax geprüft, ohne Fehler; authentifizierte Browser-/Liveprüfung und GitHub-CI nicht nachgewiesen (keine zugehörigen PR-Workflow-Läufe). 

## 2026-11-18 – Missverständliche BONit-Bon-Kennzahlen entfernt
Auf Wunsch des Betreibers wird in Friedrich unter Tagesabschlüsse die Kachel „Bezahlte Bons“ nicht mehr angezeigt: Sie basierte auf einem BONit-Teilzählfeld, obwohl alle Kassenbons bezahlt sind. Die davon abhängige Kachel „Ø Bon“ wird bis zur validierten Berechnung ebenfalls ausgeblendet. „Erfasste Bons“, Umsätze und Zahlungsarten bleiben unverändert; Judith-Anzeige bleibt erhalten. Commit `876d021`. Code zurückgelesen; Live-Browserprüfung noch offen.

## 2026-11-18 – Rechnungsumsatz ausschließlich über Tagesabschlüsse
Nutzerwunsch umgesetzt: Der Unterbereich `#salesInvoices` ist standardmäßig ausgeblendet und erscheint ausschließlich nach Klick auf die Kennzahlkachel „Rechnungsumsatz“ im Bereich Tagesabschlüsse. Automatisches Öffnen über URL-Hash entfernt; bei Bereichswechsel wird die fokussierte Rechnungsansicht geschlossen. Keine Datenänderung oder Judith-Anpassung. Commit `15ce76d`; Quellcode nach Commit statisch geprüft, angemeldeter Browser-Livetest offen.

## 2026-11-18 – Rechnungsumsatz: Designoptimierung
Nach positivem Nutzer-Screenshot wurde ausschließlich das CSS der fokussierten Friedrich-Rechnungsansicht überarbeitet: kompakte KPI-Karten mit Hervorhebung für Umsatz/offene Rechnungen, besser lesbare Tabellen, einheitliche Abstände und responsive Eingabemaske (Desktop/Tablet/Smartphone). Die CSS-Regeln sind auf `body.gp-invoice-focus:not(.gp-judith-design)` begrenzt. Keine Rechnungs-, Zahlungs-, Datenbank- oder Judith-Änderungen. GitHub-Commit `5633d08`; CSS nach Commit zurückgelesen und Selektoren/Bildschirmbreiten statisch geprüft. Browser- und authentifizierte Liveprüfung offen.

## 2026-11-18 – Rechnungsumsatz-Kachel, zweite Korrektur
Nach Nutzer-Screenshot war die Kachel im Bereich Tagesabschlüsse nicht sichtbar navigierend. `index.html` korrigiert: delegierter Klick- und Tastaturhandler an der Kachel, eigener fokussierter Rechnungsbereich innerhalb der vorhandenen Ansicht, Zurück-Schaltfläche, Direkteinstieg über `#salesInvoices`; Kalender und andere Kennzahlen werden nur während der Rechnungsansicht ausgeblendet. GitHub-Commit `a9b14d3`. Nach Commit Quellcode auf die vier Elemente geprüft. Kein Supabase-Schreibzugriff, keine Änderung an Betriebsdaten oder Judith. Authentifizierter Browser-/Live-Test noch nicht durchgeführt.

## 2026-11-18 – Fehlerkorrektur Kachel Rechnungsumsatz
Ursache: `tile()` erzeugte die Kennzahl `🔵 Rechnungsumsatz` als nicht anklickbares `div`, während die Rechnungsliste im separaten `details#salesInvoices` liegt. In `index.html` ist die Friedrich-Kachel jetzt per Klick, Enter und Leertaste mit der bestehenden Rechnungsliste verknüpft; nach Monats-Neuladen wird der Handler erneut gebunden. Keine Datenbankänderung, keine Änderung an Judith. Commit `e2b7247`. GitHub-Datei zurückgelesen und Verknüpfung statisch kontrolliert; automatisierte Browserprüfung und authentifizierte Live-Abnahme noch offen.

## 2026-11-18 – Menü Rechnungsumsatz (kleine Verbesserung)
Im bestehenden `sales-invoices.js` werden Friedrich-Ausgangsrechnungen nun mit neuestem Leistungstag zuerst angezeigt, der offene Bruttobetrag als zusätzliche Monatskennzahl ausgewiesen und ein leerer Monat verständlich gekennzeichnet. Vorhandene Rechnungen, Umsatztrennung, Berechtigungen und Datenbankschema bleiben unverändert. GitHub-Commit `8041e621`. Quellcode nach dem Commit zurückgelesen und drei Änderungen statisch geprüft; automatisierte Browser- und angemeldete Liveprüfung noch offen. Die bisherige Oberfläche liegt unter Umsatz → Ausgangsrechnungen bzw. `index.html#salesInvoices`; PDF-Erzeugung und Bankabgleich sind mit dieser Änderung nicht umgesetzt.

## 2026-11-18 – Ausgangsrechnung 19-2026 Schöggl
Nach Prüfung der vorhandenen Friedrich-Rechnungsnummern 13–18 wurde 19-2026 ausschließlich für Friedrich in `sales_invoices` erfasst: Kunde Univ.-Doz. Dr. Andreas Schöggl, Lieferdatum 12.11.2026, Rechnungsdatum 18.11.2026, 208,00 € brutto / 189,09 € netto / 18,91 € USt, Status `open`, Versand `ready`. Sieben Einzelpositionen in `sales_invoice_items`; Datenbank-Rückprüfung ergab eine Rechnung, sieben Positionen und 208,00 € Artikelsumme. Kein zusätzlicher BONit-Abschluss und keine Buchung bei Judith/Judith AI. E-Mail-Versand und angemeldete Live-UI nicht bestätigt.

## 2026-11-18 – METRO-Rechnung vom 03.07.2026
Aus Chat-Originalfoto: METRO Vösendorf Rechnung 100620028/20260703, 8 Positionen, 127,71 € netto, 23,60 € USt, 151,31 € brutto, Bankomat bezahlt. Nach Dublettenprüfung exakt ein `documents`-Beleg und eine `expenses`-Ausgabe mit Buchungsmonat Juli 2026 erfasst; Rückprüfung 1/1/151,31 €. Artikelpositionen im Beleg hinterlegt; gemischte Kosten vorläufig Kategorie `other`, keine physischen Lagerzugänge. Originalfoto nur im Chat, nicht in Supabase Storage. Keine Änderungen an anderen Betrieben. Angemeldete Live-App nicht geprüft.

## 2026-11-18 – BONit Z 1867 (Geschäftstag 17.11.) direkt aus Chat-Originalen
Drei im Chat bereitgestellte Originalfotos wurden seitenweise gelesen. 63 Artikelzeilen (26 auf Seite 1, 37 auf Seite 2; Seite 3 nur Kontrollgruppen) ergeben exakt 567,30 € bei 10 % und 946,30 € bei 20 %, zusammen 1.513,60 € brutto. BONit-Kopf: 1.304,31 € netto, 1.088,70 € bar (63 Rechnungen), 424,90 € Karte (15 Rechnungen), eine kostenlose Einladung, 79 Rechnungen. Nach lesender Prüfung auf bereits bestehende Tages- und Artikelbuchungen wurde eine gegen Doppelbuchung abgesicherte, atomare Buchung ausschließlich für Friedrich in Supabase vorgenommen: 1 Tagesabschluss und 63 Artikelzeilen. Originalfotos liegen im Chat, **nicht** im App-Storage; es wurde kein neues documents-Archivbild behauptet. Lagerverkäufe sind als Quellen verfügbar, physische Lagerabgänge nicht bestätigt. Authentifizierte Kalender-/Top-30-Liveansicht nicht geprüft. Judith und Judith AI nicht verändert. Nutzer möchte künftige BONit-Fotos direkt im Chat statt im Pilot hochladen.

## 2026-11-17 – BONit Z 1866 vom 16.11. originalgeprüft

**Friedrich-Codeänderung veröffentlicht:** [PR #133](https://github.com/MarkusRuess/gastropilot-app/pull/133) nach erfolgreichem [CI-Lauf 44049724477](https://github.com/MarkusRuess/gastropilot-app/actions/runs/44049724477) in `main` zusammengeführt (`f66afa5`). Supabase `analyze-receipt` v61 ist aktiv, JWT-Prüfung an. Der Artikeldurchlauf liest Kopf, Summenblock und Zahlarten je von der zuständigen Originalseite mit GPT-4.1 und wiederholt Artikelbilder nur bei abweichenden Quersummen; aus den unabhängigen Lesungen wird ausschließlich eine vollständig passende Kombination übernommen. Die bereits mit Artikelzeilen und Zahlungsarten abgeglichenen Steuerwerte werden im zweiten Durchlauf nicht durch eine schwächere OCR-Lesung überschrieben. 22 gezielte lokale Tests und die GitHub-CI bestanden. **Noch nicht end-to-end bestätigt:** Ein neuer dreiseitiger Upload unter angemeldeter Live-Sitzung; die Fotos Z 1866 waren vor der Veröffentlichung bereits manuell korrekt verbucht und wurden nicht nochmals gebucht. Keine Zusage einer fehlerfreien Automatik ohne diesen Nachweis.

Drei am 17.11.2026 in Friedrich hochgeladene Fotos gehören zum Geschäftstag **16.11.2026** (BONit Z 1866, Buchungen 10:31–21:35). Original: 1.581,10 € brutto, 1.366,40 € netto, 214,70 € Steuer; 10 % 644,40 €/585,82 €/58,58 € und 20 % 936,70 €/780,58 €/156,12 €. Bar 1.125,10 € (53), Karte 456,00 € (16), eine kostenlose Einladung, 70 Rechnungen. 26 Artikelzeilen auf Seite 1, 40 auf Seite 2, keine auf Seite 3; darunter fünf Nullpreiszeilen. Die Artikelsummen stimmen centgenau mit beiden Steuergruppen und dem Tagesbrutto überein.

Der automatische Originaldurchlauf verknüpfte alle drei Archivdateien und setzte das Geschäftsdatum korrekt, las aber Steuern und Zahlarten falsch, ließ drei Artikelzeilen aus und sperrte die Buchung als `auto_review`. Das bewachte Skript `sql/friedrich-z1866-reconcile.sql` hat nach Originalabgleich einmalig einen `bonit_daily_closings`-Abschluss und 66 eindeutige `bonit_article_sales`-Zeilen geschrieben; Datenbank-Rückprüfung: 1 Abschluss, 66 Zeilen, 644,40 €/936,70 € und 1.581,10 € Gesamt. Das Hauptdokument ist `cash_report/auto_imported` am 16.11., beide Begleitseiten sind `other/reviewed` am 16.11. und alle Originalbilder bleiben im Storage. Die frühere fehlerhafte Erkennung bleibt in `original_auto_read_before_reconciliation` nachvollziehbar. `gp_f_stock_sales` enthält die 66 Verkaufsquellen, keine physische Lagerabbuchung behauptet. Die App-Oberfläche war in diesem Durchlauf nur bis zur Anmeldung erreichbar; der sichtbare Kalender wurde deshalb **nicht live bestätigt**. Automatische Erkennung dichter Mehrseitenberichte weiterhin nicht zuverlässig, gesonderte Reparatur erforderlich. Judith und Judith AI unverändert.

## 2026-11-14 – Archiv-Wiederanlauf nicht mehr dauerhaft blockiert

Drei Friedrich-Fotos vom 14.11.2026 (09:51 Uhr) sind `other/pending`, ohne erkannte Umsatz- oder Artikelwerte. Ursache im Client-Wiederanlauf: `sessionStorage` markierte einen Versuch dauerhaft als `attempted`, auch wenn die Erkennung scheiterte; weitere Öffnungen konnten den Archivsatz nicht erneut anstoßen. Änderung in `index.html`: erneuter Versuch nach fünf Minuten möglich, ohne erneuten Foto-Upload. Keine Buchung, keine Änderung an Judith. Automatische CI und authentifizierte iPhone-Liveprüfung separat erforderlich. Der serverseitige Erkennungsfehler ist dadurch nicht nachweislich behoben.

## 2026-11-12 – Uploadstatus nach Zeitüberschreitung

[PR #116](https://github.com/MarkusRuess/gastropilot-app/pull/116) nach [CI 43205157557](https://github.com/MarkusRuess/gastropilot-app/actions/runs/43205157557) in main zusammengeführt (`df87be181f47cff981de456c24846f2eed029baa`). Der clientseitige Timeoutpfad überschreibt nur noch `other/pending`, sodass eine parallel abgeschlossene Erkennung nicht nachträglich zu `error` wird. Ein Fehler beim Archiv-Wiederanlauf wird sichtbar im Upload-Prüfbereich angezeigt. Das ausgelieferte HTML am bisherigen Pages-Link enthält beide Änderungen. Der konkrete HTTP-422-Grund der Erkennung ist damit nicht beseitigt; authentifizierte neue Handyverarbeitung weiterhin nicht live bestätigt.

## 2026-11-12 – Z 1862 vom 11.11. originalgeprüft und einmalig verbucht

Drei vom Betreiber nachgereichte Originalseiten: BONit Z 1862, Buchungszeitraum 11.11.2026 10:04–23:57, Ausdruck 23:58. Gedruckt: 1.423,10 € brutto, 1.209,45 € netto, 213,65 € Steuer; 10 % 310,70 € brutto / 282,45 € netto / 28,25 € Steuer, 20 % 1.112,40 € brutto / 927,00 € netto / 185,40 € Steuer. Bar 960,70 € (67), Karte 462,40 € (10), Personal/Einladung 0,00 € (1), 78 Rechnungen. Alle 62 gedruckten Artikelzeilen einschließlich Nullpreiszeilen ergeben centgenau 1.423,10 € und dieselben Steuersummen. Rücknahmen sind auf der dritten Seite als Information gedruckt und nicht nochmals vom abgeschlossenen Artikel-/Umsatzgesamtbetrag abgezogen.

Die drei bereits vorhandenen Archivdatensätze wurden beibehalten; der erste steht als `cash_report/auto_imported` am Geschäftstag 11.11., zwei Begleitseiten als `other/reviewed`. In einer bewachten Transaktion wurde genau ein `bonit_daily_closings`-Datensatz Z 1862 mit 62 eindeutigen `bonit_article_sales` geschrieben. Rückprüfung: 1 Abschluss, 62 Artikelquellen, Summen 310,70 € / 1.112,40 €; `gp_f_stock_sales` enthält ebenfalls 62 Zeilen mit 1.423,10 € als Verbrauchsquelle. Physische Lagerabbuchung und authentifizierte Dashboard-/iPhone-Liveansicht wurden nicht bestätigt. Die Nachbuchung aus Chat-Originalen beweist noch keine funktionierende automatische Erkennung künftiger Uploads.

## 2026-11-12 – Drei Friedrich-Handyfotos im Archiv

Drei neue Originale um 09:31–09:32 Uhr MEZ sind unter Friedrich `other/error` gesichert. Der Upload erreichte `analyze-receipt`; die Logs zeigen HTTP 422 und anschließend die clientseitige Zwei-Minuten-Grenze. Es wurde kein Tagesabschluss daraus gebucht. PR #115 (`69f022711e1dd44398f3c055f1da178186bbeae0`) ergänzt einen einmaligen, sitzungsgebundenen Wiederanlauf der dreiteiligen Fehlergruppe aus vorhandenen Originalen beim Öffnen von Friedrich. [CI 43189930550](https://github.com/MarkusRuess/gastropilot-app/actions/runs/43189930550) bestand; produktive Anzeige gesondert prüfen. Es wurde keine Z-Nummer oder ein Betrag geschätzt; authentifizierte Liveverarbeitung und Artikel-/Dashboardkontrolle offen.

## 2026-11-11 – Sechs bar bezahlte Einkaufsbelege (09./11.11.)

Sechs Originalfotos in diesem Auftrag visuell geprüft und als sechs Friedrich-Dokumente und genau sechs `expenses` mit `payment_status=paid` erfasst: HOFER 11.11. 120,60 €, HOFER 09.11. 118,24 €, EUROSPAR 09.11. 36,34 €, SPAR Gourmet 09.11. 19,00 € und 10,17 €, BIPA 09.11. 7,36 €; zusammen 311,71 € brutto, 278,00 € netto, 33,71 € USt. Alle Positionen und gedruckten Steuergruppen in `extracted_data.purchase_items` hinterlegt; 58 kanonische `gp_f_stock_lines` als Prüfung oder Ausschluss. Kein bestätigter Lagerzugang. Die Fotos sind als dauerhafte ChatGPT-Dateireferenz vermerkt, jedoch **nicht im Supabase-Storage der App**; `storage_path` ist leer. Bei Eintragung erzeugte der bestehende Dokumenttrigger Prüfzeilen automatisch; 51 zusätzliche, unbestätigte Zeilen dieser Eintragung entfernt. Sieben weitere Zusatzzeilen waren bereits als Betriebsbedarf ausgeschlossen und auditgebunden; sie sind als Duplikate markiert, ohne Lagerwirkung. Je Beleg genau eine Ausgabe; authentifizierte App-Anzeige nicht geprüft. Diese manuelle Erfassung ist keine Reparatur der Fotoautomatik.

## 2026-11-11 – Z 1859 (07.11.) Artikelabgleich abgeschlossen

Drei Originalseiten erneut zeilenweise abgeglichen: 94 Artikelzeilen inkl. Nullpreispositionen, 3.322,20 € Artikelsumme. Steuergruppen: 10 % brutto 1.483,70 €; 20 % brutto 1.838,50 €. Der bestehende Tagesabschluss Z 1859 vom 07.11.2026 wurde nicht erneut gebucht; 2.038,80 € Bar + 1.243,30 € Karte + 40,10 € Gutschein ergeben den gedruckten Gesamtumsatz. 94 eindeutige Friedrich-`source_key` in `bonit_article_sales` eingefügt, anschließend `article_import_status=complete_verified_original_photos` gesetzt. Datenbank-Rückprüfung: ein Abschluss, 94 eindeutige Artikelquellen, Artikel-/Steuersummen exakt zum Original. Originaldokumente und bestehende Zahlungs-/Umsatzwerte erhalten. Lagerbuchung weiterhin unbestätigt (`stock_posted=false`). Automatischer Uploadfehler (422 am 11.11.) und angemeldete Live-Anzeige im Top-30-Bereich sind gesondert offen; diese manuelle Datenreparatur beweist keinen funktionierenden künftigen Upload.

## 2026-11-10 – BONit Z1860 vollständig aus drei Originalfotos

09.11.2026: 73 Artikelzeilen (inkl. Gratispositionen und identischer Artikel mit unterschiedlichen Preisen) mit 263 Stück, 405,40 € 10 % und 982,40 € 20 % = 1.387,80 € vollständig und idempotent in `bonit_article_sales` erfasst. `bonit_daily_closings` enthält bereits einmalig 1.387,80 € brutto, 1.187,21 € netto, 941,20 € bar, 446,60 € Karte, 80 Rechnungen. Z-Nummer laut Original 1860. Lager noch nicht abgebucht. Fehlerursache in `repairStoredTaxes`: es wurde entweder nur `tax_summary` oder nur `article_sales` ausgeführt. Korrektur führt beide Prüfungen nacheinander aus; verbleibende offene Punkte werden nicht als fertig ausgegeben. iPhone-Liveprüfung separat erforderlich.

# PROJEKTSTAND – GastroPilot Friedrich

## 2026-11-15 – Original Z 1865 und Fotoausrichtung

**Produktiver Originalabgleich abgeschlossen:** Das bewachte Skript `sql/friedrich-z1865-reconcile.sql` wurde nach vollständigem Abgleich der drei Fotos ausgeführt. Datenbank-Rückprüfung: genau ein `bonit_daily_closings`-Abschluss Z 1865 am 14.11.2026, 84 `bonit_article_sales`-Zeilen (darunter zwei Nullpreiszeilen), 1.578,90 € bei 10 %, 1.707,60 € bei 20 % und 3.286,50 € gesamt. `gp_f_stock_sales` liefert dieselben 84 Zeilen/3.286,50 € als Quelle; es wurde keine physische Lagerbuchung behauptet. Der bestehende Archivbeleg ist `auto_imported`, die zwei weiteren Fotos bleiben als Begleitseiten erhalten, und die ursprüngliche fehlerhafte OCR steht zusätzlich im Revisionsfeld. In der angemeldeten produktiven App zeigte der Novemberkalender **14.11.: 3.286,50 €**, 12 Umsatztage, 22.332,10 € Monatsbrutto und keine vorläufigen Tage. Die Top-30-Oberfläche antwortete beim gesonderten Öffnen nicht; ihre Datenquelle ist bestätigt, die sichtbare Top-30-Rangliste damit noch nicht live abgenommen. Der automatische OCR-Durchlauf bleibt für künftige ähnlich dichte Fotos unzuverlässig und muss separat verbessert werden. Kein weiterer Upload und keine zweite Buchung nötig.

Der am 15.11. hochgeladene dreiseitige BONit-Originalabschluss ist Z 1865 für den **Geschäftstag 14.11.2026** (09:51–22:29), nicht für das Uploaddatum. Gedruckt: 3.286,50 € brutto, 2.858,36 € netto, 428,14 € Steuer; 10 % 1.578,90 €/1.435,36 €/143,54 €, 20 % 1.707,60 €/1.423,00 €/284,60 €; Bar 1.845,40 € (109), Kreditkarte 1.441,10 € (31), eine kostenlose Einladung, 141 Rechnungen. Die 26 + 58 gedruckten Artikelzeilen ergeben 1.578,90 € und 1.707,60 € centgenau; die dritte Seite enthält keine Verkaufszeile und Rücknahmen nur zur Information.

Die drei Originale sind einmal im Friedrich-Archiv gesichert. Die Erkennung ordnete das Datum richtig zu, las aber Steuergruppen und Artikel falsch und beließ den Bericht als `auto_review`; live fehlte der 14.11. im Kalender. Der Schreibversuch der bewachten manuellen Korrektur lief wegen abgelaufener Connector-Bestätigung **nicht** durch: 0 Tagesbuchungen, 0 Artikelzeilen am 14.11., Originale unangetastet. PR #129 (`bdc23a9`) richtet quer fotografierte mehrseitige Fotos für OCR auf und übergibt die Kopien an die Originalprüfung; Archivdateien bleiben unverändert. Beim Archiv-Wiederanlauf werden die bereits als Begleitseiten markierten beiden Fotos wieder mit dem ungeprüften Hauptbeleg gelesen. GPT-4.1 prüft die langen Artikelseiten und cached erfolgreiche Prüfungen anhand der Originalpfade. 22 lokale und alle GitHub-CI-Prüfungen bestanden, Edge Function v60 aktiv und neuer Client live geladen. **Erster echter Wiederanlauf scheiterte:** 22 statt 26 Artikelzeilen auf Seite 1, 52 statt 58 auf Seite 2, falsche Netto-/Steuerwerte. PR #130 (`1a25dbb`) erhöhte die nur für Friedrichs Mehrseitenfotos verwendete OCR-Kopie auf 3.600 Pixel; GitHub-CI erfolgreich und neue Version live nachgewiesen. **Zweiter echter Wiederanlauf ebenfalls gesperrt:** Seite 1 als 24 statt 26 Zeilen, Seite 2 als 58 Zeilen, Seite 3 fälschlich mit fünf Rücknahmen als Verkaufszeilen; weiterhin falsche Steuer-/Nettoablesung. Live-Kalender zeigt am 14.11. weiterhin keinen erfassten Umsatz; `auto_review`, 0 Tages-/Artikelbuchungen, keine Doppelbuchung. Die gedruckten 84 Zeilen und Summen sind manuell abgeglichen, aber die produktive Korrektur benötigt einen verlässlich freigegebenen Schreibweg; die bisherige Supabase-Connector-Bestätigung lief ab. Judith und Judith AI unverändert.

## 2026-11-13 – Original Z 1863 und gezielte Seitenzuordnung

Die drei im Friedrich-Archiv am 13.11. gesicherten Originalbilder wurden in der angemeldeten App visuell geöffnet. Sie zeigen einen einzigen BONit-Tagesabschluss Z 1863 mit **Buchung von/bis 12.11.2026** (09:15–22:12), gedruckt am 12.11. um 22:14. Gedrucktes Brutto 1.350,90 €, Netto 1.159,40 €, 10 % 444,20 € brutto/403,82 € netto/40,38 € Steuer und 20 % 906,70 €/755,58 €/151,12 €. Bar 1.093,30 € (83), Karte 257,60 € (14), kostenlose Personal-/Einladung 4, zusammen 101 Rechnungen. Die dritte Seite bestätigt 1.350,90 € als Summe AG und nennt zwei Rücknahmen (5,20 € und 4,20 €), die nicht nochmals vom Umsatz abgezogen werden dürfen. Der 13.11. ist ausschließlich Upload- und bisheriges technisches Archivdatum dieser Fotos.

Der Live-Wiederanlauf zeigte den tatsächlichen Abbruch: Die generische gemeinsame Erkennung lieferte keine vollständige `image_indices`-Zuordnung und der Text „Einzelprüfung startet“ startete keinen weiteren Schritt. PR #119 ergänzt für Friedrich einen gezielten Fallback mit Originalprüfung von Seitenfolge, Z-Nummer, Buchungsdatum, Umsatz, Bar/Karte, Steuergruppen und Schlussseiten-Summe. Unklare Zuordnung bleibt gesperrt; Artikel- und Steuerprüfung müssen weiterhin vor der Tagesbuchung erfolgreich sein. Lokaler Vorprüfungstest und 21 Seitenprüfungen bestanden; Edge Function Version 59 aktiv. GitHub-Pages-Veröffentlichung und erneuter authentifizierter Durchlauf werden gesondert nachgetragen.

## 2026-11-13 – Drei neue Handyfotos, erneute Erkennungsstörung

Um 09:44–09:45 Uhr MEZ wurden drei neue Friedrich-Originalfotos in Supabase Storage und `documents` gesichert. Lesende Kontrolle: alle drei stehen zunächst auf `other/pending` mit technischem Uploaddatum 13.11.; daraus darf **kein Geschäftstag** abgeleitet werden. Für diese Gruppe existiert bislang weder ein neuer Tagesabschluss noch eine Artikelbuchung; Z-Nummer und Originalsumme sind nicht belegt. Die gemeinsame Bilderkennung antwortete HTTP 200, aber der Browser übernahm das Resultat nicht ins Archiv. Eine zeitgleiche, andere Originalprüfung scheiterte nach 60 Sekunden mit HTTP 422: „Artikel fehlen auf Foto 1/2“, „Artikelsumme“, „Bonanzahlen“ und „Zahlartenzeilen“ nicht abgeglichen. Die gestrige Timeout-Statuskorrektur hat die unvollständige OCR nicht behoben.

Der Friedrich-Zweig liest Artikel nun pro Originalfoto in getrennten KI-Aufrufen und den Summenblock separat; die seitenweise Zuordnung, Artikelzeilenzahl, Z-Nummer, Geschäftstag, Zahlarten, Steuern und Gesamtsumme bleiben zwingende Buchungssperren. Der Start-Wiederanlauf berücksichtigt auch drei `pending`-Originale der letzten 48 Stunden, nicht nur `error`. Alle 57 einschlägigen lokalen Programmtests, Inline-/Edge-Syntax und [GitHub-CI #111](https://github.com/MarkusRuess/gastropilot-app/actions/runs/43398051734) bestanden. [PR #118](https://github.com/MarkusRuess/gastropilot-app/pull/118) in main zusammengeführt (`85d223c`), Edge Function Version 58 aktiv, neuer Wiederanlauf im ausgelieferten öffentlichen GitHub-Pages-DOM geprüft. **Die heutigen drei Originale sind nach der Veröffentlichung weiterhin `other/pending`, ohne Abschluss und Artikelbuchung; eine authentifizierte Handy-End-to-End-Prüfung steht aus.** Keine Betriebsdaten oder andere Betriebe geändert.

## 2026-11-08 – Z 1859 vom 07.11.2026, Originalseiten 1–3

Original: brutto 3.322,20 €, netto 2.880,90 €, Steuer 441,30 €; 10 % brutto 1.483,70 € / netto 1.348,82 € / Steuer 134,88 €; 20 % brutto 1.838,50 € / netto 1.532,08 € / Steuer 306,42 €. Zahlarten: Bar 2.038,80 € (89), Kreditkarte 1.243,30 € (43), Gutschein 40,10 € (1), Personal/Einladung 0,00 € (1); 134 Rechnungen. Die Summe der drei Zahlarten ist 3.322,20 €. PR #94 (Mobil-UI und BONit-Prüfung) nach CI #78 gemergt; PR #95 ergänzt getrennte Gutschein-Persistenz in der Artikelprüfung. **Kein erneuter Upload, keine produktive Nachbuchung ohne Prüfung aller Artikelzeilen, keine bestätigte authentifizierte Live-Handy-Abnahme.**


## 2026-11-08 – Mobil-Upload vom 07.11. (laufende Reparatur)

Supabase-Log 08:15–08:17 UTC: drei iPhone-Fotos erfolgreich gespeichert; ein `cash_report` für 07.11. mit `auto_review`, zwei Begleitseiten als `other`/`reviewed`. Erkennung enthält nicht übereinstimmende Zahlungs- und Steuersummen, keine automatische Freigabe. Edge Function `analyze-receipt` Version 54 aktiv. Im UI wurde die gemeinsame Bildvorbereitung bisher ohne Render-Pause ausgeführt und Archiv-/Dashboard-Aktualisierung nach Gruppenerkennung ohne Zeitlimit abgewartet. Korrekturbranch ergänzt sichtbaren Fortschritt, Browser-Render-Pausen und begrenzte Wartezeiten bei Archiv-/Dashboard-Aktualisierung. Keine produktiven Belege verändert. Ursachenprüfung der falsch erkannten Zahlungsarten und authentifizierte iPhone-Liveprüfung bleiben offen; keine automatische Freigabe der ungeprüften 3.322,20 €.


## 2026-11-07 – Z 1858: Gutschein als eigene Zahlart (Korrektur in Prüfung)

Originalseiten 1–3: 06.11.2026, Z 1858, brutto 1.905,90 €, netto 1.635,53 €, 10 % brutto 624,10 € (netto 567,36 €, USt 56,74 €), 20 % brutto 1.281,80 € (netto 1.068,17 €, USt 213,63 €). Zahlarten: BAR 1.278,40 € (68), Karte 615,90 € (22), Gutschein 11,60 € (1), kostenlos 1 (0 €); 92 Rechnungen. Der bisherige Abgleich verlangte fälschlich BAR + Karte = Tagesbrutto, obwohl ein Gutschein separat gedruckt ist. Gezielte Änderung: Gutschein als dritte Zahlart samt Anzahl und Betragsabgleich; keine Umdeutung in Bar/Karte. Regressionstest `tests/friedrich-voucher-z1858.test.mjs`. **Noch keine Live-Abnahme, kein automatischer Nachimport und keine Datenbankkorrektur**. Die seitenübergreifende Original-Steuerprüfung ist separat zu verifizieren. Judith und Judith AI unverändert.


## 2026-11-06 · Veröffentlichung und verbleibende Live-Abnahme

PR #84 wurde nach CI #62 (Programm-, Syntax-, Chromium- und WebKit-Komponententests) in main zusammengeführt (`c925366`). Supabase `analyze-receipt` Version 49 ist aktiv; der neue Foto-Folgeprüfpfad ist unter dem bisherigen GitHub-Pages-Link im ausgelieferten DOM nachgewiesen. Z 1857: genau ein Tagesabschluss, 62 Artikel mit Z 1857 und 1.383,80 € Artikelsumme; die Lager-Verbrauchsquelle enthält die 62 Zeilen. Der verfügbare Live-Browser zeigte nur die Anmeldung. Authentifizierter iPhone-/Android-Upload, Judith-End-to-End, Dashboard-Anzeige und eine automatisch gebuchte neue Tagesabrechnung sind **nicht live nachgewiesen**. Daher keine Fertigmeldung für die Dauerfunktion.


## 2026-11-06 · Handyabschluss Z 1857 – laufende Korrektur (PR #84)

**Duplikatschutz:** Ein eindeutiger Index auf Betrieb, Datum und numerische Z-Nummer ist in Supabase angelegt; das entsprechende SQL liegt im PR. Alte ARCHIVE-Identitäten bleiben erhalten. Der bestehende Buchungstrigger verwendet bei klar gedruckter Z-Nummer nun diese Identität und blockiert widersprüchliche Z-Nummern am selben oder an einem anderen Datum; alte ARCHIVE-Kennungen bleiben erhalten. Migration in Supabase angewendet und in GitHub dokumentiert. Ein neuer authentifizierter Automatiklauf ist noch nicht nachgewiesen.

**Nachtrag 06.11.:** Die drei Originalseiten wurden Zeile für Zeile geprüft. 62 Artikelzeilen einschließlich drei Nullpreiszeilen, 11 Artikelgruppen und beide Steuergruppen ergeben jeweils 1.383,80 € brutto. Die 87 Rechnungen bestehen aus 70 Bar, 16 Kreditkarte und einer kostenlosen Personal/Einladung. Der bestehende Archivbeleg wurde unter Erhalt seiner Originalreferenzen berichtigt und mit einer transaktionalen Konfliktprüfung genau einmal als Friedrich-Tagesabschluss Z 1857 (05.11.) gespeichert. Datenbankkontrolle: ein Abschluss, 62 Artikelzeilen, Artikelsumme 1.383,80 €, Bar 1.087,80 €, Karte 296,00 €. Das ist eine anhand der Originale verifizierte einmalige Nachbuchung, **kein Nachweis des neuen automatischen Handyablaufs**. Lagerverbrauch und tatsächliche Live-Dashboard-Anzeige sind noch nicht abgenommen.

Die drei Originalfotos vom 05.11.2026 belegen Z 1857, 87 Rechnungen, 1.383,80 € brutto, 1.190,73 € netto, 1.087,80 € BAR Rechnung und 296,00 € Kreditkarte. Die gedruckten Steuergruppen 10 % (495,90/450,82/45,08 €) und 20 % (887,90/739,92/147,98 €) summieren sich beim Netto und bei der Steuer mit je einem Cent Rundungsabweichung zu den Tagesgesamtwerten. Die alte OCR vertauschte bar/unbar und las die Gesamtsteuer um zehn Cent falsch.

PR #84 erhält eine auf gedruckte Zahlarten gestützte Nachprüfung, eine centgenaue Rundungskontrolle und eine automatische Folgeprüfung von Artikeln und Steuergruppen nach dem Upload. Bei unvollständigen Originalwerten bleibt der Abschluss in Prüfung; es werden keine Werte geschätzt. Programmtests für Z 1857 und 19 BONit-Seitenfälle bestehen; Syntaxprüfung der Oberfläche und Edge Function besteht. GitHub Actions #57 bestand anschließend einschließlich Chromium- und WebKit-Komponententests für Kamera/Galerie bei 390 px; dies sind Browser-Simulationen, keine echten Geräte. Produktive Veröffentlichung, echte iPhone-/Android-Aufnahme, vollständige Artikelübernahme und Live-Buchung sind **offen**. Z 1857 ist in der produktiven Datenbank noch nicht als bestätigte Tagesbuchung nachgewiesen. PR #84 nicht ohne diese Abnahme zusammenführen.

> Gemeinsame Zuständigkeiten: [PROJEKTUEBERSICHT_GESAMT.md](PROJEKTUEBERSICHT_GESAMT.md). Neuer Lagerstand und Prüfgrenzen siehe Änderungsabschnitt **Lager & Inventur 2026-11-02** am Ende. Frühere Zahlen oben sind die historische Bestandsaufnahme.

**Stand:** 2026-11-02  
**Repository:** MarkusRuess/gastropilot-app  
**Betrieb:** Das Friedrich – Brot & Wasser RA GmbH  
**Supabase-Projekt:** gastropilot (`sjnwfwcpgwsavygewwzb`)  
**Prüfmodus:** lesender GitHub-/Supabase-Zugriff; keine Anwendung oder Betriebsdaten verändert.

## 1. Funktionsstand (Nachweisstufen)
Status **implementiert** bedeutet Code-/Tabellen-Nachweis, **gespeichert** bedeutet vorhandene Friedrich-Datensätze, **getestet** erfordert einen erfolgreichen End-to-End-Test. Die bloße Existenz einer Tabelle ist kein Funktionsnachweis.

| Funktion | Tatsächlicher Nachweis | Status |
|---|---|---|
| Login, Dashboard, PC/Mobil | HTML/CSS in `index.html` eingesehen; responsive Regeln vorhanden | Implementiert; Browser-Test offen |
| Bonit-Tagesabschlüsse | `bonit_daily_closings`: 27 Friedrich-Zeilen | Gespeichert; Vollständigkeit ungeprüft |
| Bonit-Einzelartikel / Top-30-Grundlage | `bonit_article_sales`: 2.162 Friedrich-Zeilen | Gespeichert; Auswertung und Dubletten ungeprüft |
| Dokumentenimport | `documents`: 113 Friedrich-Zeilen | Gespeichert; Erkennung und Fehlerpfade ungeprüft |
| Lieferantenkosten | `expenses`: 45 Friedrich-Zeilen | Gespeichert; Zuordnung und Summen ungeprüft |
| Lagerverwaltung | `gp_inventory_items`: 27 Friedrich-Zeilen | Gespeichert; Wertberechnung ungeprüft |
| Inventur-Monatsstände | `gp_inventory_snapshots`: 0 Friedrich-Zeilen | Schema vorhanden; Monatsabschluss nicht nachgewiesen |
| Rezepturkalkulation | `gp_recipes`, `gp_recipe_ingredients`, Zutaten- und Preis-Tabellen | Schema vorhanden; Rechenprüfung offen |
| Einkaufsplanung | `gp_purchase_price_queue`, Preis- und Artikeltabellen | Schema vorhanden; Funktionstest offen |
| Personal/Kosten | `personnel_costs`, `gp_ledger_monthly`, `monthly_cost_ratio_inputs` | Schema vorhanden; Friedrich-Datenprüfung offen |
| Umsatzziel / Fortschrittsbalken | CSS in `index.html`; `gp_revenue_targets` | Implementierungsindiz; Berechnungstest offen |
| CSV-Inventur / PDF-Inventur | Frühere Entwicklungsmeldungen: CSV eingebaut, PDF offen | Nicht in dieser Prüfung end-to-end verifiziert |

## 2. Architektur und relevante Dateien
- **Frontend:** GitHub-Repository `MarkusRuess/gastropilot-app`; `index.html` enthält die geprüften Layout-/Dashboard-Regeln einschließlich Mobilansicht, Einkaufsplanung und Fortschrittsbalken.
- **Backend/Datenhaltung:** Supabase/PostgreSQL 17; Projekt `gastropilot`, Region `eu-west-1`, Status bei Prüfung `ACTIVE_HEALTHY`.
- **Mandantentrennung:** Gemeinsames Supabase-Projekt mit `businesses`, `business_members` und `business_id` in zahlreichen fachlichen Tabellen. Trennung muss bei jeder Abfrage und Mutation überprüft werden.
- **Weitere Quelldateien:** Repository-Verzeichnisbaum und sämtliche JavaScript-Dateien wurden nicht vollständig inventarisiert. Geprüfte Pfade `friedrich.html`, `app.js`, `js/app.js`, `package.json` und `README.md` waren unter diesen Namen auf dem Standardbranch nicht auffindbar. Dies ist **kein Beleg**, dass es keine weiteren Dateien gibt.
- **Diese Datei:** `PROJEKTSTAND_FRIEDRICH.md` als verbindliches Änderungsprotokoll; vor jeder neuen Entwicklungsaufgabe lesen.

## 3. Supabase-Tabellen und Datenfluss
```text
Bonit-Abschluss → bonit_import_batches → bonit_daily_closings
                                     └→ bonit_article_sales → Artikelanalyse/Top 30
Upload → documents → expenses → Kosten-/Wareneinsatzanalyse
Lieferantenpreise → gp_purchase_price_queue / gp_ingredient_price_history
Rezept → gp_recipes → gp_recipe_ingredients → Kalkulation
Lagerzählung → gp_inventory_items → gp_inventory_snapshots (Monatsstand)
Betriebszuordnung: businesses.id → fachliche Tabellen.business_id
```
Diese Pfeile beschreiben die **fachlich vorgesehene Verbindung**, nicht durchgehend verifizierte Laufzeitaufrufe.

Weitere relevante Tabellen: `monthly_bonit_summaries`, `sales_invoices`, `sales_invoice_items`, `menu_prices`, `gp_article_costs`, `gp_ingredient_catalog`, `gp_ingredient_aliases`, `gp_ingredient_links`, `gp_friedrich_inventory_analysis`, `gp_cost_alerts`, `gp_revenue_targets`, `financial_statements`, `bank_transactions`, `bank_invoice_matches`, `payroll_bank_payments`.

**Wichtige Spalten:** `bonit_article_sales` besitzt `business_id`, `source_key`, `closing_date`, `z_number`, `article_number`, `quantity`, `gross_amount`; `gp_inventory_items` besitzt `business_id`, `quantity`, `net_unit_price`, `counted_at`; `gp_inventory_snapshots` besitzt `business_id`, `inventory_month`, `item_id`, `quantity`, `net_unit_price`.

## 4. Bereits abgeschlossene Entwicklungen – nachweisbar vs. berichtet
- **Nachweisbar gespeichert:** Friedrich-Bonit-Abschlüsse (27), Einzelartikel (2.162), Dokumente (113), Ausgaben (45), Lagerartikel (27).
- **Nachweisbar angelegt:** Datenbanktabellen für Rezepturen, Einkaufsplanung, Inventur-Monatsstände, Monatskennzahlen, Kosten und Personal.
- **Code-Nachweis:** Dashboard-/Mobil-CSS und Fortschrittsanzeige in `index.html`.
- **Aus früheren Arbeitsständen berichtet, nicht erneut getestet:** Artikelanalyse-Menü, Inventur-CSV, Einkaufsvorschläge, Rezepturansichten, automatische Importlogik und Navigation.

## 5. Befunde, Risiken, offene Aufgaben
1. **Hoch:** 0 Inventur-Snapshots trotz 27 Lagerartikeln: Monatsstand Oktober und Speicherablauf prüfen; nichts automatisch überschreiben.
2. **Hoch:** 27 Bonit-Abschlüsse und 2.162 Artikel auf fehlende Betriebstage, Z-Nummern, Summendifferenzen und doppelte `source_key` prüfen.
3. **Hoch:** Trennung Friedrich/Judith bei Imports, UI, Auswertungen, RLS und Schreiboperationen durch Tests belegen.
4. **Mittel:** Supabase-Sicherheitsadvisor meldet `gp_revenue_targets`, `bonit_devices`, `gp_ingredient_links` und `inventory_baselines` mit aktivem RLS, aber ohne Policies. Zugriffsmodell vor Änderungen prüfen; fehlende Policy bedeutet nicht automatisch Datenfreigabe.
5. **Mittel:** Fehlende FK-Indizes unter anderem `gp_inventory_snapshots.item_id` und `gp_recipe_ingredients.matched_ingredient_id`; Performance prüfen, bevor Indizes angelegt werden.
6. **Mittel:** Tabellen `bonit_article_reimport_stage_20261031` und `bonit_article_sales_backup_20261031` existieren. Import-/Backup-Herkunft klären; keinesfalls löschen.
7. **Mittel:** Dokumentenimport, Zahlungsstatus, Lieferanten-/Rezepturzuordnung, Top-30-Berechnung und mobile Bedienung noch nicht end-to-end abgenommen.
8. **Projektweit, ohne Eingriff in Judith:** Supabase meldet deaktivierten Schutz gegen kompromittierte Passwörter. Gesondert bewerten.
9. **Niedrig:** Backup-Tabelle `bonit_article_sales_backup_20261031` ohne Primärschlüssel; kein unmittelbarer Beleg für einen Produktionsfehler.
10. **Offen:** Vollständige GitHub-Dateiliste, Commit-/Testhistorie, Edge Functions und RLS-Policies im Detail nachprüfen.

## 6. Empfohlene nächste Entwicklungsschritte
1. Repository vollständig inventarisieren: Standardbranch, Dateibaum, Import-/Analysefunktionen, betroffene UI-Module und Tests.
2. Lesende SQL-Abnahme Friedrich: Tagesabschlüsse nach Datum/Z-Nummer; Artikelanzahl und Umsatz je Abschluss; Duplikate; offene Dokumente.
3. Lager-/Inventurprüfung: 27 Artikel, Preise, Mengen, Monatsstand, CSV und PDF-Export; fehlenden Snapshot zunächst nur diagnostizieren.
4. Mandantentrennung und Zugriffsregeln prüfen; Friedrich-only Tests vor jedem Commit.
5. End-to-End-Test mit Testdaten ohne Mutation bestehender Betriebsdaten; PC/Mobil und Fehlerfälle.
6. Erst nach gesichertem Befund gezielte Korrekturen, Regressionstest und Dokumentationsupdate.

## 7. Verbindliche Entwicklungsregeln
1. **Ausschließlich GastroPilot Friedrich** bearbeiten. GastroPilot Judith und Judith AI **niemals** ohne ausdrückliche separate Freigabe verändern.
2. Vor jeder Änderung aktuellen GitHub-Code, diese Datei und betroffene Supabase-Struktur lesen.
3. Alle Lese- und Schreiboperationen eindeutig auf Friedrichs `business_id` begrenzen; keine stillen Cross-Business-Zuordnungen.
4. Bestehendes Design, Funktionalität und Daten erhalten; keine Löschungen, Überschreibungen oder unkontrollierten Neuimporte.
5. Doppelte Buchungen/Artikelimporte durch eindeutige Schlüssel und nachvollziehbare Prüfungen verhindern.
6. Jede Änderung testen (einschließlich negativer Mandantentrennungstests) und hier mit Datum, Dateien, SQL, Ergebnis und offenen Risiken dokumentieren.
7. Keine produktiven Supabase-Migrationen ohne vorherige Schema-/Auswirkungsprüfung; Kosten und Datenbanklast gering halten.
8. Status strikt unterscheiden: **geplant / implementiert / Daten vorhanden / getestet / produktiv bestätigt**.
9. Änderungen an gemeinsam genutzten Dateien oder Tabellen nur bei nachgewiesener Friedrich-Isolierung; andernfalls zunächst stoppen und Freigabe einholen.

## Änderungsprotokoll
| Datum | Änderung | Verifikation |
|---|---|---|
| 2026-11-02 | Erste technische Bestandsaufnahme und Erstellung dieser Dokumentation; keine App-/DB-Änderung | GitHub-Datei nach Erstellung erneut abrufen |

## Lager & Inventur 2026-11-02 – ausdrücklich beauftragte Weiterentwicklung

### Implementierung
- Eigene Friedrich-Kachel **📦 Lager & Inventur**: Lagerbestand, alle Artikel, gelegentliche Einzelzählungen, Belegzuordnung, Rezepturen und Monatsinventur. Keine tägliche Gesamtzählung; keine Mitarbeiter-/Zeiterfassung.
- Ein zentraler Upload. Friedrichs Rechnungseditor erhält Artikelnummer, Rechnungseinheit, Mengen, Einzelpreise, Positionssummen, Verpackungsangaben und Lieferdatum. Handschriftliche Listen werden als Daten ohne Fotoarchivierung zur Bestätigung bereitgestellt.
- `friedrich-stock.js` / `friedrich-stock-engine.mjs`: gemeinsame Bestands-/Einkaufsansichten, echte UTF-8-CSV mit BOM/CRLF und eigenständiges A4-PDF ohne PDF-Dienst.
- `index.html`: Friedrich-only Modulanbindung statt lokaler Wochenbestände. `upload.html`: Originalpositionsfelder und Retouren nur im Friedrich-Zweig erhalten. `supabase/functions/analyze-receipt/index.ts`: zusätzliche Extraktion ebenfalls ausschließlich Friedrich; Judith-Normalisierung unverändert getestet.
- `einkaufsplanung.html` verwendet denselben Supabase-Bestand. `friedrich-inventur.html` führt zum gemeinsamen Bestand; alte lokale Einträge bleiben unverändert und nur lesend exportierbar.
- Additive SQL-Quellen: `sql/friedrich-stock.sql`, `sql/friedrich-stock-rules.sql`, `sql/friedrich-stock-actions.sql`. Keine alten Mengen, Preise, Monatsstände, Dokumente oder Ausgaben überschrieben.

### Neue Datenverbindungen
| Objekt | Aufgabe |
|---|---|
| `gp_f_stock_products` → `gp_inventory_items` | Lager-Einheit, Umrechnungsfaktor, belegtes Einkaufsgebinde, Reserve |
| `gp_f_stock_counts` | Unveränderliche Einzelzählungen einschließlich bestätigter Nullbestände, Zeitpunkt und Tagesvollständigkeit |
| `gp_f_stock_rules` | Bonit-Artikelnummer → mehrere Zutaten und Verbrauch je Verkauf |
| `gp_f_stock_lines` → `documents` | Original-/Kandidatenpositionen, bestätigte Lieferungen, Retouren, Pfand/Transport, Konflikte |
| `gp_f_stock_supplier_rules` | Bestätigte Artikelnummer + Lieferant + Einheit + Verpackungsmerkmale für spätere automatische Zuordnung |
| `gp_f_stock_losses` | Gesonderte belegte Verluste; keine versteckte Verlustpauschale |
| `gp_f_stock_closings` | Unveränderliche Monatsendversionen mit Korrekturgrund, Mengen, Preisen, Zählzeit und Warnungen |
| `gp_f_stock_line_audit` | Vorheriger Stand jeder Lieferpositionskorrektur |
| `gp_f_stock_sales` | Eine Importquelle je Tag/Z; mehrere Artikel-/Gratiszeilen innerhalb desselben Berichts bleiben additiv |
| `gp_f_stock_state()` | Gemeinsame zeitliche Bestandsrechnung für Lager und Einkauf |
| `gp_f_stock_confirm()` / `gp_f_stock_add_product()` / `gp_f_stock_close()` | Transaktionale Belegbestätigung, Stammdatenanlage, versionierter Monatsabschluss |

Neue Tabellen erzwingen Friedrichs business_id. RLS erlaubt bestehende Friedrich-Eigentümer; keine neuen Judith-Policies. Bestands-RPCs verwenden SECURITY INVOKER. Eng begrenzte Capture-/Audit-Trigger liegen im nicht freigegebenen Schema `gp_stock_private`. Ein zusätzlicher Friedrich-only Ausgabentrigger verhindert erneute Kostenbuchungen derselben Lieferanten-/Rechnungsidentität; fehlende Identität bleibt zur Prüfung offen.

### Mengen und Zeit
- Villacher Bonit **2000**: **0,33 l** je Verkauf, Einkaufsgebinde **50 l**, auch bei alter Bonit-Beschriftung 0,3 l. Keine pauschalen 5 % Schankverlust.
- Illy: **1.500 g je Dose**, **8 g** je einfachem bekanntem Bezug, **16 g** für Espresso groß **1401**. Alte 5 Dosen werden rechnerisch zu 7.500 g umgerechnet; Original bleibt unverändert. Keine 6-kg-VPE. Andere Kaffees, insbesondere entkoffeiniert, werden nicht per allgemeinem Namensmuster Illy zugeordnet.
- Wein in 0,75-l-Flaschen: 1/8 l = 1/6 Flasche. Eindeutige vorhandene Bonit-Nummern wiederverwendet. Weißer Spritzer: 0,125 l Hauswein + 0,125 l Soda. Weitere belegte Zutatenmengen stammen aus `gp_ingredient_links`.
- Einkauf: Verbrauch der letzten abgeschlossenen Kalenderwoche × (1 + Reserve) − verfügbarer Bestand, auf tatsächliche Einkaufsgebinde aufrunden. Unbekannter Bestand oder Gebinde → **offen**. Fehlende reguläre Bonit-Tage Do–So und Summenabweichungen sichtbar; keine erfundene Hochrechnung.
- Bestand: letzte gültige Einzelzählung + spätere bestätigte Lieferungen − spätere Verkäufe − Verluste. Beleg-/Zähldatum entscheidet, nicht Uploaddatum. Alte Nullmengen bleiben unbekannt; neue bestätigte 0 wird einschließlich Monatsabschluss gespeichert. Negative Rechenmengen werden nicht still auf 0 gekappt.
- Wiederholte Rechnungsidentität erzeugt keine zweite Lieferung. Abweichende Re-Extraktion sperrt den betroffenen Bestand zur Prüfung und bewahrt Original/Kandidat/Audit. Geänderte Gebindemerkmale benötigen neue Bestätigung.
- Monatsabschluss zum Monatsende; Folgemonatslieferungen ausgeschlossen. Korrekturen erzeugen weitere Versionen und benötigen einen Grund. Alte `gp_inventory_snapshots` bleiben lesbar/exportierbar.

### Geprüft und noch nicht bestätigt
- **20 Node-Tests bestanden:** Bestellrundung, Reserve, unbekannt/Null, Kalenderwoche, Kaffeeanzeige, CSV, PDF-XRef, Retouren-/Gebindeerhalt und unveränderte Judith-Normalisierung.
- **PostgreSQL-Assertion-Suite bestanden, anschließend vollständiger ROLLBACK:** Umrechnung, Zählreset, verspätet geladene alte Lieferung, Retouren, bestätigte 0, Monatsversionen/Korrekturgrund/Monatsgrenze, mehrere Artikelzeilen, Tageszeitkonflikt, Wiederholungsimport, geänderte Gebinde, Pfand, Re-Extraktionskonflikt/Audit, doppelte Ausgaben, Originalartikel unverändert, Eigentümerzugriff und negative RLS-/Anonymtests. Keine Testkonten oder verbleibenden Testdaten.
- Inline-Syntax aller vier betroffenen Seiten und Edge-TypeScript geprüft; `pdfinfo` bestätigt gültiges A4-PDF.
- Browser-Komponententests für 390/1200 px: `scripts/test-friedrich-stock-ui.mjs` und eigener GitHub-Actions-Workflow. Lokale Ausführung zunächst durch fehlende Chromium-Binary blockiert; lokal kein bestandener Browsertest; nachfolgend GitHub-CI erfolgreich.
- **Authentifizierte Live-Bedienung offen:** verfügbarer produktiver Browser zeigt Anmeldeformular. Keine echten Zählungen oder Kundenpreise für Tests verändert.

### Fachlich offene Quellen und Grenzen
1. Bonit-Tagesaggregate haben keine Verkaufsuhrzeiten. Bei Überschneidung einer Tagesabrechnung mit einer Zählung mitten am Tag bleibt die exakte Menge unbekannt. Eine ausdrücklich vollständige Tagesendzählung oder spätere Zählung löst dies. Keine erfundenen Uhrzeiten.
2. Vorhandene Artikel ohne bestätigte Mengen/Preise bleiben offen; alte 0 wird nicht umgedeutet. Fünf vorhandene Rezeptzutaten werden ausschließlich als Stammdaten mit unbekanntem Bestand ergänzt.
3. Nicht belegte Cocktailkomponenten, Frizzante-Produktidentität, weitere Kaffeesorten und größere Gebinde bleiben zu prüfen. Bei Sarti ist die vorhandene 90-ml-Frizzante-Grundlage übernommen; weitere Mengen ausdrücklich offen.
4. Historische Rechnungspositionen werden zur Zuordnung bereitgestellt. Verlorene Mengenfelder können über die bestehende Originalauslesung ergänzt werden; keine pauschale kostenpflichtige Neuauslesung aller Belege angestoßen.
5. Bewertung: letzter bestätigter Netto-Einstandspreis vor Stichtag, sonst vorhandener Stammpreis. Historische Stammpreise besitzen kein Gültigkeitsdatum. Keine FIFO-/Durchschnittspreisbewertung oder vollständige steuerliche Abnahme.

### Veröffentlichungsnachweis – 2026-11-02
- PR [#62](https://github.com/MarkusRuess/gastropilot-app/pull/62) zusammengeführt; Produktivcommit `ea688e4e28bdcde10c363cafd2856f24c5c62b86`.
- [PR-CI 41464789972](https://github.com/MarkusRuess/gastropilot-app/actions/runs/41464789972) erfolgreich: 20 Node-Tests, Syntaxprüfungen und tatsächliche Chromium-Komponenteninteraktionen bei **1200 und 390 px** mit Fixtures. Die Logs bestätigen beide Durchläufe. Keine produktive Mitarbeitersitzung simuliert.
- [Produktiv-CI 41498904986](https://github.com/MarkusRuess/gastropilot-app/actions/runs/41498904986) ebenfalls erfolgreich.
- [Pages-Deployment 41498904979](https://github.com/MarkusRuess/gastropilot-app/actions/runs/41498904979) erfolgreich. Live-Seite erneut geöffnet: neuer Lager-Modulimport und Lager-Routing im tatsächlich ausgelieferten DOM nachgewiesen. Anmeldeformular sichtbar; authentifizierte Bedienabnahme weiterhin offen.
- Supabase-Migration `friedrich_stock_inventory_v1` erfolgreich angewendet. Produktiv lesend bestätigt: 32 Artikelprofile, 47 Rezeptkomponenten, 229 historische Belegpositionen zur Prüfung. Keine neuen tatsächlichen Zählungen oder Monatsabschlüsse für Tests angelegt.
- `analyze-receipt` Version **46 ACTIVE**, bestehende Authentifizierung unverändert. Zusätzliche Lagerfelder im deployten Quellcode bestätigt.
- Alle 27 ursprünglichen Inventurdatensätze stimmen einschließlich Mengen/Preisen/Zeitpunkten mit dem Fingerabdruck vor Migration überein. Supabase-Sicherheitsadvisor meldet keine neuen Lagerobjekte.
- Offene Quellenzuordnungen und Tageszeitgrenzen oben bleiben bestehen. Veröffentlichung ist keine Bestätigung erfundener Bestände oder vollständiger Cocktailrezepte.


## Menükorrektur 2026-11-02
- Lager-Kachel an data-gp-area=stock angebunden; Öffnen setzt aktiven Bereich, zeigt den übergeordneten Detailbereich und entfernt veraltete Artikelansicht-Klassen. Keine Datenbank-/Betriebsdatenänderung.
- Modul-URL aktualisiert, damit Browser die Korrektur laden.
- Chromium-Fixturetest erweitert: zunächst versteckter Detail-Elternbereich und aktive Artikelansicht, anschließend Klick auf Lager-Kachel, sichtbarer Bereich und aktiver Navigationsstatus. Produktive angemeldete Abnahme weiterhin offen; CI-Status über zugehörigen PR prüfen.

- Menükorrektur veröffentlicht über PR #63, Commit `f1252d7d3e618498eb251a05a77ee8b7ef8d48de`; ergänzende Isolation der sechs bestehenden Betriebsmenüs in `2ef58b0c5973d410575fe777111e5192c38f405e`. PR-CI 41501209063 bestätigt Syntax und Chromium-Interaktionen bei 1200/390 px, keine Produktionssitzung. Der verfügbare Live-Browser zeigt weiterhin die Anmeldung; keine Betriebsdaten geändert.

## Erneute Menüprüfung 2026-11-02
- Nutzer meldet weiterhin keinerlei sichtbares Öffnen. Fehler im tatsächlichen Nutzerbrowser bleibt offen.
- Test auf echte Cockpit-HTML, klassische Navigationsskripte und CSS erweitert; ausschließlich Auth-/Datenmodule mit schreibfreien Fixtures ersetzt. CI 41503425196 bestätigt Artikelanalyse→Lager und Übersicht→Lager bei 1200/390 px. Kein angemeldeter Produktionstest und kein Nachweis, dass der Nutzer dieselbe ausgelieferte Seitenversion sieht.
- Zur Eingrenzung fehlt die vollständige tatsächlich verwendete Browseradresse bzw. Information über Home-Bildschirm-App. Keine weitere spekulative Produktivkorrektur vorgenommen.


## Leerer Lagerbereich – Antwortreihenfolge 2026-11-02
- Nachgewiesener Codefehler: Eine veraltete Bestandsantwort führte trotz neuerer Renderanforderung `host.replaceChildren()` aus und konnte die bereits angezeigten Daten vollständig leeren. Veraltete Antworten werden jetzt ohne DOM-Änderung verworfen.
- Regressionsfall in echten Cockpit-HTML/Chromium-Fixtures: zweimal öffnen, zweite Antwort zuerst, erste Antwort zuletzt; Überschrift und Daten müssen erhalten bleiben. Test für 390/1200 px. Keine Betriebsdaten-/Schemaänderung; Judith unverändert.
- Versionskennung des Modulimports geändert; bestehende produktive Adresse und Anmeldung bleiben erhalten. Angemeldete Live-Abnahme weiterhin separat auszuweisen.

- Korrektur veröffentlicht: PR #65, Produktivcommit `7b0be58210db2e0a1a44ebb76a91de0e8f0ce136`; PR-CI [41513883313](https://github.com/MarkusRuess/gastropilot-app/actions/runs/41513883313) erfolgreich einschließlich Antwortreihenfolge-Test im echten Cockpit mit Fixtures bei 390/1200 px. Pages-Deployment [41514028606](https://github.com/MarkusRuess/gastropilot-app/actions/runs/41514028606) erfolgreich. Live-DOM unter der unveränderten Adresse https://markusruess.github.io/gastropilot-app/ enthält den aktualisierten Modulimport `20261102-response-race`. Verfügbarer Browser bleibt unangemeldet; keine Bestätigung der Bedienung im Nutzerkonto.


## Mobilnavigation – tatsächlicher Betriebsstart 2026-11-02
- Ursache nachgewiesen: `openBusiness()` ruft nach `refresh()` die alte Funktion `showMobilePanel('monthlyReference')` auf. Diese versieht alle anderen `section.card`, einschließlich des dynamisch angelegten Lagers, mit `mobileHidden`. CSS blendet sie mit `display:none!important` aus. Bisherige Cockpit-Fixtures ließen diesen letzten Startschritt aus.
- Lager-Öffner und Friedrich-only Stock-Route entfernen jetzt ausdrücklich `mobileHidden`. Bestehende Adresse, Login, Judith und Betriebsdaten unverändert.
- Chromium-Regression bildet den echten abschließenden Startfilter nach und prüft vor/nach Lagerklick sowohl Sichtbarkeit als auch Entfernung der Sperrklasse auf 390/1200 px. Veröffentlichung/CI-Nachweis folgt.

- Mobilkorrektur veröffentlicht über PR #66, Commit `46911a1222d5f1683010134a20d3af767b3bbac5`. PR-CI 41514685699 und Produktiv-CI 41514866374 erfolgreich: echter Cockpit-Startfilter inklusive `mobileHidden` bei 390/1200 px nachgebildet und Öffnung geprüft. Pages-Deployment 41514866366 erfolgreich. Unter der unveränderten produktiven Adresse nach erneutem Laden sowohl aktualisierten Modulimport `20261102-mobile-hidden` als auch Entfernen der Mobil-Sperrklasse im Live-DOM bestätigt. Kein angemeldeter Produktionstest möglich (verfügbarer Browser zeigt Anmeldung); keine Betriebsdatenänderung.

## 2026-11-03 – Friedrich Umsatztrennung, isolierter PR #67
- `index.html`: Bonit, Ausgangsrechnungen und Gesamtumsatz getrennte Brutto-Kacheln, Rechnungsliste nach Leistungsdatum im Tageskalender, Rechnungspositionen in der Top-30-Auswertung mit Herkunft.
- Keine Änderung von Supabase-Daten, Judith AI oder Berechtigungen.
- SQL-Abgleich November: Bonit 1.021,50 EUR; Rechnungen 115,20 EUR; Gesamt 1.136,70 EUR. Rechnung 17-2026: 36 Brötchen, 115,20 EUR, Leistung 05.11.
- Statische Code-Prüfung bestanden. Browser-E2E und CI für PR #67 noch nicht nachgewiesen; Live-Freigabe daher offen.

## 2026-11-03 – Einkaufspositionen und Wareneinsatzautomatik
- Friedrich-only Nachverarbeitung von drei bereits bezahlten Ausgaben: 24 Originalpositionen gespeichert und mit bestehenden Ausgaben verknüpft; keine erneuten Ausgaben. 16 bestätigte Lieferpositionen, sieben Betriebsbedarfspositionen ausgeschlossen, eine unlesbare Produktidentität offen. Originalverweise bleiben in privaten Belegdaten; keine Beleginhalte im Repository.
- Additive Migration `sql/friedrich-purchase-auto.sql`: nach bestehender Capture-Logik eindeutige Lebensmittel-/Getränkepositionen automatisch zuordnen/anlegen. Belegsumme, Netto/Steuer/Brutto, Einheit und Menge werden geprüft; keine unbekannten Flaschengrößen ergänzen. Vorhandene Konflikt-/Audit-/Dublettenlogik bleibt erhalten. Unbekannter Anfangsbestand bleibt unbekannt.
- `analyze-receipt`: zusätzliche Kategorie und Prüfkennzeichnung ausschließlich Friedrich; Judith-Normalisierung unverändert. Editoränderungen an Name/Menge sperren automatische Mengenübernahme bis zur Prüfung.
- Bestehende Lagerkachel erhält Wareneingänge, Lagerbewegungen und Wareneinsatz. Netto-Wareneinsatz = physisch gezählter bewerteter Anfangsbestand + bestätigte Wareneinkäufe − physisch gezählter bewerteter Endbestand. Bonit wird dabei nicht erneut abgezogen. Quote mit Nettoumsatz, Ziel 26 %, Abweichung in Prozentpunkten. Fehlende Monatsendzählungen, Netto-Bewertung, offene Positionen oder unbestätigte Einkaufsbelegvollständigkeit sperren tatsächlichen Wareneinsatz. Bereits laufender Monat bleibt vorläufig.
- Monatliche Belegvollständigkeit als separate Friedrich-only Eigentümerangabe (`gp_f_stock_period_checks`), keine automatische Behauptung vollständiger Einkaufsdaten. Bestehende Rezeptmengen und Lagerzustandsrechnung wiederverwendet.
- Vor Veröffentlichung: 30 Node-Tests und Inline-/Edge-Syntax bestanden. Neue Datenbankprüfungen für Zugang, Wiederholung, Konflikterhalt, Betriebsbedarf, Unsicherheit, Summenfehler und Judith-Isolation mit vollständigem Rollback bestanden. Weitere Veröffentlichungs-/Browsernachweise folgen unten.

### Veröffentlichungsnachweis Einkaufsautomatik – 2026-11-03
- PR [#68](https://github.com/MarkusRuess/gastropilot-app/pull/68) zusammengeführt; Produktivcommit `8eeedbbf3e7c93d80984a1af617e7fcdc7112df5`.
- PR-CI `41621206589` und Produktiv-CI `41622134222` erfolgreich: 30 Node-Tests, Inline-/Edge-Syntax und Chromium-Komponententests bei 1200/390 px, einschließlich neuer Wareneinsatz-/Wareneingangs-/Bewegungsansichten.
- Pages-Deployment `41622134265` erfolgreich. Bestehende Adresse https://markusruess.github.io/gastropilot-app/ im Live-Browser neu geladen; ausgelieferter Modulimport `20261103-auto` nachgewiesen. Browser zeigt Anmeldeformular; authentifizierter Upload und echte Bedienabnahme bleiben unbestätigt.
- Edge Function `analyze-receipt` Version 47 ACTIVE; deployter Quelltext exakt mit GitHub verglichen, vorhandene Authentifizierungsart beibehalten. Datenbankmigration aktiv; Sicherheitsadvisor meldet keine neue Periodenprüf-Tabelle als Problem.
- Produktiv lesend bestätigt: dieselben drei bezahlten Ausgaben mit unverändert 154,75 EUR, drei verknüpfte Belege, 24 Positionen; 16 bestätigte Zugänge (32 Stück, 3.600 g, 0,7 l), sieben ausgeschlossene Betriebsbedarfspositionen, eine unlesbare Position offen. Keine neue Zählung oder erfundener Anfangsbestand angelegt. Vorhandene Originalmengen unverändert; Bestände neuer Artikel bleiben ohne Zählung unbekannt.
- Neue und bestehende PostgreSQL-Assertions mit vollständigem Rollback bestanden. Bestehender Pfandtest an den ausdrücklich beauftragten Ausschlussstatus angepasst; Pfand bleibt ohne Lagerwirkung. Keine Testkonten oder Testdaten hinterlassen.
- Tatsächlicher Wareneinsatz ist aktuell mangels vollständiger bewerteter Grenzinventuren und bestätigter Belegvollständigkeit nicht nachgewiesen und bleibt gesperrt. Rechenformel und Warn-/Sperrfälle automatisch getestet.


## Mobile Schnellzählung – 2026-11-03
- Neuer Unterbereich ⚡ Schnellzählung in 📦 Lager & Inventur; vorhandener Friedrich-Artikelstamm, zuletzt gezählte Artikel oben, Suche, mehrere Mengen und ein gemeinsamer Speicherknopf. Leere Felder ignoriert; 0 ausdrücklich als Zählung gespeichert.
- Bestehende Tabelle gp_f_stock_counts: ein atomarer Batch, neue request_id je Artikel/Zählrunde; Wiederholungsversuch mit denselben IDs und ignoreDuplicates verhindert doppelte Ereignisse ohne alte Daten zu überschreiben. Keine neue Datenbank, Migration, KI-Aufrufe oder Berechtigungsänderungen.
- Gemeinsamer Zählzeitpunkt und optionale Tagesvollständigkeit; Einheiten ausdrücklich an jedem Eingabefeld. Letzte Menge/Datum aus Zählhistorie; Felder nach erfolgreichem Speichern geleert, Suche/DOM/Scrollposition bleiben erhalten. Fehler behalten Eingaben und IDs. Friedrich-Guard vor jedem Schreiben.
- Bestehende Einzelzählung und alle anderen Lagerfunktionen bleiben erhalten. Browserregression erweitert: Suche, letzte Artikel zuerst, ausgefüllte/ausgelassene Felder, explizite Null, Batchschreiben, erneute Zählung und unveränderte Position auf 390/1200 px. Keine echten Bestände für Tests verändert. Veröffentlichung und Liveprüfung folgen.

### Schnellzählung – Veröffentlichungsnachweis 2026-11-03
- PR #74 zusammengeführt, Produktivcommit `9848a863927c111f5901184d82cb34f24c164450`. PR-CI 41643117224 und Produktiv-CI 41643294350 erfolgreich: 30 bestehende Programmtests, Inline-/Edge-Syntax und erweiterte Chromium-Tests auf 390/1200 px inklusive Suche, letzte Zählung zuerst, Batch/Leerfelder/Null, neue Request-ID bei erneuter Zählung und Scrollposition. Erster Mobiltest fand einen Scrollversatz; vor Veröffentlichung durch Erhalt der Bereichshöhe und explizite Wiederherstellung korrigiert.
- Pages-Deployment 41643294425 erfolgreich. Unter https://markusruess.github.io/gastropilot-app/ tatsächlich ausgelieferten Schnellzählungs-Modulimport `20261103-quick-count` im Live-DOM bestätigt. Browser bleibt unangemeldet: kein echter produktiver Speicherklick und keine Bestandsänderung für Tests.
- Ablage: 📦 Lager & Inventur → ⚡ Schnellzählung. Keine neue App-Adresse, Datenbank, Migration, KI-Aufrufe oder zusätzliche Credits veranlasst. Bestands-/Zählhistorie bleibt erhalten.


## Lagermenü mit vier Kacheln – 2026-11-03
- Ausschließlich Bedienung geändert: vier helle Kacheln Schnellzählung, Lagerbestand, Einkauf & Verbrauch und Monatsinventur; jeweils ein Inhaltsbereich direkt unter der aktiven Kachel, erneuter Klick schließt. Dezent grüne Aktivmarkierung. Alle übrigen App-Bereiche unverändert.
- Schnellzählung startet mit höchstens zehn zuletzt tatsächlich gezählten vorhandenen Artikeln. Suche nutzt denselben geladenen Friedrich-Artikelstamm; Hinzufügen ergänzt die bestehende Liste ohne doppelte IDs. Name, letzte Menge/Zeit und leeres großes Mengenfeld nebeneinander. Gemeinsamer Speicherknopf umbenannt; vorhandener atomarer, duplikatsicherer Batch und Scrollschutz wiederverwendet.
- Artikelverwaltung in Lagerbestand integriert. Einkauf & Verbrauch bündelt bestehende Wareneingänge/Rechnungen, Bewegungen, Wareneinsatz, Zuordnungen und Rezepturen; bisherige Einkaufsplanung und Bonit-Artikelanalyse bleiben per direkten Buttons erreichbar. Keine neue Rezepturentwicklung.
- Monatsinventur zeigt zusätzliche rechnerische Monatsendvorschau mit bestehenden Mengen-/Preis-/Zählzeitdaten und PDF/CSV; Teilwert und unbekannte Mengen/Preise ausdrücklich markiert. Bestehende Monatsversionen/Exporte bleiben erhalten.
- Keine Datenbankmigration oder produktive Datenmutation. Vorher lesend: 53 Friedrich-Zählungen; Fingerabdruck 725a5e970ea01b564e568965e76d4465. Neue Zählung schreibt ausschließlich gp_f_stock_counts, keine Wareneingänge. CI/Veröffentlichung folgen.

### Vier-Kachel-Menü – Veröffentlichungsnachweis 2026-11-03
- PR #75 zusammengeführt; Produktivcommit `e75d3d33d806deb737b2241e69b876678ac1c1cb`. PR-CI 41648288961 erfolgreich: 30 bestehende Programmtests, Syntax sowie Chromium-Interaktionen mit Fixtures auf 390/1200 px. Testdaten enthalten mehr als zehn gezählte Artikel; genau zehn initiale Zeilen, Suche/Hinzufügen ohne doppelte IDs, Leerfelder/Null, gemeinsamer Batch, erneute Zählung, Scrollposition, vier Kacheln mit Schließen/Umschalten, bestehende Einkaufsansichten und Monats-PDF geprüft.
- Pages-Deployment 41648516577 erfolgreich. Unter der unveränderten produktiven Adresse tatsächlich ausgelieferten Modulimport `20261103-four-tiles` im Live-DOM bestätigt. Browser zeigt Anmeldung: keine authentifizierte Bedien-/Speicherabnahme und keine echten Bestände für Tests geändert.
- Alle 53 bisherigen Zählereignisse unverändert: identischer Vorher-/Nachher-Fingerabdruck `725a5e970ea01b564e568965e76d4465`. Keine Schema-/Berechtigungsänderung, zweite Artikeldatenbank oder KI-Aufrufe.



## Lagerbestand: tatsächliche Zählung sichtbar und volle Flaschen – 2026-11-03
- Bestandsanzeige trennt die unveränderte letzte tatsächliche Zählmenge und ihren Netto-Warenwert vom unsicheren Rechenbestand/Bonit-Verbrauch. Tageszeit-/Quellkonflikte verdecken keine gespeicherte Zählmenge mehr. Ohne tatsächliche Zählung oder Preis bleibt der jeweilige Wert unbekannt; bestätigte Null bleibt sichtbar.
- Bestehende Einzel- und Schnellzählung: bei Flaschen ganze volle Flaschen eingeben. Ausschließlich neue Eingaben werden mit belegter Gebindegröße einmal in die bestehende Lagereinheit umgerechnet. Gespeicherte Liter bleiben unverändert. Mengen/Einheit/Größe der neuen Eingabe werden zusätzlich im Zählereignis protokolliert. Bestehender Batch/Leerfelder/Null/Scrollschutz bleibt erhalten; keine Wareneingänge aus Zählungen.
- Gebinde aus bestehendem Artikelprofil und verknüpften Rechnungspositionen. Aperol-Rechnungen enthalten 0,7 und 1 l: keine Vorauswahl; kurze Größenauswahl nur aus tatsächlich vorhandenen Rechnungsgrößen. Fehlende Größen sperren die Flaschenumrechnung. Keine Preise aus ungeprüften Belegen übernommen.
- `sql/friedrich-stock-pack-correction.sql`: gezielte, wiederholbare Korrektur der vorhandenen 0,75-l-Flaschenprofile (Einkaufsgebinde und Umrechnungsfaktor des ursprünglichen Flaschenpreises). Hauswein Weißwein HOFER ausdrücklich 1-l-Flasche. Keine bestehenden Artikel, Mengen, Zählereignisse, Einkaufs-/Bonit-Daten oder Monatsstände geändert; keine neue Tabelle, kein neues Menü, keine Rezepturentwicklung oder Berechtigungsänderung.
- Vorher: 53 Zählereignisse, Prüfsumme `725a5e970ea01b564e568965e76d4465`. Metadatenkorrektur mit PostgreSQL-Assertions und vollständigem ROLLBACK geprüft: gespeicherte 7,5 l bleiben 7,5 l; Netto-Flaschenpreis korrekt je Liter; HOFER 1 l; Zählhistorie identisch.
- Lokal: 34 Programmtests und Inline-/Edge-Syntax bestanden. Lokaler Chromium fehlt; Browsernachweis erfolgt in GitHub-CI vor Veröffentlichung. Angemeldete Live-Bedienung noch nicht geprüft. Veröffentlichungs- und Nachher-Nachweise folgen.

### Zählbestand – Veröffentlichung und Datenerhalt 2026-11-03
- PR #76 zusammengeführt; Produktivcommit `0fbf5eb7f587dc87819ea72a48dd717a9bc13c8e`. Abschließende PR-CI 41651665527 und Produktiv-CI 41651937397 erfolgreich: 34 Programmtests, Inline-/Edge-Syntax und reale Chromium-Fixtureinteraktionen auf 390/1200 px. Vorherige PR-CI 41651263251 ebenfalls erfolgreich. Geprüft: gespeicherte Liter bleiben unverändert; tatsächliche Zählmenge samt Wert trotz unbekanntem Rechenbestand sichtbar; mehrere volle Flaschen einmalig umgerechnet; Aperol-Größenauswahl aus vorhandenen Rechnungen; Null/Leerfelder/Batch/Wiederholungszählung/Scrollposition und bisherige Menüs.
- Pages-Deployment 41651937459 erfolgreich. Bestehende produktive Adresse https://markusruess.github.io/gastropilot-app/ neu geladen; ausgelieferten Modulimport `20261103-counted` im Live-DOM bestätigt. Verfügbarer Browser zeigt Anmeldeformular: **keine angemeldete Live-Bedienung und kein produktiver Test-Speicherklick**.
- Metadatenkorrektur in Supabase angewendet, durch gezielte PostgreSQL-Assertions zuvor mit Rollback geprüft. Zusätzlich vorhandene eindeutig bestätigte 0,7-l-Flaschenangabe für Averna aus bestehender Einkaufsposition in dessen Gebindeprofil übernommen; separat mit Rollback geprüft. Keine Rechnung erneut ausgelesen oder neue Lieferung erzeugt; keine KI-Aufrufe.
- Nachher weiterhin **53 Zählereignisse**, unveränderte Prüfsumme `725a5e970ea01b564e568965e76d4465`. Auch ursprünglicher Artikelstamm und sämtliche Lager-Rechnungspositionen haben identische Vorher-/Nachher-Prüfsummen. Änderungen ausschließlich an belegten Gebindeprofilen, nicht an Zählmengen, alten Preisen, Einkaufs-/Bonit-Daten oder Monatsständen. Judith/Judith AI unverändert.
- Fehlende Netto-Preise und ungesicherte Bonit-Rechenbestände bleiben ausdrücklich unbekannt. Die Anzeige der letzten tatsächlichen Zählung ist keine Behauptung eines aktuellen vollständigen Rechenbestands.

## 2026-11-04 – Vollständige mehrseitige BONit-Auslesung
- Fehler nachgewiesen: Artikel-Nachverarbeitung prüfte Z-Nummern mit doppelt maskiertem Regex und lehnte normale Z-Nummern ab. Korrigiert. Erst-Erkennung erzeugt für Friedrich keine ungeprüften Artikel-Archivzeilen mehr; Kandidaten bleiben erhalten und der bestehende Nachverarbeitungsschritt übernimmt erst abgeglichene Einzelartikel.
- Friedrich-spezifische Originalnachverarbeitung verlangt für jedes gespeicherte Foto Seitenbericht, Zeilenzahl und eindeutigen Quellenindex. Gedruckte Seitenfolge, Fortsetzung, unlesbare Zeilen, Gratiszeilen, Einzelpreis × Menge, Artikelsumme, Tagesdatum/Z, Zahlungsarten/Bonanzahlen und gedruckte Steuergruppen werden kontrolliert. Steuerdifferenzen der Artikel werden gesondert gemeldet; gedruckte Summen bleiben maßgeblich. Rücknahmenblock wird separat erhalten und nicht erneut abgezogen.
- Neue SECURITY-INVOKER-RPC `gp_f_import_bonit_articles`: bestehende Mitgliedschaft/RLS, Friedrich-only, Transaktionssperre je Geschäftstag, atomarer Artikelbatch; Wiederholung unverändert ohne neue Zeilen. Gleiche Anzahl/Summe mit abweichender Artikelidentität wird abgewiesen; keine überschriebenen Betriebsdaten.
- Vorhandene Originalpfade wiederverwendet; erfolgreiche Neuauslesung mit Fingerabdruck aller Fotos zwischengespeichert, kein weiterer KI-Aufruf bei identischen Quellen. Keine neue App-Adresse, Testkonten oder Fotoarchivierung eingeführt. Judith-Ablauf und Judith AI unverändert.
- Vorliegender dreiseitiger Abschluss erneut visuell kontrolliert; sämtliche 73 Originalzeilen vorhanden und Gesamtsumme/Paginationszuordnung abgeglichen. Steuerdetail-Prüfhinweis bleibt; keine geschätzte Steuerkorrektur. Abschlusssummen und Artikelumsätze unverändert.
- 53 Programmtests und Inline-/Edge-Syntax bestanden; Datenbanktests mit bestehendem autorisierten Nutzer und anschließendem vollständigem Rollback: Import, Wiederholung, Identitätsabweichung trotz gleicher Summe, Summenfehler, unberechtigter Nutzer. Veröffentlichung/Live-Nachweise folgen.

### Mehrseitige BONit-Fotos – Veröffentlichungsnachweis 2026-11-04
- PR [#77](https://github.com/MarkusRuess/gastropilot-app/pull/77) zusammengeführt; Produktivcommit `52a7d93f9326f0bdbef70b49ed857d40859a7896`. PR-CI `41822558159` und Produktiv-CI `41822713786` erfolgreich: 53 Programmtests, Syntax und bestehende Chromium-Fixturetests bei 390/1200 px.
- Pages-Deployment `41822713777` erfolgreich. Bestehende produktive Adresse: aktualisierte `upload.html` und `friedrich-pages.mjs` tatsächlich mit HTTP 200 ausgeliefert; neue Prüfhinweis-Anzeige und Validierungsmodul im Live-Quelltext bestätigt.
- Supabase-Migration `friedrich_bonit_all_pages_v1` aktiv; neue RPC ausschließlich SECURITY INVOKER, bestehende Mitgliedschaft/RLS, anonymer Aufruf gesperrt. Neue SQL-Tests vor Veröffentlichung mit vollständigem ROLLBACK bestanden; kein Testbeleg verblieben. Sicherheitsadvisor meldet keine neue RPC-Warnung.
- `analyze-receipt` Version 48 ACTIVE. Beide deployten Quelldateien exakt mit GitHub verglichen; bisherige Authentifizierung unverändert, echter anonymer POST liefert HTTP 401.
- Alle drei vorhandenen Originalfotos visuell erneut geprüft. 73 gespeicherte Originalzeilen inklusive kostenloser/mehrfacher Artikelzeilen durch neue Validierung geprüft: Seiten 1/2 mit 26/47 Zeilen, dritte Quelle mit Summen und Zahlungsarten; keine Vollständigkeitsfehler, nur Steuerdetailwarnungen. Kein neuer Upload oder erneute KI-Auslesung dieses vorhandenen Abschlusses nötig.
- Eindeutig falsch transkribierter Steuersatz der Position 3039 anhand Original korrigiert; vorheriger Satz in `original_tax_correction` erhalten. Verbleibende Differenz zwischen Artikelsteuergruppen und gedruckten Steuergruppen zur Prüfung markiert. Keine erfundene Zuordnung, Änderung der Tages-/Netto-/Zahlungs-/Artikelumsatzsummen oder Doppelbuchung. Produktiv bestätigt: genau ein Abschluss und 73 Artikelzeilen zum geprüften Z, Artikelsumme identisch zum Brutto.
- **Nicht bestätigt:** vollständiger angemeldeter Kamera-/Mehrfoto-Upload mit realem Mitarbeiterkonto. Keine Testkonten oder Produktionsänderungen für Browser-Fixtures. Technische Veröffentlichung und anonymer Zugriffsschutz sind bestätigt, echte authentifizierte Bedienabnahme bleibt offen.

## 2026-11-04 – Abschließender Originalabgleich Z 1855
- Erneut lesend bestätigt: genau ein Abschluss, 73 Artikelzeilen (69 unterschiedliche Nummern); alle Nummern und Einzelpreise vorhanden, keine Multiplikationsfehler. Bezahlte, kostenlose und abweichende Preiszeilen bleiben separat; keine erneute Umsatz-/Artikelbuchung.
- Toast 309 ist nach Original mit 10 % gespeichert. Alle drei Fotos erneut geprüft, insbesondere vergrößerter Originalausschnitt der Positionen 3039/3040. Gedruckte Artikelsteuersätze ergeben eine andere Steueraufteilung als der gedruckte Steuer-/Artikelgruppenblock. Der verbleibende Unterschied entspricht der Gruppe Sonstige Erlöse 10 % und der Differenz der Weinpositionssumme zur gedruckten Weingruppe. Keine einzelne Position darf daraus geraten werden; Original-Steuersummen erhalten, `vat_summary_status=source_conflict`.
- Echte gespeicherte Artikel durch die unveränderte produktive `articleFamily`/`groupTopArticles`-Implementierung gerechnet: vollständige Umsatzsumme erhalten, Top-30-Rangliste erzeugbar, alle Mengen × Einzelpreise korrekt. Gemeinsame Monatsabfrage und Lager-Verkaufsview enthalten sämtliche Zeilen; keine ergänzende Programmänderung erforderlich.
- Bonanzahlen anhand Original als 90 bezahlt plus zwei kostenlose Belege nachgewiesen; ergänzende bestätigte Metadaten gespeichert. Abschlussdatum, Betrag, Zahlungsarten, Nettoumsatz und Originalartikelbeträge unverändert. Keine neuen Originaldateien in App-Speicher oder Repository hochgeladen; vorhandene Originale nicht gelöscht.
- Einkaufsplanung: 25 Zeilen mit vorhandenen Regeln, 48 ohne Rezeptzuordnung. Zusätzliche nachgewiesene Prüfhinweise: Kaffee-Regel 1400 steht aktuell auf 0,8 g trotz vereinbarter 8 g; mehrere ältere Flaschenregeln verwenden trotz Lager-Einheit Liter noch Flaschenfaktoren. Im Rahmen dieses Abschlussabgleichs keine bestehenden Rezepturen oder Bestände ungeprüft überschrieben. Entsprechend **keine vollständige Freigabe der Einkaufs-/Verbrauchsberechnung**.
- Datenbank-Assertions zu Anzahl und Summe bestanden. Tatsächliche bestätigte Prüfdaten in `bonit_daily_closings.raw_data.z1855_final_check`; Steuerkonflikt und Rezeptgrenzen bleiben sichtbar dokumentiert. Diese Daten-/Metadatenübernahme ist unmittelbar produktiv; bestehende veröffentlichte App wird verwendet. Authentifizierte Live-Bedienung weiterhin nicht nachgewiesen.

## 2026-11-04 – Gezielte Abschlusskontrolle: Kaffee und Weinregeln Z 1855
- Keine neue Entwicklung/Neuauslesung: vorhandene Stammdaten, `gp_ingredient_links`, Regeln und Artikelquellen gezielt geprüft. Kein KI-Aufruf. QA-Branch lesend berücksichtigt, nicht übernommen.
- SQL-Datenkorrektur `sql/friedrich-z1855-reconcile.sql`: Espresso 1400 von 0,8 g auf ausdrücklich vereinbarte 8 g berichtigt; doppelt 16 g und Dose 1.500 g bestätigt. Elf in Z 1855 verwendete alte Flaschenfraktionen anhand vorhandener 0,75-l-Profile einmalig auf Liter berichtigt. Keine vorhandenen Liter-Zählmengen umgerechnet.
- Sechs belegte Regelkomponenten ergänzt, ausschließlich bestehende Lagerartikel: Soda 1512/1513; Pfaffl-Flasche 3049; Neumeister-Flasche 4014; Sommerspritzer 3057 nur vorhandener Weinanteil; Crodino 1519 zusätzlich vorhandener Betreiber-Sodaanteil. Fünf ursprünglich ganz unzugeordnete Artikelnummern/sechs Zeilen erhalten somit eine belegte (teils unvollständige) Grundlage.
- Vorherige zwölf Regelstände und sechs Neuanlagen im privaten Abschluss-Audit `raw_data.z1855_rule_corrections` erhalten. Wiederholung erzeugt keine weiteren Regeln und überschreibt den Audit nicht.
- Ursprüngliche 48 Zeilen betreffen 45 Nummern; vollständige Liste und Status in [PRUEFUNG_Z1855_REZEPTZUORDNUNGEN.md](PRUEFUNG_Z1855_REZEPTZUORDNUNGEN.md). Nachher 42 Zeilen / 40 Nummern vollständig ohne Zuordnung; Sommerspritzer zusätzlich nur teilweise hinterlegt. Nicht belegte Lebensmittelmengen, Getränkemarken und Cocktailkomponenten bleiben offen.
- Gezielt mit vollständigem Rollback getestet, dann produktiv ausgeführt und Wiederholung erneut mit Rollback geprüft: 12 Korrekturen + 6 Ergänzungen; Wiederholung 0 + 0. Z1855-Referenzverbrauch: Kaffee 504 g einschließlich Gratisbezügen; Prosecco 1 l; Freixenet 3 l. Hauswein HOFER 1-l-Gebinde unverändert bestätigt.
- Vorher-/Nachher-Fingerabdrücke identisch für sämtliche gespeicherten Inventurartikel, Zählungen, Monatsstände, Friedrich-Einzelartikel sowie sämtliche Abschlussbeträge/Zahlungsarten/Bonanzahlen. Weiterhin genau 73 Z1855-Zeilen; keine neue Kosten-/Umsatz-/Lieferbuchung. Korrektur betrifft nur Regeln und Prüfmetadaten.
- Steuerkonflikt unverändert: gedruckte Einzelsteuersätze und Summenblock widersprechen sich; Toast 10 % korrekt. Ohne zusätzliche eindeutige Bonit-Transaktionsgrundlage keine Artikelumsteuerung. Keine gesetzlichen Steuerannahmen aus Produktnamen.
- Datenkorrektur ist direkt in der bestehenden produktiven Supabase wirksam; vorhandene `gp_f_stock_state`-/Einkaufsansicht verwendet diese Regeln. Keine Änderung an App-Code, Links, Anmeldungen, Berechtigungen, Judith oder Judith AI nötig. Authentifizierte Live-Browserbedienung bleibt unbestätigt; tatsächliche DB-Regeln und Verbrauchswerte lesend geprüft.

### Nachweis gezielter Regelkorrekturen 2026-11-04
- PR [#78](https://github.com/MarkusRuess/gastropilot-app/pull/78) zusammengeführt; Commit `f00a035bc2f0cdd00f4a0d451e1e027681a444f7`. SQL und vollständige Zuordnungsliste auf GitHub gespeichert; keine neue App-Programmversion erforderlich, da bestehende Ansichten dieselben DB-Regeln verwenden.
- Produktiv geprüft: 18 Auditpositionen (12 vorherige Regeln + 6 Neuanlagen), weiterhin 42 Zeilen ganz ohne Regel. `gp_f_stock_state()` tatsächlich auf produktiver Datenbank aufgerufen: Illy wird in Gramm mit 1500-g-Gebinde geführt; HOFER-Hauswein in Litern mit 1-l-Gebinde. Tatsächliche Zählwerte bleiben unverändert, rechnerische Bestandsunsicherheiten werden weiterhin ausgewiesen.
- Datenkorrektur vorab mit Rücknahme getestet; wiederholte Anwendung ebenfalls mit Rücknahme geprüft: 0 Korrekturen/0 Neuanlagen. Keine zusätzliche KI, keine neuen Testkonten oder Vollprüfung der unveränderten Anwendung. Der bestehende Live-Link bleibt erhalten; angemeldete Browserbedienung wurde nicht bestätigt.


## 2026-11-05 – Abschlussauftrag Fotoupload Judith & Friedrich, PR #79
- Vorhandene Korrektur aus `fix/mobile-photo-picker-20261105` übernommen; keine Neuentwicklung der Upload-/Erkennungslogik. Native Label-Aktivierung für Kamera und Foto-/Dateiauswahl; bestehende IDs, Change-Handler, Verarbeitung und Betriebszuordnung erhalten.
- Gesamtübersicht, Zentrale-/Judith-/Friedrich-Projektstände, aktuellen Quellcode und QA-Branch `qa/automated-checks-20261102` geprüft. QA-Branch nicht pauschal übernommen.
- Supabase-Struktur und bestehende Mitgliedschafts-/Owner-RLS der betroffenen Tabellen lesend geprüft. Keine Datenbank-, Rollen-, Berechtigungs- oder Judith-AI-Änderung. `analyze-receipt` prüft Benutzer und Betriebsmitgliedschaft; Aufrufe verwenden weiterhin `business_id`.
- Vorhandener SHA-256-Wiederholungsimport und getrennte Ablagepfade mit tatsächlich extrahierter `secureOriginal`-Funktion gegen In-Memory-Datenbank geprüft: Wiederholung innerhalb eines Betriebs verwendet vorhandenen Beleg; identische Datei im anderen Betrieb bleibt getrennt. Keine produktiven Testbuchungen oder Testnutzer.
- Lokal bestanden: 19 Belegseiten-Tests, 24 Lager-/Trennungs-Tests, 10 Einkaufs-Tests, 2 Hash-/Zuordnungsszenarien; Inline-/Edge-Syntax und statischer Zentrale-Test aus QA-Branch. Browserstart lokal technisch blockiert; deshalb separater GitHub-Actions-Lauf für Chromium/WebKit mit 390px und Touch.
- Reproduzierbare Zusatzprüfungen: `scripts/test-mobile-photo-picker.mjs`, `.github/workflows/qa-mobile-photo-picker.yml`. Synthetische Komponententests sind ausdrücklich keine vollständige Live-Belegerkennung.
- Echte Live-Bedienabnahme offen: bestehender Live-Link zeigt in der verfügbaren Sitzung die Anmeldung. Keine vorhandene angemeldete Sitzung und kein physisches Smartphone verfügbar. Deshalb sind Kameraaufnahme am Gerät, echte OCR und dauerhafte Speicherung beider Betriebe nicht als live bestätigt gemeldet.
- Bekannte unveränderte Grenze: bestehender Upload archiviert Originale vor der Erkennung in `invoice-originals`. Dieser reine Picker-Auftrag ändert weder bestehende Originale noch deren Aufbewahrung; die allgemeine Vorgabe temporärer Verarbeitung ist damit nicht neu technisch nachgewiesen.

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


## Bonit-Originale Z 1860 und Z 1861 – 2026-11-11
- Z 1860, Geschäftstag 09.11.2026: bereits vorhanden; 73 Artikelzeilen = 1.387,80 € brutto. Zahlungsarten 941,20 € bar + 446,60 € Karte; Steuergruppen 405,40 € (10 %) + 982,40 € (20 %). Keine erneute Buchung.
- Z 1861, Geschäftstag 10.11.2026 laut Original (Buchung 10:23–21:46, Druck 21:50): fehlender Abschluss und 52 Einzelartikelzeilen einmalig ergänzt. Brutto 1.092,60 €, netto 954,05 €, bar 732,10 €, Karte 360,50 €, 58 Rechnungen. Artikelgruppen 574,90 € (10 %) + 517,70 € (20 %); Artikelzeilen summieren sich exakt auf 1.092,60 €. Gratis-/Nullzeilen erhalten.
- Verifikation: erneute lesende Supabase-Abfrage bestätigt für beide Z-Nummern Artikelanzahl, Artikelsumme, Steuergruppen und Zahlungsarten. Kein Code- oder Schemaeingriff; keine Änderung an Judith oder Judith AI. Angemeldete Live-App-Anzeige nicht geprüft.
## 2026-11-18 – Z 1867, seitengetrennte Zahlarten

Die drei im Chat vorliegenden Originalfotos belegen Z 1867 für den Geschäftstag 17.11.2026 (Buchungen 10:23–22:19, Druck 22:24), 1.513,60 € brutto, 1.304,31 € netto und 79 Rechnungen. Steuergruppen: 567,30 € bei 10 % und 946,30 € bei 20 %. Bar 1.088,70 € (63 Rechnungen), Karte 424,90 € (15), eine kostenlose Einladung auf Seite 3. Die bezahlten Zahlarten stehen auf Seite 2. Am 18.11. war noch kein Upload dieses Belegs in Friedrichs `documents` und kein Z-1867-Abschluss in `bonit_daily_closings` vorhanden. Chat-Anhänge sind kein Upload in die App; keine Datenbankbuchung vorgenommen.

Der Friedrich-spezifische Artikelprüfzweig verlangte Bar, Karte und Gratisrechnung auf derselben Fotoseite. Die Zahlartenlesungen der beiden Schlussseiten werden nun je gedruckter Zeile einmalig kombiniert; widersprechende doppelte Zeilen und unpassende Bezahlsumme bleiben gesperrt. 23 lokale BONit-Seitentests einschließlich der echten Aufteilung von Z 1867 bestanden. Ein erneuter angemeldeter Drei-Seiten-Upload und die Artikelzeilen-Gesamtsumme sind noch nicht live geprüft; die Funktion darf erst nach Originalabgleich als vollständig verbucht gelten. Judith und Judith AI unverändert.

## 2026-11-19 – BONit Z 1868 vom 18.11.2026

Die drei Chat-Originalfotos zeigen Buchungen am 18.11. von 09:34 bis 22:17, Druck um 22:18. Geschäftstag 18.11., Brutto 2.049,50 €, Netto 1.770,76 €, Bar 1.370,50 € (79), Karte 679,00 € (19), eine kostenlose Einladung, insgesamt 99 Rechnungen. Steuergruppen: 10 % 829,50 € brutto/754,09 € netto/75,41 € Steuer; 20 % 1.220,00 €/1.016,67 €/203,33 €. 26 + 40 Artikelzeilen summieren sich centgenau auf beide Gruppen; die separat gedruckte Rücknahme -6,00 € ist nicht nochmals abzuziehen.

`sql/friedrich-z1868-chat-original.sql` hat nach Existenzprüfung einmalig 1 Abschluss und 66 Artikelzeilen eingefügt. Die drei Chat-Originale sind in den Quelldaten über Library-IDs referenziert; es wurde kein App-Upload oder `documents`-Datensatz erfunden. Supabase-Rückprüfung: 66 Artikel, 2.049,50 € Artikelsumme, 829,50 €/1.220,00 € Steuergruppen; `gp_f_stock_sales` zeigt 66 Quellen. Z 1867 war zwischenzeitlich anderweitig erfasst und blieb unberührt (63 Zeilen, 1.513,60 €).

Die Korrektur für auf Seiten 2/3 getrennte Zahlarten wurde als PR #135 nach CI 44295006242 in `main` übernommen und `analyze-receipt` v62 mit JWT produktiv aktiviert. 23 lokale Tests bestanden. Ein neuer automatischer Drei-Seiten-Upload und die angemeldete Kalenderansicht sind in diesem Durchlauf nicht live nachgewiesen; Judith und Judith AI unverändert.



## 2026-11-20 – BONit Z 1869 vom 19.11. originalgeprüft

Drei Chat-Originalfotos: Buchung 19.11.2026 10:14–22:20, Druck 22:22; 1.708,60 € brutto, 1.460,13 € netto, 94 Rechnungen. Bar 1.116,70 € (74), Karte 591,90 € (19), eine kostenlose Einladung. 10 %: 479,10 € brutto/435,55 € netto/43,55 € Steuer; 20 %: 1.229,50 €/1.024,58 €/204,92 €. 26 + 39 Artikelzeilen samt Nullpreiszeilen stimmen centgenau mit den gedruckten Gruppen überein. Sperre und Existenzprüfung vor der einmaligen Buchung; Supabase-Rückprüfung: 1 Abschluss, 65 Artikelzeilen, 1.708,60 € Artikelsumme. Originale über drei Library-IDs in den Quelldaten referenziert, kein App-Upload erfunden. Angemeldete Live-Kalenderansicht und automatische Fotoverarbeitung in der App nicht nachgewiesen. Judith und Judith AI unverändert.


## 2026-11-21 – BONit Z 1870, Geschäftstag 20.11. originalgeprüft

Vier Chat-Originalfotos: Buchung von 20.11.2026 10:12 bis 21.11.2026 01:53; Druck 21.11.2026 01:53. Der Geschäftstag ist 20.11., nicht der Druck- oder Uploadtag. 2.539,60 € brutto, 2.184,11 € netto, 138 Rechnungen; Bar 1.834,60 € (110), Karte 705,00 € (27), eine kostenlose Einladung. Steuergruppen: 10 % 894,60 € brutto/813,27 € netto/81,33 € Steuer; 20 % 1.645,00 €/1.370,83 €/274,17 €. 26 + 58 + 9 = 93 Artikelzeilen stimmen centgenau mit Summe und Steuergruppen überein. Seite 4 enthält nur die Fortsetzung der Rücknahmen (-4,50 €, -38,00 €); Seite 3 nennt weitere -2,10 € und -9,00 €. Diese stehen als Beleginformation in `raw_data`, wurden nicht erneut vom gedruckten Umsatz abgezogen. Nach Existenzprüfung und transaktionaler Sperre wurden einmalig Abschluss und 93 Artikelzeilen für 20.11. in Supabase erfasst. Rückprüfung: 1 Abschluss, 93 Artikelzeilen und 2.539,60 € Artikelsumme. Vier Originale sind über Library-IDs referenziert; kein App-Upload oder `documents`-Datensatz erfunden. Angemeldete Liveansicht und automatischer Upload für Schichten über Mitternacht in diesem Durchlauf nicht nachgewiesen. Judith und Judith AI unverändert.


## 2026-11-22 – BONit Z 1871, Geschäftstag 21.11. originalgeprüft

Vier Chat-Originalfotos: Buchung 21.11.2026 10:21–23:38, Druck 23:41. 3.264,30 € brutto, 2.813,02 € netto, 134 Rechnungen; Bar 1.919,00 € (97), Karte 1.345,30 € (36), eine kostenlose Einladung. Steuergruppen: 10 % 1.224,50 € brutto/1.113,18 € netto/111,32 € Steuer; 20 % 2.039,80 €/1.699,83 €/339,97 €. Alle 26 + 58 + 9 = 93 Artikelzeilen samt Nullpreiszeilen ergeben exakt die gedruckte Gesamt- und Steuergruppensumme. Seite 4 setzt nur Rücknahmen fort; fünf Rücknahmen stehen getrennt in raw_data und wurden nicht erneut vom gedruckten Umsatz abgezogen. Existenzprüfung und transaktionale Sperre vor einmaliger Buchung in Supabase; Rückprüfung: 1 Abschluss, 93 Artikelzeilen, 3.264,30 € Artikelsumme. Vier Originale sind über Library-IDs referenziert, keine App-Upload-Behauptung. Angemeldete Live-Kalenderansicht und automatischer Foto-Upload nicht in diesem Durchlauf bestätigt; Judith und Judith AI unverändert.


## 2026-11-23 – Oktober-Periodenabschluss Z 66 und Artikelquellen

Sieben Originalseiten vom 01.–31.10.2026: 27 Tagesabschlüsse Z 1827–1853, 55.138,40 € brutto, 47.324,90 € netto, 35.763,20 € bar, 19.375,20 € Karte und 2.859 Rechnungen. Supabase enthält 27 Tage mit identischem Brutto, Bar, Karte und Rechnungszahl; die Summe einzeln gerundeter Tagesnettos beträgt 47.324,89 € (0,01 € Differenz zur Periodenrundung). Periodenbericht nicht nochmals als Umsatz gebucht.

Artikel-Rohdaten 60.284,70 €: Doppelimporte 16.10. (2.400,90 €), 22.10. (993,60 €), 23.10. (1.751,80 €) ergeben 5.146,30 € Überzählung. Zugleich waren am 24.10. zwei ergänzende Quellchargen (1.788,30 € + 2.089,40 €) vorhanden, von denen die bisherige Lageransicht nur eine zeigte. Die Friedrich-spezifische selektierte Ansicht wählt jetzt bei centgenau vollständiger Rohsumme alle Teilchargen, andernfalls eine geprüfte Quellcharge. Rückprüfung Oktober: 27 Tage, 2.081 ausgewählte Artikelzeilen, 55.138,40 € statt zuvor 53.350,10 € in der Lageransicht. Originalzeilen unangetastet. Friedrich-App-Monatsabfragen und Artikelpreise verwenden diese Ansicht; Judith bleibt auf bisheriger Quelle. Inline-Syntax und 47 gezielte Tests bestanden. Angemeldete Live-App-Auswertung noch nicht nachgewiesen.

## 2026-11-24 – BONit Z 1872 vom 23.11.2026
Drei Chat-Originalfotos: Buchung 23.11. 10:20–21:40, Druck 21:40. Brutto 928,20 €, netto 803,91 €, bar 729,40 € (48 Rechnungen), Karte 198,80 € (9), zwei kostenlose Einladungen, insgesamt 59 Rechnungen. Steuergruppen: 10 % 401,40 € brutto / 364,91 € netto / 36,49 € Steuer; 20 % 526,80 € / 439,00 € / 87,80 €. Alle 26 + 32 = 58 Artikelzeilen einschließlich Gratispositionen wurden gegen die Originalseiten und beide Steuergruppen centgenau abgeglichen. Nach Z-/Datums-Existenzprüfung und transaktionaler Sperre genau einen Abschluss und 58 Zeilen in Friedrich erfasst. Produktive Rückprüfung: 1 Abschluss, 58 rohe und 58 ausgewählte Artikelzeilen, jeweils 928,20 €; Bar + Karte stimmt. Originale in raw_data über Library-IDs referenziert; kein App-Upload oder documents-Datensatz erfunden. Keine physische Lagerbuchung, keine Änderung an Judith/Judith AI. Angemeldete Live-App-Anzeige und automatischer Drei-Seiten-Upload in diesem Durchlauf nicht geprüft.

## 2026-11-26 – BONit Z 1874 vom 25.11.2026
Drei Chat-Originalseiten: 1.515,50 € brutto, 1.311,68 € netto, 911,60 € bar (51 Rechnungen), 603,90 € Karte (18), eine kostenlose Einladung, insgesamt 70 Rechnungen. Steuergruppen: 643,70 € brutto zu 10 % und 871,80 € zu 20 %. 27 + 32 = 59 Artikelzeilen ergeben beide Steuergruppen und Gesamtsumme centgenau; Gratiszeile erhalten. Die separat aufgeführten Rücknahmen -5,20/-5,80/-4,10 € sind bereits im Abschluss enthalten und wurden nicht erneut abgezogen. Nach Existenzprüfung und transaktionaler Sperre genau einen Abschluss und 59 Artikelzeilen ausschließlich für Friedrich in Supabase erfasst. Rückprüfung der produktiven Auswahlansicht: 59 Zeilen, 1.515,50 €, Steuergruppen centgenau. Drei Originale über Library-IDs in Quelldaten referenziert; kein Pilot-Fotoupload behauptet. Keine physische Lagerbuchung. Angemeldete Liveansicht und automatische Mehrseitenverarbeitung nicht geprüft; Judith/Judith AI unangetastet.

## 2026-11-27 – BONit Z 1875 vom 26.11.2026
Drei Chat-Originalseiten: 1.345,40 € brutto, 1.149,01 € netto, 749,30 € bar (34 Rechnungen), 596,10 € Karte (18), eine kostenlose Einladung, insgesamt 53 Rechnungen. Steuergruppen 10 %: 367,50 € brutto / 334,09 € netto / 33,41 € Steuer; 20 %: 977,90 € / 814,92 € / 162,98 €. Sämtliche 26 + 34 = 60 Artikelzeilen einschließlich Gratispositionen mit dem Foto abgeglichen: Artikel- und Steuergruppensummen centgenau. Vor der transaktional gesperrten Übernahme Z-Nummer und Geschäftsdatum auf bestehende Abschluss-/Artikelbuchungen geprüft. Genau ein Abschluss und 60 Zeilen in Friedrich gespeichert; produktive Rücklesung der Auswahlansicht: 60 Zeilen, 1.345,40 €. Chat-Originale in raw_data über Library-IDs referenziert, kein Pilot-Fotoupload oder documents-Datensatz erfunden. Keine physische Lagerbuchung, Judith/Judith AI unverändert. Angemeldete Live-App und automatischer Drei-Seiten-Upload nicht geprüft.

## 2026-11-28 – BONit Z 1876 vom 27.11.2026
Drei Chat-Originalfotos: 1.886,30 € brutto, 1.621,40 € netto, 1.024,60 € bar (65 Rechnungen), 861,70 € Karte (27), eine kostenlose Einladung, insgesamt 93 Rechnungen. Steuergruppen 10 %: 653,20 € brutto / 593,82 € netto / 59,38 € Steuer; 20 %: 1.233,10 € / 1.027,58 € / 205,52 €. Alle 26 + 50 = 76 Artikelzeilen einschließlich Gratispositionen mit Originalseiten abgeglichen, Steuergruppen centgenau. Nach Z-/Datumsprüfung mit transaktionaler Sperre genau einen Friedrich-Abschluss und 76 Artikelzeilen gespeichert. Produktive Auswahlansicht: 76 Zeilen / 1.886,30 €. Originale in raw_data über Library-IDs referenziert, kein App-Fotoupload oder documents-Datensatz behauptet. Keine physische Lagerbuchung, Judith/Judith AI unverändert. Angemeldete App-Liveansicht und automatischer Drei-Seiten-Upload nicht geprüft.

## 2026-11-29 – BONit Z 1877 vom 28.11.2026
Drei Chat-Originalfotos: 2.356,40 € brutto, 2.029,92 € netto, 1.275,90 € bar (65 Rechnungen), 1.080,50 € Karte (35), eine kostenlose Einladung, insgesamt 101 Rechnungen. Steuergruppen 10 %: 874,50 € brutto / 795,00 € netto / 79,50 € Steuer; 20 %: 1.481,90 € / 1.234,92 € / 246,98 €. Alle 26 + 52 = 78 Artikelzeilen einschließlich Nullpreispositionen mit Originalseiten abgeglichen; Summen centgenau. Nach Z-/Datumsprüfung mit transaktionaler Sperre genau einen Friedrich-Abschluss und 78 Artikelzeilen gespeichert. Produktive Rücklesung: ein Abschluss, 78 Zeilen und 2.356,40 €; Auswahlansicht ebenfalls 78 Zeilen und 2.356,40 €. Originale in raw_data über Library-IDs referenziert; kein App-Upload oder documents-Datensatz behauptet. Keine physische Lagerbuchung, Judith/Judith AI unverändert. Angemeldete App-Liveansicht und automatischer Drei-Seiten-Upload nicht geprüft.

## 2026-12-10 – Hobex-Gebührenbeleg zunächst nur lesen
Das Friedrich: Erkennung des eindeutigen einseitigen DIS-Textformats ohne OCR/KI. Rechnungsnummer, Datum und beide Gebührensummen werden geprüft. Die Vorschau unterscheidet Gebühren von Auszahlung und Kartenumsatz und verändert weder Original, Zahlungsstatus noch Kostenbuchungen. Wiederholtes Öffnen speichert nichts; nicht unterstützte Formate bleiben zur Prüfung. Nächste getrennte Schritte: weitere Formate und ein lesender Abgleich mit den tatsächlichen Auszahlungsdaten.
