# Friedrich: PDF-Bankimport

Im Friedrich-Betrieb unter **Unterlagen hochladen → Friedrich-Bankauszug (PDF) prüfen**. Bankdateien mit erkennbaren Namen gehen auch aus dem normalen Upload in dieselbe Prüfung. Bereits im Friedrich-Uploadarchiv liegende Bank-PDFs können dort erneut geprüft werden. Eingelesen werden ausschließlich bekannte, anhand des PDF-Kontokopfs identifizierte Friedrich-Konten.

- Alle Seiten werden lokal mit der vorhandenen PDF.js-Version ausgewertet. Das Bank-PDF wird dabei nicht neu ins Archiv hochgeladen. Keine OCR- oder KI-Kosten. Bildscans bzw. unbekannte Layouts führen zu einer verständlichen Fehlermeldung statt einem Teilimport.
- Der Abgleich prüft Volksbank-Tagessalden zwischen benachbarten Buchungstagen sowie den Raika-Anfangs- und Endsaldo. Für den ältesten Volksbank-Buchungstag gibt es in diesem Reporttyp keinen Anfangssaldo.
- Geprüfte neue Buchungen werden einmalig hinzugefügt. Bestehende Buchungen werden nicht verändert. Gleiches Datum und Betrag bei ungeklärtem Empfänger bleiben offen. Erkennbar eindeutige Miete, Gehalt, Steuer, Kartenabrechnung und Bareinzahlung erhalten eine Kategorie; keine zusätzliche Umsatzbuchung. SEPA-Sammler werden markiert, aber nicht aus dem Summenbetrag geschätzt. Die bekannte Rechnungsabgleich-Ansicht bleibt unverändert.
- Abnahme: unit tests mit 16 Seiten, Jahreswechsel, Soll/Haben, beide Banklayouts, 13 vorhandene Buchungen, Wiederholung und unlesbare Seiten. Keine echten Kontoauszüge oder Buchungsdetails in GitHub/CI.
