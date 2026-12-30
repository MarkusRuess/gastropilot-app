# Das Friedrich Meta-Verbindung

Nur für die Inhaber des Betriebs Das Friedrich. Geprüfte Ziele: Facebook-Seite Das Friedrich (`112662720577861`) und Instagram `@_dasfriedrich` (`17841443026940619`). Kein Beitrag, keine Story, keine Hintergrundaufgabe. Alte PRs #271/#273 sind keine produktiv aktive Verbindung.

## Geschützte Einrichtung

1. Dedizierte private Migration testen, dann anwenden. Edge-Funktion `friedrich-meta` ohne Gateway-JWT-Prüfung installieren, da Meta den GET-Callback ohne Pilot-Sitzung aufruft. Die Funktion selbst prüft Pilot-Nutzer und Betriebsinhaber bei jedem POST; der GET nimmt nur einen einmaligen, serverseitig gespeicherten Zustand an.
2. In Meta die genaue Callback-URL `https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/friedrich-meta` eintragen. Einen dedizierten Config-ID für die Kombination dieser beiden Assets prüfen. Die getrennten alten Config-IDs aus #271 nicht als Paar-Konfiguration übernehmen.
3. Nur im Supabase-Projektgeheimnisspeicher `FRIEDRICH_DIRECT_META_APP_SECRET`, `FRIEDRICH_DIRECT_META_TOKEN_KEY` (eindeutig, 32 zufällige Bytes als unpadded base64url), `FRIEDRICH_DIRECT_META_CONFIG_ID` und `FRIEDRICH_DIRECT_META_GRAPH_VERSION` setzen. Keine anderen Token übernehmen oder Secrets in Git/Chat eintragen.
4. Als Friedrich-Inhaber die getrennte Seite `/gastropilot-app/meta-friedrich/` öffnen, nur die zwei aufgelisteten Konten autorisieren und anschließend „Verbindung testen“. Setup unterscheidet lokal gespeichert und frisch bei Meta verifiziert. Wiederholen, wenn Meta den Zugang ablaufen lässt. Keine automatische Veröffentlichung aktivieren.

Lokaler Test: `node --test tests/friedrich-meta-status.test.mjs` (Node 24). Der Test nutzt ausschließlich synthetische Antworten.

## Reel-Datei

`reel.html` zeigt dieselbe ausgewählte MP4/MOV-Datei lokal. Die Vorschau überprüft grob Container, Maße und Länge, aber weder Codec/Bildrate noch die Konto- oder Veröffentlichungsrechte. Kein OAuth-Token, Upload noch HTTP-Aufruf zum Video.

- [Facebook Reels Publishing (Meta)](https://www.postman.com/meta/facebook/documentation/r56bjfd/facebook-api): nach Konto-/Task-Prüfung Start auf der festen Seite, Upload an den von Meta zurückgegebenen und streng geprüften `rupload.facebook.com`-Pfad, Status prüfen; ein bestätigter Finish mit `DRAFT` ist **kein** veröffentlichter Reel. `PUBLISHED` erst bei einer ausdrücklich genehmigten späteren Produktion. Kein automatischer Retry bei unklarem Resultat.
- [Instagram Reels Publishing with Facebook Login (Meta)](https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api?entity=request-23987686-44282184-4e45-416a-97df-37f581b8679b): Meta muss das Video von einer für Meta abrufbaren URL laden können. Ein lokaler Dateiname oder Browser-`blob:`-Link reicht nicht. Ein privates, begrenzt gültiges und für Meta ohne Cookies aufrufbares Staging wäre getrennt zu prüfen. Container-Status `FINISHED` bedeutet nur, dass die Datei verarbeitet wurde; erst ein ausdrücklich genehmigter `media_publish` veröffentlicht. Keine solche Aktion in dieser Vorschau.

## Geschützter direkter Reel-Ablauf

- Privater Transfer und Statusprüfung sind für Friedrich-Inhaber standardmäßig freigeschaltet (`FRIEDRICH_DIRECT_META_REELS_MODE=stage`); `FRIEDRICH_DIRECT_META_REELS_MODE=off` sperrt beides. Zusätzlich ist erst mit explizitem `FRIEDRICH_REEL_PUBLISH_ENABLED=true` öffentliches Veröffentlichen überhaupt verfügbar. Ohne gesetzte zweite Variable sind Veröffentlichen-API und Knopf gesperrt. Kein Hintergrundlauf.
- Datei max. 32 MiB. Metas Browser-freier Binärtransfer für beide Kanäle nutzt nur die dokumentierten `rupload.facebook.com`-Pfade. Kein öffentlicher Speicher, keine Kopie in Supabase Storage, keine Veröffentlichung bei privatem Upload. Der Facebook-Upload vor `finish` ist **kein** Entwurf im Meta Business Suite Planer. Bei Instagram gibt es noch keinen Beitrag im Profil. Für die spätere Veröffentlichung prüft Pilot den jeweiligen Containerstatus erneut.
- Vor externen Schreibschritten muss der Inhaber angemeldet sein; Pilot verifiziert die gespeicherte Verbindung, übergibt immer nur das feste Friedrich-Ziel und beansprucht den Vorgang atomar. Gleiches Ziel + exakt gleiche Videodatei wird dauerhaft nicht doppelt gestartet. Umgeschnittene oder neu exportierte Dateien sind nicht identisch. Bei unklarem Ergebnis wird nicht automatisch wiederholt; den Meta Planer prüfen.
- Nach Freigabe und vom Anbieter akzeptiertem Auftrag zeigt Pilot „übermittelt“, nicht „live“. Erst Statusabfrage und erkannter Permalink bestätigen Veröffentlichung. Keine geplante Ausführung.
- [Aktuelle Meta-Anleitung Instagram: Resumable Upload](https://developers.facebook.com/documentation/instagram-platform/content-publishing#resumable-upload-session) ersetzt den hier zuvor beschriebenen öffentlichen Video-URL-Weg für diesen direkten Binärtransfer.

Privater Upload: Die Service-Diagnose speichert nur feste Prüfpunkte, zulässige numerische HTTP-/Meta-Codes und privat die bestätigte Sitzungs-ID für die einzelne Datei. Keine Meldungstexte, Zugangsdaten oder Upload-URLs. Alte oder unklare Vorgänge werden nicht wiederholt; gezielt neue harmlose Tests verwenden.


## Verbindung und Ablaufdatum (30.12.2026)

Beim Öffnen der vorhandenen Inhabermaske wird eine echte, ausschließlich lesende Graph-Prüfung gestartet. Der gespeicherte Zugang allein oder ein Rückleitungsparameter in der URL zählen nicht als Verifikation. Meta liefert für den überprüften Zugriff zwei Zeitpunkte: Tokenablauf und Ablauf des Datenzugangs. Pilot zeigt den frühesten von Meta bestätigten Zeitpunkt und warnt ab 14 Tagen. Ein Nullwert ist kein Versprechen eines dauerhaft gültigen Zugangs. Ablauf, Widerruf, falsche Konten, fehlende Rechte und vorübergehende Netzwerk-/Anbieterfehler bleiben getrennt. Es werden nur die festen Seiten-/Instagram-IDs und der erwartete Instagram-Name geprüft, keine anderen verwalteten Firmenkonten aufgelistet. Kein automatisch erzwungener Login oder Schreibaufruf. [Meta Token-Debugging](https://developers.facebook.com/docs/graph-api/reference/debug_token/) beschreibt, dass Zutrittsdaten auch vor dem erwarteten Ablauf ungültig werden können.

Die verschlüsselte Speicherung mit Owner- und Markenbindung bleibt unverändert. Kein neuer Token, keine neue Freigabe und keine Veröffentlichung durch diese Änderung. Ein frischer Graph-Nachweis benötigt entweder die vorhandene Pilot-Inhaber-Sitzung oder einen gesondert abgesicherten, zuvor getesteten internen Lesepfad. Ist der Inhaber abgemeldet, bleibt der Zugriff ausdrücklich **nicht bestätigt**. Falsche Zuordnung oder ein abgelaufener Zugang sperren die vorhandenen Schreiboperationen weiterhin.
