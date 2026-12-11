# Search Console direkt · Judith und die Torten

Diese Seite liest **nur** die bestätigte URL-Präfix-Property `https://judithwalli.at/` und nur für angemeldete GastroPilot-Inhaber des Betriebs Judith. Google-Business-Profil, Das Friedrich, WordPress, Werbekonten und Windsor werden nicht geändert. Die Erweiterung benötigt eine separate Google-Zugriffsfreigabe. Reportdaten werden nicht am Server gespeichert; nur das verschlüsselte Refresh-Token und technische Verbindungsdaten liegen in der eigenen privaten Datenbankstruktur.

## Funktionsumfang
- 7, 28 oder 90 Tage plus gleich lange Vorperiode. Abgefragt werden abgeschlossene Daten bis vor drei Pacific-Kalendertagen, wie von der API für Datumseingaben verlangt.
- Klicks, Einblendungen, Klickrate, durchschnittliche Position. Gesamtsummen und Aufschlüsselung sind getrennte Abfragen; keine falsche Addition von Detailzeilen und keine Erfindung fehlender Daten.
- Suchbegriff, Seite, Land, Gerät, Datum und Darstellung in der Suche. Google liefert bei vielen Dimensionen nur die wichtigsten Zeilen (hier max. 25, bei Datum max. 90).
- Kein Anlegen, keine Indexierungsanforderung, keine Änderungen an Sitemaps oder Properties.
- Direkte offizielle Endpunkte [Property-Zugriff](https://developers.google.com/webmaster-tools/v1/sites/list) und [Suchanalyse](https://developers.google.com/webmaster-tools/v1/searchanalytics/query).

## Aktivierung (noch nicht ausgeführt)
1. Im gewählten Google-Cloud-Projekt die **Google Search Console API** (`searchconsole.googleapis.com`) aktivieren. Wenn Google eine kostenpflichtige Option anbietet, nicht buchen. Den bestehenden Friedrich-Client und dessen Einstellungen nicht verändern.
2. Google-OAuth-Webclient für diese Judith-Anbindung bei Bedarf als zweiten separaten Client in **My First Project** anlegen und für den Scope `https://www.googleapis.com/auth/webmasters.readonly` freigeben. Google-Consent-Konfiguration und Überprüfung sind projektbezogen; bestehende Friedrich-Scopes nicht entfernen und den zusätzlichen Zweck korrekt in der gemeinsamen Beschreibung und im Datenschutz ergänzen. Das ist keine neue Freigabe am Friedrich-Client: Die Judith-Anfrage enthält nur Search Console lesend, deaktiviert inkrementelles Zusammenführen und weist einen breiteren von Google gelieferten Scope zurück. Google-eigene Test- und Prüfhinweise beachten; kein Produktionsstatus behaupten, solange Google das nicht bestätigt. Weiterleitungs-URI: `https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-search-console`.
3. Client-ID und Secret nur im Supabase-Projekt als Edge-Secrets `JUDITH_GSC_CLIENT_ID` und `JUDITH_GSC_CLIENT_SECRET` hinterlegen, nie in Chat oder GitHub. Separaten DB-Entwurf `judith_gsc_readonly` mit normaler Migrationsprüfung anwenden. Edge-Funktion `judith-search-console` deployen; der Callback braucht `verify_jwt=false`, weil Google ihn ohne Supabase-Bearer aufruft. Die POST-Verwaltung validiert die Supabase-Anmeldung und die exakt zugeordnete Judith-Inhaberrolle serverseitig.
4. Als Inhaber im Judith-Pilot anmelden und `/search-console-judith/` öffnen. Bei Google das Konto verwenden, dem Zugriff auf exakt `https://judithwalli.at/` in der Search Console erteilt wurde. Kein neues Google-Passwort nötig. Anschließend Verbindung prüfen und einen 28-Tage-Bericht laden. Erst dann echte Zahlen als gemessen bezeichnen.
5. Abgelöste Windsor-Funktionen erst nach Funktionsprüfung und Migrationsfreigabe abschalten. Dieser Connector löst ausschließlich Search Console für Judith ab, nicht Google-Profil, Matomo/GA4, Merchant Center, Ads oder Meta. Um Berichte aus dem Dot-Chat zu bedienen, ist zusätzlich ein ausdrücklich autorisierter Chat-Zugang nötig.

Tests: `node --test scripts/test-judith-search-console.mjs` (Fixtures, keine Echtdaten).
