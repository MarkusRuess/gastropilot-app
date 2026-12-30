# Dauerhafte Video-Verbindungen: echte Freigabe statt Browser-Sitzung

Die vorhandene Seite [Social Studio](./index.html) ist die Zentrale. Dieser Ablauf trennt
**einmalige Freigabe**, **gespeicherten Zugang**, **frische Anbieterprüfung** und
**freigegebene Veröffentlichung**. Nicht aus einer offenen Studio-Seite schließen, dass
ein offizieller API-Zugang besteht; umgekehrt bedeutet ein abgemeldeter Studio-Browser
nicht zwingend, dass der Server-Refresh abgelaufen ist.

## YouTube (ohne zusätzliches Abo)

- Judith: der bestehende owner-geschützte Einstieg [Judith YouTube](../youtube-judith/)
  nutzt einen verschlüsselt gespeicherten Refresh-Token und prüft beim echten Anbieter
  die fest konfigurierte Kanal-ID. Er überprüft auf Seitenaufruf den aktuellen Zugang.
  Keine automatische Veröffentlichung.
- Friedrich: vorhandenen Kanal im YouTube Studio exakt bestätigen; eigener, isoliert
  freigegebener OAuth-Zugang erforderlich. Den Judith-Zugang niemals wiederverwenden.
- Markus, Dynastie und Mira: je tatsächlichem eigenem Kanal gleiche Vorgehensweise,
  keine Kanal-ID aus einem Anzeigenamen oder E-Mail-Konto erraten. Für nicht
  bestätigte Kanäle weder API- noch Upload-Bereitschaft ausweisen.

### Nächste technische Freigabe pro weiterem Kanal

1. Unveränderliche YouTube-Kanal-ID mit dem Kontoinhaber in Studio bestätigen.
   Keine neue Kontoanlage oder Umbuchung nur für die API.
2. Eigenen, überprüften Web-OAuth-Client und exakten serverseitigen Redirect für
   den konkreten Kanal konfigurieren. YouTube Data API v3 aktivieren; keine
   Verknüpfung zu Ads oder Unternehmensprofilen. Geheimnisse ausschließlich über
   sichere Server-Konfiguration, nie im Frontend, Chat oder Repository.
3. Über den berechtigten Pilot-Inhaber ausdrückliche Google-Einwilligung für den
   richtigen Kanal einholen. Die bestehenden Sicherheitsmechanismen
   (PKCE, einmaliger kurzlebiger Status, Inhaber-Rolle, exakter Kanalabgleich,
   verschlüsselter Refresh-Token) je Konto getrennt umsetzen.
4. Zugriff nur dann als technisch bestätigt melden, wenn tatsächlicher Refresh
   und `channels.list(mine=true)` mit der erwarteten ID gelingen.

Google-Refresh-Tokens sind widerrufbar und können ablaufen. Bei einer externen
OAuth-App im Status „Testing“ läuft ein Refresh-Token für YouTube-Scopes in der
Regel nach sieben Tagen ab; für langlebigen Zugriff die OAuth-Produktions- und
gegebenenfalls Verifizierungsanforderungen prüfen. Öffentliche API-Uploads nur
bei nachgewiesener Plattformkonformität bzw. Auditstatus, eigener
Veröffentlichungsfreigabe und exaktem Kanal; die bestehende Judith-Schnittstelle
lädt nur privat hoch. Bis dahin öffentliche Posts über die zulässige native
Oberfläche oder einen nachweislich zugelassenen Partner.

[Google OAuth-Server-Dokumentation](https://developers.google.com/identity/protocols/oauth2/web-server)
· [Token-Gültigkeit](https://developers.google.com/identity/protocols/oauth2#expiration)
· [YouTube OAuth](https://developers.google.com/youtube/data/guides/authentication)
· [YouTube API-Audit](https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits).

## TikTok: bestehende Kanäle unverändert lassen

Judith (@judithunddietorten) und Das Friedrich (@dasfriedrich) sind getrennte
Konten; für Markus und Dynastie erst die tatsächlich vorgesehenen Konten
bestätigen. Für diesen internen Upload-Anwendungsfall nicht vorgeben, eine
eigene TikTok Direct-Post-API sei zugelassen: TikToks
[Content Sharing Guidelines](https://developers.tiktok.com/docs/en/content-sharing-guidelines)
schließen ausdrücklich Tools aus, die lediglich die vom eigenen Team
verwalteten Konten bespielen. Ein Login-Kit-Zugang allein erlaubt keinen Post.
Daher [TikTok Studio](https://www.tiktok.com/tiktokstudio) bzw. einen tatsächlich
zugelassenen Publishing-Partner je ausdrücklich autorisiertem Kanal nutzen.
Vor automatisiertem Partner-Posting den korrekten Kanal, aktuelle Berechtigung,
Plattformkonformität und Kostenlimit verifizieren; keine neuen bezahlten
Dienste oder Konten ohne gesonderte Zustimmung.

## Prüfgrenze

Ein gesicherter Token ist keine Erfolgsgarantie. Die jeweilige Plattform kann
erneute Autorisierung verlangen, die Berechtigung widerrufen oder Konten
einschränken. Automatisches serverseitiges Erneuern eines freigegebenen
Zugangs reduziert Browser-Anmeldungen; Sicherheitsprüfungen, erneute Freigaben
und vorgeschriebene Audits lassen sich nicht programmatisch umgehen.
Keine Freigabe über Konto-Simulation, keine verdeckte Veröffentlichung, keine
zusätzlichen Kosten.
