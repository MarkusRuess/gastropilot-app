# KundenPilot · WhatsApp für Judith (Pilot)
Stand: 29.12.2026

## Phase 1 (in dieser Änderung)
- Bestehender geschützter Judith-AI-Einstieg, „Auftrag erfassen“: kopierte einzelne WhatsApp-Anfrage als Entwurf prüfen, fehlende Angaben ergänzen, bei Bedarf den bestehenden Preisberater manuell starten, als offene Anfrage speichern.
- Der Text wird lokal geparst, nicht automatisch an eine KI oder an Meta übergeben. Keine automatische Preiszusage, keine WhatsApp-Nachricht.
- Das bestehende Judith-Backend und seine Autorisierung bleiben unverändert. Kein Vermischen mit Markus-Firmenkunden oder Friedrich. Kein neuer Anbieter und keine Testbestellung in Produktion.
- Die Antwortvorlage ist unverbindlich und wird weder versendet noch als gesendet dargestellt.

## Phase 2 · echte offizielle API-Anbindung (noch nicht aktiv)
Meta bietet Cloud API und die Nutzung derselben Geschäftsnummer in der Business App und API, sofern das konkrete Konto für diese Koexistenz geeignet ist. Vor Registrierung bestehende Nummer und Eigentümer prüfen. Kein Nummernumzug oder Entfernen einer vorhandenen Verbindung ohne Freigabe. Für die spätere Anbindung ausschließlich eine offizielle Meta-App, serverseitig geheime Token, HMAC-Signaturprüfung über die unveränderten Webhook-Rohdaten, feste Zuordnung der phone_number_id zu genau einer Firma und eindeutige provider message IDs zur Deduplikation verwenden. Rollen und Aufbewahrung/Datenschutz gemäß der bestehenden Judith-AI-Infrastruktur prüfen. Eingehende Daten als offene Anfragen, nie als bestätigte Bestellungen; Bilder separat und privat. Bevor irgendein Versand freigegeben wird, muss der Testmodus mit synthetischen Webhooks, abgelaufenen 24-Stunden-Fenstern, Doppelzustellungen, unberechtigter Nummer und Monatslimit bestehen.
 
## Kosten
Meta Developer Pricing (Stand 29.12.2026): Seit 1.10.2026 monatlich 1.000 kostenlose zugestellte Service-Nachrichten pro Geschäftsnummer, danach reguläre Gebühren. Eingehende Nachrichten sind kostenfrei. Antworten ohne Vorlage nur im 24-Stunden-Fenster. Kostenpflichtige Vorlagen, Werbung und Meta Business Agent bleiben deaktiviert; keine Zahlungsmethode hinzufügen. AI-Verarbeitungskosten sind separat. Bis zur autorisierten Anbindung bleibt der Pilot auf manuelles Kopieren beschränkt.
https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/
https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/

## Prüfung
Lokale Unit-Tests: `node --test judith-ai/whatsapp-inquiry.test.mjs`; vollständige Browserprüfung mit Mock-Backend in CI. Keine reale Kundennachricht.
