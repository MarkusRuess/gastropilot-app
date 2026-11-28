# GastroPilot Social – App-Status
Stand: 28.11.2026 · PR #237 offen als Entwurf.

Die isolierte PWA ist unter https://genussweltbaden.at/social/ live. Der Hostinger-Deploy betrifft nur den Ordner /social; die WordPress-Hauptseite bleibt unangetastet. Live im Browser geprüft: GastroPilot-Social-Anmeldeseite wird geladen. Ein echter Login und die iPhone-Installation wurden in diesem Lauf nicht durchgeführt.

## Website-Feed-Automatik
- Zwei fest zugeordnete Quellen: judithwalli.at → J.W. GmbH; dasfriedrich.at → Brot & Wasser RA GmbH.
- Supabase-Funktion social-zentrale Version 2 ist aktiv. Ein geschützter Scheduler-Aufruf prüft die WordPress-Feeds alle sechs Stunden; Mitglieder können zusätzlich manuell prüfen.
- Feed-Beiträge werden idempotent und ausschließlich als Entwürfe für den jeweiligen Betrieb angelegt. Der Probelauf am 28.11.2026 meldete beide Feeds erfolgreich, ohne Fehler; keine neuen Einträge waren zu importieren.
- Zulässig sind nur gleichursprüngliche HTTPS-Seiten und Medien von der jeweiligen Website. Der Import verifiziert keine Bildrechte. Originalbild ist vor Freigabe manuell zu prüfen; Freigabe bleibt gesperrt, bis diese Prüfung erfolgt.
- RSS ist kein Veröffentlichungsdienst: kein Post geht automatisch an soziale Netzwerke. Keine Publer-/Make-Abhängigkeit oder zusätzliche Kosten.

## Noch offen
Echter Login/Mandantentest und iPhone-Abnahme; offizielle OAuth/Provider-Anbindungen und direkte Veröffentlichungen; Statistik- und Bewertungsanbindung; transaktionaler Veröffentlichungs-Doppelversuchsschutz. Diese Funktionen sind nicht durch den Feed-Import erledigt.
