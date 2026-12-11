# Friedrich: dauerhafter Meta-Zugang (nicht produktiv aktiviert)

Verbindet ausschließlich Facebook **Das Friedrich** und Instagram **@_dasfriedrich** mit dem Friedrich-Arbeitsbereich. Kein Zugriff auf Judith, Markus, Baden in Weiß, Werbung, Kommentare oder Nachrichten. Unterstützt Facebook-Text bzw. ein bestätigtes JPEG auf Facebook und Instagram; kein Video, Reel, Story, Karussell oder Collab in diesem Stand.

## In diesem Entwurf

- Marken- und plattformgebundene Meta-Anmeldung; Token wird nur serverseitig entschlüsselt.
- Nur freigegebene Beiträge und explizit gewählte Ziele. Ein auf einen zukünftigen Zeitpunkt terminierter Beitrag kann vorher vorgemerkt werden und wird serverseitig erst bei Fälligkeit zur Veröffentlichung angenommen.
- Der Datenbank-Claim greift je Beitrag und Kanal nur einmal. Nur eine Meta-Bestätigung mit gültiger Beitrags-ID ergibt „Veröffentlicht“. Bei einem Timeout oder unklarem Resultat Meta und den Verlauf prüfen; niemals denselben Zustellversuch automatisiert wiederholen. Auch ein stehen gebliebenes „in_progress“ ist vor jedem weiteren Versuch manuell abzugleichen.
- Der Rollen- und Plattformschalter steht standardmäßig auf **aus**. Weder Migration noch Bereitstellung startet eine Zeitautomatik.

## Aktivierung und Betrieb

1. Shared OAuth-Speicher aus `migrations/20261128_social_meta_oauth.sql` muss vorhanden sein; additive Friedrich-Migration `migrations/20261203162000_friedrich_meta_publish.sql` separat zuerst in einer Prüfung mit der echten Tabellenstruktur testen. Beide RPCs müssen nur für `service_role` ausführbar sein.
2. App-Secrets ausschließlich in den Supabase Edge Function Secrets hinterlegen: `FRIEDRICH_META_APP_SECRET`, `FRIEDRICH_META_TOKEN_KEY` (32 zufällige Bytes, Base64), `FRIEDRICH_META_INSTAGRAM_ID` (verifizierte Graph-ID von @_dasfriedrich). Keine Zugangsdaten in GitHub, Browser, URLs oder Chat ablegen. Keine bestehende Meta-Konfiguration anderer Betriebe ersetzen.
3. Frontend und Edge-Funktion gemeinsam mit ausgeschalteter Veröffentlichung bereitstellen. In Meta exakt `https://genussweltbaden.at/social/` als Rückweg registrieren. Echte Meta-Zustimmung je Plattform nur für das vorgesehene Konto und keine Wahl aller jetzigen und künftigen Konten. Lesend eindeutige IDs, Seiten-/Profiltyp, tatsächliche Berechtigungen (Facebook: `pages_manage_posts`, Instagram: `instagram_content_publish`) und Verfall/Widerruf bestätigen. Meta-App-Prüfung nur sofern erforderlich. 
4. Erst nach geprüften echten Rechten `FRIEDRICH_META_PUBLISH_ENABLED=true` und die bestätigten Plattformen im kommagetrennten Secret `FRIEDRICH_META_VERIFIED_PUBLISH_PLATFORMS` setzen. Kanal jeweils mit geprüfter Einwilligung erneut verbinden, damit sein Veröffentlichungsschalter explizit zugeordnet wird. Einen freigegebenen echten Beitrag getrennt je Plattform überprüfen; keinen Testbeitrag ungefragt öffentlich schalten.
5. Für automatische Zustellung einen eigenen mindestens 40 Zeichen langen zufälligen `FRIEDRICH_META_SCHEDULER_SECRET` (nicht den Feed-Schlüssel) einrichten. Ein geschützter bereits vorhandener Planer kann anschließend regelmäßig per POST die Edge-Funktion mit `{"action":"friedrich_dispatch_due"}` und Header `X-Friedrich-Publish-Secret` aufrufen. JWT-/Gateway-Zugang am bestehenden Edge-Endpunkt zusätzlich wie bisher beibehalten; Schlüssel nur zentral im Secret-Speicher, niemals im Cron-Text oder im Log. Der Aufruf verarbeitet höchstens drei fällige vorgemerkte Zustellungen. Keine laufende Instanz und kein Kosten-Upgrade sind hier eingerichtet.
6. Das Meta-Zugangsprofil verwendet 60 Tage. Vor unbeaufsichtigtem Betrieb Ablauf und sichere Neufreigabe vom Betreiber prüfen; keine unbefristete Freigabe versprechen. Bei Widerruf bzw. Wartung Schalter deaktivieren und vor neuem Lauf die alte Warteschlange prüfen.

Offizielle Provider-Pfade: [Facebook Page Feed](https://developers.facebook.com/docs/graph-api/reference/page/feed/), [Facebook Page Photos](https://developers.facebook.com/docs/graph-api/reference/page/photos/), [IG Media Publish](https://developers.facebook.com/docs/graph-api/reference/shadow-ig-user/media_publish/). Der Entwurf wurde ohne echte Kontodaten oder Veröffentlichung getestet.
