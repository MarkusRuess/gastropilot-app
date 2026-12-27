# GastroPilot Social Studio
Deutschsprachiges, lokal im Browser laufendes Werkzeug für drei Marken. Zugang über die vorhandenen Meta-/Facebook-Seiten oder `social-studio/?konto=markus|judith|friedrich`.

- Reel-Hooks: drei Vorlagen, geschätzte Sprechdauer und einfache Qualitätsheuristik.
- Beschriftung: Länge, Textanfang, Hashtags, Handlungsaufforderung und Warnzeichen.
- Mitbewerber: tatsächliche Aufrufe manuell eingeben und gegen den Median vergleichbarer Reels desselben Kontos auswerten. Kein Scraping und keine Prognose.
- Profil: manuelle Checkliste mit 100 Punkten für Vollständigkeit; kein Live-Kontozugriff.
- Wochenplan: vorgefertigte, editierbare Themen je Konto.
- Antworten: nur Entwürfe. Keine Bestätigung von Bestellungen oder Terminen.

Die Seite ist statisch und benötigt keine Anmeldung, keine Kundendaten, keine API, keine bezahlte KI und keinen Server. Eingaben bleiben im flüchtigen Browserzustand; es gibt keine Speicherung, keine automatische Veröffentlichung oder Kundenkommunikation. Der Score ist keine Wahrscheinlichkeit einer viralen Veröffentlichung.

Inspiriert von den dokumentierten Ideen des MIT-Projekts [Instagram Agent Skill](https://github.com/Jakeschincariol/instagram-agent-skill); eigenständig implementierte deutsche Regeln, keine Ausführung fremder Installationsskripte.

## Tests
`node --test tests/social-studio.test.mjs` im Root. Browser-Smoke-Test ist Teil der bestehenden zentralen Playwright-Tests für Desktop, mobiles Chromium und WebKit.

## Direkte Schnittstellen (27.12.2026)

Die Zentrale verwendet die bestehenden, serverseitig geschützten API-Funktionen
für Judith (Meta, YouTube), Friedrich (Meta, Google) und Friedrich Park (Google).
Der Status wird auf Knopfdruck direkt beim Anbieter geprüft; ein gespeicherter
Token allein und ein externer Link sind keine bestätigte Verbindung.
Keine Zugangsdaten werden im Frontend gespeichert, keine API-Fehlertexte
oder Tokens angezeigt, keine externen Schreiboperationen ausgelöst. Die
Edge-Funktionen prüfen den berechtigten Pilot-Inhaber und das konkrete Ziel.
Bestehende Upload-/Beitragsmasken bleiben erreichbar.

Markus, Friedrich, Dynastie und Mira benötigen jeweils eine ausdrücklich
autorisierte YouTube-Verbindung; der Judith-Token darf nicht verwendet werden.
Markus' persönliches Facebook-Profil wird nicht als Page behandelt. Die
Dynastie bekommt ihr eigenes Konto und keine Judith-/Markus-Messdaten.
TikToks [Content Sharing Guidelines](https://developers.tiktok.com/docs/en/content-sharing-guidelines)
schließen Direct Post für interne Upload-Tools zu eigenen Teamkonten aus.
Deshalb keine solche Schnittstelle vortäuschen: TikTok Studio bzw.
ein zugelassener Publishing-Partner nach gesonderter Kontofreigabe.
Kein X-Live-Test, kein Abo und keine Zusatzkosten ausgelöst.

Tests: `node --test social-studio/*.test.mjs tests/social-studio.test.mjs`.
