# Das Friedrich Meta-Verbindung

Nur für die Inhaber des Betriebs Das Friedrich. Geprüfte Ziele: Facebook-Seite Das Friedrich (`112662720577861`) und Instagram `@_dasfriedrich` (`17841443026940619`). Kein Beitrag, keine Story, keine Hintergrundaufgabe. Alte PRs #271/#273 sind keine produktiv aktive Verbindung.

## Geschützte Einrichtung

1. Dedizierte private Migration testen, dann anwenden. Edge-Funktion `friedrich-meta` ohne Gateway-JWT-Prüfung installieren, da Meta den GET-Callback ohne Pilot-Sitzung aufruft. Die Funktion selbst prüft Pilot-Nutzer und Betriebsinhaber bei jedem POST; der GET nimmt nur einen einmaligen, serverseitig gespeicherten Zustand an.
2. In Meta die genaue Callback-URL `https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/friedrich-meta` eintragen. Einen dedizierten Config-ID für die Kombination dieser beiden Assets prüfen. Die getrennten alten Config-IDs aus #271 nicht als Paar-Konfiguration übernehmen.
3. Nur im Supabase-Projektgeheimnisspeicher `FRIEDRICH_DIRECT_META_APP_SECRET`, `FRIEDRICH_DIRECT_META_TOKEN_KEY` (eindeutig, 32 zufällige Bytes als unpadded base64url), `FRIEDRICH_DIRECT_META_CONFIG_ID` und `FRIEDRICH_DIRECT_META_GRAPH_VERSION` setzen. Keine anderen Token übernehmen oder Secrets in Git/Chat eintragen.
4. Als Friedrich-Inhaber die getrennte Seite `/gastropilot-app/meta-friedrich/` öffnen, nur die zwei aufgelisteten Konten autorisieren und anschließend „Verbindung testen“. Setup unterscheidet lokal gespeichert und frisch bei Meta verifiziert. Wiederholen, wenn Meta den Zugang ablaufen lässt. Keine automatische Veröffentlichung aktivieren.

Lokaler Test: `node --test tests/friedrich-meta-status.test.mjs` (Node 24). Der Test nutzt ausschließlich synthetische Antworten.
