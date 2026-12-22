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
