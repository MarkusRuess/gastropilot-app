# GastroPilot Judith: Bankauszug ausschließlich prüfen

Unter **Unterlagen hochladen → Judith-Bankauszug prüfen (PDF)** kann ein Judith-Inhaber einen Volksbank- oder Raiffeisen-Textauszug lokal auswerten. Im Upload-Archiv gibt es bei passenden bestehenden Originalen **Nur Bankvorschau**. PDFs werden nicht erneut gespeichert. Die Auswertung zeigt alle Seiten, Ein- und Ausgänge pro Monat und den Saldenabgleich. Import, Rechnungsausgleich und Liquiditätsvorschau bleiben getrennte Schritte.

- Gelesen werden ausschließlich bekannte Judith-Konten anhand des Konto-Headers, nicht aufgrund des Dateinamens oder eines Empfänger-IBANs. Friedrich bleibt unverändert.
- Raika: Anfangs- und Endsaldo müssen mit den Buchungen übereinstimmen. Volksbank: aufeinanderfolgende Tagessalden werden geprüft; der Auszug enthält keinen Anfangssaldo für den ersten ausgewiesenen Tag. Bei unlesbaren Seiten oder Saldenabweichungen erscheint keine erfolgreiche Vorschau.
- Die Vorschau schreibt keine Finanzdaten und verändert die bestehende Weitergabe von Kundenzahlungen an Judith AI nicht. Die Live-Schreibfunktion für die ganze Finanzzentrale benötigt eine gesondert getestete Sichtbarkeitssperre für nicht verifizierte Rechnungszahlungen.
- Prüfungen: ausdrückliche Betriebs- und Rollenprüfung, 15 Seiten inklusive Jahreswechsel, Soll/Haben, falsches Konto, fehlende Seiten, nicht stimmiger Saldo. Keine echten Kontoauszüge oder Buchungsdetails in GitHub/CI.
