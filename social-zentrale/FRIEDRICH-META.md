# Friedrich: direkter Meta-Zugang (Entwurf)
Zwei getrennte Meta Business Login-Konfigurationen im selben bestehenden Portfolio: Friedrich Social (Facebook-Seitenstatistik und Beiträge) und Friedrich Instagram (Profil, Statistiken und Beiträge). Keine Werbekonten, Nachrichten oder Kommentarmoderation.
Die App-Verknüpfung und Einstellungen sind in Meta angelegt, aber **kein Live-Token wurde ausgegeben und kein API-Zugriff wurde bestätigt**. Dieser Entwurf aktiviert keine automatischen Posts.

Server-Variablen für einen abgesicherten Test: `FRIEDRICH_META_APP_SECRET`, `FRIEDRICH_META_TOKEN_KEY` (32 zufällige Bytes als Base64), `FRIEDRICH_META_INSTAGRAM_ID` (die verifizierte Graph-ID von @_dasfriedrich). Nicht in GitHub, im Browser, in URLs oder in ein Chatprotokoll schreiben. Bestehende META-Konfiguration anderer Betriebe nicht ersetzen.
In Meta nur den bestehenden Rückweg `https://genussweltbaden.at/social/` registrieren, nachdem die getestete Callback-Version dort bereitsteht. Je Plattform bei der Freigabe ausschließlich Das Friedrich bzw. @_dasfriedrich auswählen. Keine Auswahl aller aktuellen/zukünftigen Konten.

Vor Live-Freigabe:
1. Prüfen, ob die OAuth-Tabellen und State-RPC aus `20261128_social_meta_oauth.sql` bereits verfügbar sind. Gegebenenfalls separat und additiv aktivieren und RLS prüfen.
2. Rechte und Kontotypen im Meta-Dashboard verifizieren; zusätzliche Meta-App-Prüfung nur falls erforderlich. Produktivtest nur lesend: exakter Kontoname und Kontostatistik je Kanal, Ablauf und Widerruf prüfen.
3. Das UI darf bei erfolgreicher Verknüpfung zunächst nur Lesen ausweisen. Die Meta-Konfiguration allein ist keine Veröffentlichungsgenehmigung für die App.
4. Eine spätere Veröffentlichung braucht serverseitige, ausdrücklich freigegebene Aktionen, Idempotenz und Statusabgleich; nicht aus dem UI oder aus OAuth-Token-Ausgabe ableiten.
5. Metas Konfiguration ist auf 60 Tage ausgelegt. Erneuerung und Fehleranzeige müssen vor einem unbeaufsichtigten Betrieb separat verifiziert werden.
