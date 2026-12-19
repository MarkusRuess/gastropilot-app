# Bestellschein fotografieren (Friedrich AI)
 
Stand: Nur Entwurf. Die Review-Validierung prüft eindeutige Mengen, Kundentelefon, Abholtermin und bewusste Bestätigung. Der geschützte Kalender-Schreibvorgang ist separat gegen Testdaten geprüft; keine Migration produktiv aktiviert. Handschrifterkennung bleibt vor Aktivierung zu verifizieren. Lokaler mobiler Kamera-/Dateiauswahl-Entwurf unter `friedrich-ai/bestellschein-foto.html`. Absichtlich nicht im Teammenü und kein Upload, kein OCR-Anbieter, keine Produktionsdaten, kein Kalendereintrag. Erst nach untenstehenden Tests im Teammenü aktivieren. Dann Foto → erkannte Felder und Originalausschnitte kurz prüfen → einmal übernehmen. Die Erfassung ist ein eigener Papierauftrag, keine Woo-Synchronisierung und keine Kundenmail.

## Leseregeln für den vorhandenen Zettel

- Foto vollständig einschließlich Rand unter dem Formular; bei abgeschnittenem/beschattetem Gebiet neues Foto anfordern, nicht leere Kästchen annehmen.
- Seite ausrichten anhand der gedruckten Produktzeilen und Kästchen. Menge nur aus ihrem Kästchen auslesen, nie aus den daneben abgedruckten Preisen. Palette der erlaubten Artikel aus dem Friedrich-Katalog (kein Erfinden). Leere Kästchen von unleserlichen unterscheiden.
- Name im Kundenblock; Telefonnummer, Datum und Uhrzeit auch handschriftlich **unter** dem Formular suchen. Drucknummern aus der Fußzeile niemals als Kundentelefon verwenden.
- Jedes besetzte Kästchen mit Originalausschnitt und gelesener Menge anzeigen. Bei widersprüchlicher Menge gezielt nur diese Zeile nachfragen; nicht vorbefüllen, falls unklar. Korrektur immer erlauben. Datum/Uhrzeit in Europe/Vienna, keine Schätzung von Tagesdatum, Uhrzeit oder Telefonnummer.
- Rechnungsdaten, Fotos und echte Kundendaten nicht in öffentliche Dateien, Testdaten oder Logs übernehmen. Keine Drittanbieter-OCR oder Zusatzkosten ohne Freigabe. Unterstützung für deutsche Druckschrift plus handschriftliche Ziffern mit synthetischen Testzetteln separat nachweisen; allgemeine Browser-OCR hat bei Handschrift bislang nicht gereicht.
- Vor der Speicherung Authentisierung, feldweise Plausibilitätskontrolle und einen doppelten Eintrag durch Wiederholung sicher abfangen. Kein Speichern/Weitergeben des Fotos ohne gesondert abgesicherten, beschränkten Workflow.

## Abnahmetests (nur fingierte Angaben)

| Fall | Soll |
|---|---|
| Klarer Zettel: 19 × 10er Box, Anna Muster, 18.12.2026 10:30, fingierte Telefonnummer im unteren Rand | Zeigt 19 Boxen und 190 Brötchen; Datum, Zeit und Telefon aus Handschrift; noch kein Kalendereintrag |
| Handschrift der Menge kann 13 / 18 / 19 sein | Dialog verlangt Mengenbestätigung, keine automatische Buchung |
| Gedruckte Geschäftsnummer neben Kundennummer | Nur handschriftliche Kundennummer übernehmen |
| Mehrere ausgefüllte Zeilen in beiden Spalten | Jede Zeile einzeln, Menge dem richtigen Artikel zugeordnet |
| Unterer Rand fehlt, Bild verwackelt und Zahl verdeckt | Neues Foto oder betroffenes Feld prüfen, keine falschen Nullwerte |
| Nach Speichern Doppel-Tap oder Timeout mit erneutem Versuch | Genau ein Eintrag; gleiche Anfrage liefert ursprüngliches Ergebnis |
| Nicht angemeldet oder Sitzungswechsel | Keine Daten aus vorheriger Sitzung, keine Speicherung |
| iOS Safari und Android Chrome | Kamera oder Auswahl, Vorschau, ersetzbar; nur bestätigter Auftrag an Kalender |
