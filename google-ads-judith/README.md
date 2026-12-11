# Google Ads für Judith und die Torten (nur Berichte)
 
Direkter Weg ohne Windsor. Nur angemeldete Eigentümer des bestehenden GastroPilot-Betriebs Judith sind zugelassen. Ausschließlich Google Ads API v26, ein fester, konfigurierter Kundenaccount und die Berichte Kampagnen und Suchbegriffe (7, 28 oder 90 abgeschlossene Kalendertage in Wien). Keine Writes, Anzeigen, Budgets, Abrechnung oder Google-Sitzungsdaten im Browser. Keine Daten werden dauerhaft als Berichte gespeichert. Die Verbindung ist von Search Console und dem Unternehmensprofil getrennt.
 
Vor dem Rollout:
1. Google Ads API im genehmigten Cloud-Projekt aktivieren und Explorer-Zugriff für die Produktionskonten sicherstellen (kein Entwicklertoken nötig). Eine getrennte OAuth-Webanwendung mit Ads-Scope `https://www.googleapis.com/auth/adwords` und Callback `https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-google-ads` verwenden. Der breite Ads-Scope ist von Google vorgegeben; die App stellt ausschließlich Read-Abfragen bereit. Wenn möglich, Google-Ads-Nutzerrolle „Nur Lesezugriff“ verwenden.
2. Ausschließlich in Supabase Edge Secrets setzen: `JUDITH_ADS_CLIENT_ID`, `JUDITH_ADS_CLIENT_SECRET`, `JUDITH_ADS_CUSTOMER_ID` (10 Ziffern ohne Bindestrich). Keine Werte in den Browser, ins Repository oder den Chat kopieren.
3. Migration einzeln anwenden und geschützte Zugriffsrechte bestätigen. Die Edge Function nutzt für den OAuth-Callback `verify_jwt=false`; alle UI-Aufrufe erfordern eine vom Auth-Dienst validierte Sitzung und Judith-Inhaberrolle. Upload für Edge: `judith-google-ads/index.ts`, `judith-google-ads/core.mjs`, `_shared/google-ads-report.mjs`; Einstieg `judith-google-ads/index.ts`.
4. Als Inhaber in https://markusruess.github.io/gastropilot-app/google-ads-judith/ verbinden. Erst wenn die Zielprüfung beim echten Werbekonto durchläuft, wird das erneuerbare Google-Token verschlüsselt gespeichert und an Inhaber und konfiguriertes Konto gebunden. Vergleiche einen Bericht mit der Ads-Oberfläche. Windsor nicht allein aufgrund synthetischer Tests trennen.
 
Lokal: `node --test scripts/test-google-ads-report.mjs scripts/test-judith-google-ads-oauth.mjs`.
