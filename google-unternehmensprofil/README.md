# Google-Beiträge direkt aus GastroPilot

Die vorhandene Friedrich-Verbindung bleibt unverändert. „Beiträge direkt prüfen“ fragt ausschließlich das verifizierte Profil des Friedrich über Google Business Profile v4 ab, nicht über Windsor. Der Gesundheitscheck des allgemeinen Profils bleibt getrennt.

Die Veröffentlichung ist ausschließlich im verifizierten bestehenden Friedrich-Produktionsprojekt aktiv. Sie kann mit `GBP_GOOGLE_POSTS_WRITE_ENABLED=false` ausgeschaltet werden. Vor einer Aktivierung in einem Ersatzprojekt:
1. Den v4-Lesezugriff im angemeldeten Friedrich-Pilot am echten Profil bestätigen. Wenn Google SERVICE_DISABLED anzeigt, die v4 Google My Business API im bestehenden genehmigten Projekt prüfen; **kein neues Projekt und keine neue Zustimmung, solange die bestehende gültig ist**.
2. Datenschutzhinweis und Anwendungsbeschreibung um organische Beiträge ergänzen. Die Mitgliedschaft als Inhaber bleibt Voraussetzung; auf diesem Weg gibt es keine Freigabe für Angestellte oder andere Betriebe.
3. Migration für die Sperre gegen doppelte Einreichungen einspielen, Berechtigungen prüfen, erst dann das neue Projekt in der serverseitigen Produktionsprüfung ausdrücklich freigeben.
4. Den nächsten ohnehin freigegebenen, echten Beitrag aus dem Entwurf einreichen und bei Google prüfen. Keinen öffentlichen Testbeitrag erstellen. Keine automatische Wiederholung bei Zeitüberschreitung.
5. Windsor erst abkoppeln, wenn seine übrigen genutzten Wege separat ersetzt und geprüft wurden. Das umfasst insbesondere Facebook-Seiten und professionelle Instagram-Konten über eigene Meta-Berechtigungen; persönliche Facebook-Profile haben keinen entsprechenden Pages-Endpunkt. Analytics, Search Console und Merchant Center sind separate Quellen.

Die Sperre speichert nur den Fingerabdruck des eingereichten Entwurfs, Inhaberbezug und den Einreichungsstatus, keinen Beitragstext oder Google-Token. Die bestehenden OAuth-Geheimnisse liegen unverändert nur in Supabase.

„Text bearbeiten“ erlaubt nur den Beitragstext sichtbarer Beiträge des einen bestätigten Friedrich-Standorts. Die Vorher/Nachher-Vorschau liest den Beitrag frisch. Änderungen an dieser Fassung vor Bestätigung werden erkannt; konkurrierende GastroPilot-Änderungen derselben Fassung teilen sich eine Einreichungssperre. Bestellbutton und Originalfoto bleiben durch die Feldmaske unverändert. Kein Löschen und kein Ändern von Profilangaben.

## Dauerhafte Verbindung und Status (30.12.2026)

Die bestehende OAuth2-Verbindung nutzt bereits `access_type=offline`, PKCE und
eine einmalige Zustandsprüfung. Der verschlüsselte Refresh-Token verbleibt
serverseitig; vor einer aktuellen Abfrage wird damit ein neues Access-Token
beim offiziellen Google-Endpunkt eingeholt. Die Browser-Anmeldung bei Google
ist dafür nicht nötig. Eine widerrufene oder von Google abgelaufene
Autorisierung kann kein Programm ohne erneute Zustimmung ersetzen.

- Beim Öffnen der Friedrich-Verbindungsseite prüft die Oberfläche zunächst
  den gespeicherten Zugriff und danach automatisch den Live-Status;
  ein URL-Parameter oder ein gespeicherter Token allein macht nichts grün.
- Der serverseitige Gesundheitscheck `action:check` verwendet ausschließlich
  `locations/17368256798566606201` per offiziellem `locations.get` und dem
  minimalen Feldfilter `name,title`. Keine fremden Standortlisten,
  keine Übermittlung von Rohantworten oder Zugangsdaten und kein Schreibzugriff.
- Nur eine gültige Live-Bestätigung schaltet die Friedrich-Beitragsoberfläche
  frei. Ein separates Park-Prüfergebnis muss weiterhin separat über den
  unveränderten, fest verdrahteten Park-Pfad erzielt werden.
- Ein vorübergehender Fehler oder Rate-Limit löst keine neue OAuth-Anmeldung
  aus; bei einem widerrufenen Grant ist die erneute Inhaber-Freigabe
  ausdrücklich nötig. Eine fehlende GastroPilot-Inhaber-Sitzung ist **kein**
  Nachweis eines erloschenen Google-Grants.
- Dieser Änderung werden weder Google-Profilrechte noch OAuth-Client-Scope
  hinzugefügt. Es wird nichts veröffentlicht; kein Testbeitrag, keine Kosten.

### Weitere Marken

Judith und Markus haben noch keine nachgewiesene separate
Google-Pilot-Autorisierung. Bisherige Referenz-IDs aus der Kontoprüfung:
Judith `locations/5567936124063388049`, Markus
`locations/419268382396318752`. Vor einer Aktivierung muss Google
die tatsächliche eigene Profilberechtigung und das Backend separat
bestätigen. Der bestehende Friedrich-/Park-Token und Park-Jobschlüssel
werden dafür nicht verwendet. Voraussetzung ist je Marke eine ausdrückliche
OAuth-Einwilligung eines berechtigten Inhabers, ein eigener,
serverseitig an Marke und Inhaber gebundener verschlüsselter Grant,
ein separat zugelassener Standort und ein geprüfter Callback.
Keine neue kostenpflichtige Anwendung oder API-Erweiterung anlegen.
Die bestehenden Konten bleiben unverändert.

### Nachweis / Freigabe

`node --test scripts/test-google-offline-health.mjs`: Offline-Testfälle
für korrekte und fremde Standort-IDs, Provider-Fehler, falsche positive
Rückmeldungen, Verbindungszustände und das tatsächliche Seitenmodul mit
synthetischem Inhaber/Google. Der geänderte Edge-Code muss zusätzlich
im bestehenden Projekt geprüft und kontrolliert veröffentlicht werden,
bevor behauptet wird, dass die Änderung produktiv läuft.
Der Laufzeitnachweis für Park am 30.12. war erfolgreich (read-only
`park_profile_ok`). Eine Prüfung der Produktivseite für Friedrich
war nur bis zur fehlenden GastroPilot-Inhaber-Sitzung möglich.

Offizielle Dokumentation:
- [Google OAuth 2.0 für Webserver und Offline-Zugriff](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Google Business Profile: locations.get](https://developers.google.com/my-business/reference/businessinformation/rest/v1/locations/get)
