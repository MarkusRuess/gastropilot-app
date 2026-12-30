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
Der Status wird automatisch beim Öffnen der gewählten Marke und alle 15 Minuten
bei sichtbarer Seite direkt beim Anbieter geprüft; zusätzlich manuell auf Knopfdruck.
Ohne bestehende Pilot-Inhabersitzung werden keine Anbieteraufrufe ausgelöst.
Bei Kontowechsel oder Abmeldung werden laufende Prüfungen abgebrochen und alte
Statusanzeigen verworfen. Ein gespeicherter Token allein und ein externer Link
sind keine bestätigte Verbindung. Der verbindliche Vorab-Check bleibt erforderlich;
ein positiver Gesundheitsstatus allein erlaubt keine Veröffentlichung.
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


## Verbindlicher Vorab-Check (29.12.2026)

Im bestehenden Social Studio öffnet der Abschnitt **Vor dem Posten · Qualitäts-Gate**
automatisch den aktuellen Prüfstatus bei jeder Eingabeänderung. Er gilt für alle
Marken und Plattformen und ist für die genaue Endfassung gedacht. Eingaben und Nachweise
werden beim Kontowechsel bzw. bei Entwurfsänderungen zurückgesetzt. Es wird nichts gesendet.

Wer einen genehmigten Beitrag veröffentlicht, muss zuerst die deterministische Prüfung ausführen:

- **BLOCKED**: Pflichtpunkt offen, keine Veröffentlichung. Fakten/Preis/Termin/Verfügbarkeit,
  konkretes Konto, Rechte, Kennzeichnung, Mobilansicht, CTA und konkrete Freigabe
  müssen mit tatsächlich erledigter Prüfung belegt sein. Ein veröffentlichter Link muss
  vorher im tatsächlichen Zielkontext geöffnet und bestätigt werden.
- **REVIEW**: nur redaktionelle/SEO-Hinweise. Verbessern oder bewusst mit dokumentierter
  Begründung bewerten. Der Bericht ist erst danach READY.
- **READY**: der dokumentierte Vorab-Check ist bestanden, keine Garantie auf Erfolg.
  Es gelten weiterhin Plattformregeln und bestehende Genehmigungen.

Das Gate nutzt vorhandene Hook-, Caption- und achtstufige Redaktionsprüfungen. Es
unterscheidet native Instagram-Trial-Reels (nur bei bestätigtem richtigen Konto und
tatsächlicher Funktion) von einem A/B-Plan mit einer Testvariable. Backlinks sind
separate echte SEO-Chancen, keine gekauften Links oder automatisches Anschreiben.
Messziel vor Veröffentlichung, nach 24 Stunden und sieben Tagen bestätigte Zahlen
im vorhandenen Bereich Wirkung & Ergebnisse erfassen. Unbekannte Werte bleiben
unbekannt, Aufrufe sind weder eindeutige Personen noch bestätigte Käufe.

**Agenten/Ablauf:** Keine neue Schnittstelle; vor jedem geplanten Posting die exakt
freigegebene Endfassung verwenden und node social-studio/preflight-runner.mjs
mit JSON auf stdin ausführen. Exit 0 = READY, 2 = BLOCKED, 3 = REVIEW, 1 =
ungültiges JSON. Die Prüfung selbst darf keine Bestätigung erfinden.

Beispiel mit fiktiven, bereits geprüften Angaben (keine Veröffentlichung):
~~~json
{"brand":"judith","platform":"Instagram","account":"@judithunddietorten","format":"reel","kind":"advertising","hook":"Baden: Glück kann man verschenken 🍀","caption":"Eigenwerbung | Glücksbringer in Baden entdecken.","cta":"Im Laden vorbeikommen","ctaType":"offline","goal":"Bestätigte Verkäufe","editorial":[true,true,true,true,true,true,true,true],"evidence":{"account":true,"facts":true,"rights":true,"disclosure":true,"visual":true,"cta":true,"approval":true},"testMode":"none","backlinkReview":"not-applicable"}
~~~
Wenn ein Link eingesetzt wird, sind url und evidence.link=true zusätzlich erforderlich.
Bei einem bekannten markenübergreifenden CTA-Link (z. B. Friedrich verweist auf Judith) zusätzlich evidence.partner=true nur für die tatsächlich freigegebene gemeinsame Kampagne. Ein erkanntes falsches Veröffentlichungs-Konto bleibt unabhängig davon gesperrt.
Bei Test-Modus native-trial bzw. ab-plan: testVariable, control, variant und
evidence.testComparable=true; native-trial zusätzlich evidence.trial=true.
Verbleibende Hinweise dürfen nur mit evidence.advisoriesReviewed=true und einer
nichtleeren advisoryNote als bewusst geprüft markiert werden.

Das Gate verifiziert nicht selbst den Inhalt externer Angebote, Rechte, Bildqualität
oder Kontoberechtigungen. Es verwendet dafür den tatsächlich erbrachten Nachweis
des Operators und automatisiert den Status. Native Meta/TikTok/Google/Buffer-UIs
werden dadurch nicht technisch abgefangen. Für diese muss die veröffentlichende
Automation den Runner vor dem Senden aufrufen. Kein neues Abo, keine Werbeausgaben,
kein neuer Token.

Tests: node --test social-studio/preflight.test.mjs. Browserprüfung auf dem
vorhandenen Social-Studio-Einstieg ist Teil der zentralen Playwright-Suite.


## Kampagnen-Links / UTM (29.12.2026)

Im bestehenden Social Studio befindet sich vor dem Qualitäts-Gate ein lokaler
UTM-Generator. Der Kanal ergibt das Medium: Facebook, Instagram, TikTok,
YouTube und X erhalten utm_medium=organic_social; Google-Unternehmensprofil
erhält utm_medium=organic_local. Der Generator erzeugt einen stabilen,
lesbaren utm_campaign-Slug und optional utm_content für genau die
benannte Motiv- bzw. Testvariante. Keine Personen-/Kundendaten eingeben.
Ein neuer Link wird nur erstellt, nicht gesendet, und bestehende veröffentlichte
Posts bleiben unverändert.

Zugelassen sind bekannte öffentliche HTTPS-Domains der bestehenden Marken
(judithwalli.at, dasfriedrich.at, markusruess.at, friedrichpark.at und
genussweltbaden.at). Andere bekannte Marken und die gemeinsame Genusswelt
erfordern die bestätigte Partnerkampagne. Fremde unbekannte Domains werden
nicht automatisch verändert. Konto-/Checkout-/Login- und URLs mit erkennbar
privaten, sensiblen oder signierten Parametern werden abgelehnt. Bestehende
gewöhnliche Query-Parameter und Anker bleiben erhalten. Kompatible vorhandene
UTM bleiben bestehen; widersprüchliche, doppelte oder ungewöhnliche
utm_-Parameter werden nicht überschrieben. Bei Konflikten den Original-Link
beibehalten und die Kampagnendaten klären, niemals blind Tracking dranhängen.

Nach Änderungen von URL, Quelle, Kampagne oder Variante muss eine Partnerbestätigung erneut gesetzt werden.
Die Übernahme aus dem KampagnenPilot und in den Vorab-Check ist jeweils
ein bewusster Klick. Die neue exakte URL muss geöffnet, mobil geprüft und in
der Vorab-Prüfung erneut bestätigt werden (auch die Partnerkampagne).
Kein Link wird nachträglich in bestehende Beiträge eingebaut.

Für den Agentenablauf exportiert social-studio/utm.mjs die pure Funktion
utmCampaignLink(input). Beispiel:

~~~json
{"brand":"judith","source":"instagram","url":"https://judithwalli.at/hochzeitstorten-planer/","campaign":"Hochzeitstorten Planer 2027","variant":"Hook A"}
~~~

Das Ergebnis enthält bei ok=true die link-Eigenschaft für die
konkrete unveröffentlichte Entwurfsfassung sowie den Messplan. Im
markenübergreifend freigegebenen Fall zusätzlich partnerApproved=true.
Bei Fehlern ist link=null; keine alternativen Domains erraten.

UTM ist eine Linkkennzeichnung, kein neues Analytics-Instrument, kein
Cookie-Banner und keine Datenerfassung durch dieses Werkzeug.
Nach 24 Stunden und sieben Tagen bestätigte Klicks, Sitzungen (nur bei
bestehender Analytics-Erfassung), Anfragen und Bestellungen getrennt prüfen;
Umsatz nur bei tatsächlich belegter Zuordnung ausweisen. Keine Reichweiten-
oder Umsatzgarantie. Kein neues Abo, keine Werbeausgaben.

Tests: node --test social-studio/utm.test.mjs. Zentrale Browserprüfung
für Generierung, Konfliktschutz, Markenwechsel und Übergabe an den Vorab-Check.
