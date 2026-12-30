# GastroPilot Social – App-Status
Stand: 28.11.2026 · PR #237 offen als Entwurf.

## Meta-Verbindung (Quellcode vorbereitet, nicht live bestätigt)
- OAuth über Facebook Login: einmalige, an angemeldeten Admin und Betrieb gebundene State-Prüfung; Meta-Seiten und verknüpfte Instagram-Geschäftskonten werden nach der Freigabe zur Auswahl angezeigt.
- Auswahl ordnet Konten ausdrücklich nur einem Betrieb zu. Token werden serverseitig mit AES-GCM verschlüsselt gespeichert; die Oberfläche erhält weder Token noch App-Secret. Veröffentlichung bleibt gesperrt (`publish_authorized=false`).
- Vor Aktivierung: Migration `20261128_social_meta_oauth.sql` anwenden; in einer eigenen Meta-Entwickler-App die OAuth-Redirect-URI `https://genussweltbaden.at/social/` hinterlegen und Berechtigungen `pages_show_list`, `pages_read_engagement`, `instagram_basic` einrichten. Supabase Edge-Function-Secrets `META_APP_ID`, `META_APP_SECRET`, `META_TOKEN_KEY` setzen. `META_TOKEN_KEY` ist ein sicher generierter 32-Byte-Schlüssel in Base64, nur serverseitig. Keine Secrets in Git oder im Chat speichern.
- Ohne diese Konfiguration antwortet der Server `meta_not_configured`. Live-OAuth, App-Review-Berechtigungen und ein produktiver Konto-Test sind noch offen. Bestehende Konten in Meta Business Suite allein autorisieren diese App nicht.

## Monetarisierung – Prüfung 28.11.2026
- Facebook-Organic und Instagram liefern Reichweitenwerte für Judith. Die verfügbare Verbindung bietet keine Monetarisierungs- oder Auszahlungsfelder; daraus lässt sich weder Berechtigung noch Erlösbetrag ableiten.
- Die bisherige Badge „Freigeschaltet“ war ohne Meta-Abnahme unbelegt und wurde im Quellcode in „Nicht verifiziert“ geändert. Kein Live-Deploy dieser Korrektur bestätigt.
- Für den echten Nachweis: Judith-Seite in Meta Business Suite → Monetarisierung → Status, Programme und Auszahlungen; Instagram im Professional Dashboard. Nur bestätigte Beträge mit Zeitraum und Quelle in die App übernehmen. Keine privaten Kontodaten in den gemeinsamen Wissensbereich übernehmen.

Die isolierte PWA ist unter https://genussweltbaden.at/social/ live. Der Hostinger-Deploy betrifft nur den Ordner /social; die WordPress-Hauptseite bleibt unangetastet. Live im Browser geprüft: GastroPilot-Social-Anmeldeseite wird geladen. Ein echter Login und die iPhone-Installation wurden in diesem Lauf nicht durchgeführt.

## Website-Feed-Automatik
- Zwei fest zugeordnete Quellen: judithwalli.at → J.W. GmbH; dasfriedrich.at → Brot & Wasser RA GmbH.
- Supabase-Funktion social-zentrale Version 2 ist aktiv. Ein geschützter Scheduler-Aufruf prüft die WordPress-Feeds alle sechs Stunden; Mitglieder können zusätzlich manuell prüfen.
- Feed-Beiträge werden idempotent und ausschließlich als Entwürfe für den jeweiligen Betrieb angelegt. Der Probelauf am 28.11.2026 meldete beide Feeds erfolgreich, ohne Fehler; keine neuen Einträge waren zu importieren.
- Zulässig sind nur gleichursprüngliche HTTPS-Seiten und Medien von der jeweiligen Website. Der Import verifiziert keine Bildrechte. Originalbild ist vor Freigabe manuell zu prüfen; Freigabe bleibt gesperrt, bis diese Prüfung erfolgt.
- RSS ist kein Veröffentlichungsdienst: kein Post geht automatisch an soziale Netzwerke. Keine Publer-/Make-Abhängigkeit oder zusätzliche Kosten.

## Noch offen
Echter Login/Mandantentest und iPhone-Abnahme; offizielle OAuth/Provider-Anbindungen und direkte Veröffentlichungen; Statistik- und Bewertungsanbindung; transaktionaler Veröffentlichungs-Doppelversuchsschutz. Diese Funktionen sind nicht durch den Feed-Import erledigt.


## Kennzahlen-Dashboard
- Ergänzt um einen datierten Ausgangsstand für Instagram Insights, GA4, Search Console, Google-Unternehmensprofil und Bewertungen.
- Auswertung für 29.10.–27.11.2026; Instagram-Followerstand und Google-Bewertungen beziehen sich auf den Abruf vom 28.11.2026.
- Kennzeichnet GA4-Käufe/Umsatz als Trackingwerte, nicht als Buchhaltung. Fehlende Meta-Auszahlungswerte erscheinen als nicht verfügbar, nicht als 0.
- Die App liest die pro Betrieb getrennten Kennzahl-Snapshots serverseitig; RLS und Membership-Prüfung bleiben aktiv. Automatische externe Synchronisierung ist noch nicht eingerichtet.


## Nachweis Wachstum & Ergebnisse · 28.11.2026
- Judith-Dashboard ist unter https://genussweltbaden.at/social/ um Instagram, GA4, Search Console, Google-Unternehmensprofil und Bewertungszahlen ergänzt.
- Historischer Ausgangsstand für 29.10.–27.11.2026 wurde aus den verfügbaren Windsor.ai-Lesedaten bezogen und nur unter der Betriebs-ID von Judith gespeichert. Quelle und Abrufzeit werden im Dashboard angezeigt.
- Live-Verifikation am Hostinger-Server: /social/index.html enthält den Abschnitt „Wachstum & Ergebnisse“; /social/app.js lädt analytics.mjs; Service Worker v6 enthält die Datei im isolierten App-Shell-Cache. WordPress-Stammverzeichnis nicht deployt.
- Supabase Migration social_metric_snapshots angewandt; Edge Function social-zentrale v3 ACTIVE. Dashboard-Query bleibt serverseitig auf die angemeldete Betriebsmitgliedschaft begrenzt.
- Vier Analytics-Unit-Tests lokal bestanden. Locale-Test-Fix committed. Kein Actions-Run für den neuesten Commit nachgewiesen.
- Grenzen: Snapshot aktualisiert sich noch nicht automatisch aus den Anbietern. Kein Meta-Auszahlungsbetrag verfügbar. Echtlogin/iPhone wurden nicht erneut abgenommen. Social-OAuth und automatische Veröffentlichungen bleiben offen.

- Nach Sicherheitskorrektur im Login-Formular: vollständige Social-Testgruppe lokal erneut ausgeführt, 33/33 bestanden (Login-Schutz, Mandantenwechsel, Dashboardmodell, Publishing-Gates, Feed-Import und Kennzahlenformatierung). Hostinger /social nach Deploy read-only kontrolliert.


## Login-Fehler behoben · 28.11.2026
- Der Button „Anmelden“ war `type=button`, obwohl die Authentifizierung am Submit-Handler des Formulars hängt. Klicks starteten dadurch keinen Supabase-Login. Button auf `type=submit` geändert.
- Regressionstest ergänzt: Login-Schaltfläche muss das Formular absenden. Login-Sicherheits-Testgruppe 4/4 bestanden.
- Live im isolierten /social-Deploy ausgerollt; Link-/Shell-Version auf v8 erhöht, damit alte Browser-Caches umgangen werden. Konto ist in Supabase bestätigt und hat beide Betriebsmitgliedschaften. Das Passwort wurde weder gelesen noch geändert.

- Dashboarddesign am 28.11.2026 verdichtet: kleinere Kennzahlenkarten, geringere Abstände, kompakte Wertezeilen; responsives 2-Spalten-Raster bleibt erhalten. Live-Hostinger-Datei geprüft; cache-busting auf v9. Keine Kennzahlen oder anderen App-Bereiche geändert.

- Folgeanpassung anhand des Live-Screenshots: Meta-Auszahlungsstatus läuft jetzt als kompakte volle Statuszeile, statt als einzelnes Panel mit freier Fläche. v10 live ausgerollt und Hostinger-Datei geprüft.


- Judith-Design: Betriebsauswahl setzt ausschließlich für Judith ein helles Rosé-Theme; die vier Hauptkennzahlen erhalten gut lesbares Gold mit dezentem Stern. Andere Betriebe setzen das Standarddesign. Umsetzung über body[data-business-theme], Daten-/Tenantlogik unverändert. Cache-Bust/Service-Worker v11.


- PC-Neuanmeldung nach Reload behoben: Auth-Sitzung (Access-/Refresh-Token, kein Passwort) wird ausschließlich in sessionStorage des aktuellen Tabs gespeichert. Reload stellt die Sitzung wieder her; Tab-Schließen löscht sie. Abmelden und fehlgeschlagene Token-Erneuerung entfernen den Eintrag. App-/SW-Version v12.
