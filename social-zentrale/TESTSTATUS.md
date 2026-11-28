# Verifizierter Teststatus – 28.11.2026
- RSS-Parser: 4 Node-Unit-Tests bestanden (Fixtures für Feed-Inhalte, Hosts und Medienfilter).
- GitHub Actions Social-Zentrale Run #56: erfolgreich; der Lauf bezieht sich auf Commit 81fcbb1. Neuere Feed-Änderungen wurden dort nicht durch diesen Lauf geprüft.
- Supabase Edge Function social-zentrale: ACTIVE, Version 2, bereitgestellt mit Gateway-JWT-Prüfung aus; Scheduler-Route verlangt stattdessen das geschützte Vault-Secret. Normale Nutzeraktionen prüfen weiterhin Supabase-Benutzer-Token und Betriebsmitgliedschaft.
- Supabase Live-Probelauf: HTTP 200; beide Website-Quellen zuletzt ohne Fehler geprüft; 0 neue Entwürfe, weil kein neuer passender Feed-Eintrag vorlag.
- Feed-Duplikatschutz: eindeutiger Schlüssel pro Betrieb und Quell-URL; importierte Inhalte starten als Entwurf.
- Hostinger-Deploy im /social-Unterordner: erfolgreich. Browser-Liveprüfung bestätigt Anmeldeseite und Titel „GastroPilot Social“.
- Nicht durchgeführt: Anmeldung mit persönlichem Konto, iPhone-Installationsabnahme, echte OAuth-Providerfreigaben.
- Offen: Anbieter-APIs und Veröffentlichung, transaktionaler Doppelveröffentlichungsschutz, Analysen/Bewertungen. Der Import testet diese Bereiche nicht.
