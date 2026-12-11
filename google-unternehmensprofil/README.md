# Google-Beiträge direkt aus GastroPilot

Die vorhandene Friedrich-Verbindung bleibt unverändert. „Beiträge direkt prüfen“ fragt ausschließlich das verifizierte Profil des Friedrich über Google Business Profile v4 ab, nicht über Windsor. Der Gesundheitscheck des allgemeinen Profils bleibt getrennt.

Die Veröffentlichung ist ausschließlich im verifizierten bestehenden Friedrich-Produktionsprojekt aktiv. Sie kann mit `GBP_GOOGLE_POSTS_WRITE_ENABLED=false` ausgeschaltet werden. Vor einer Aktivierung in einem Ersatzprojekt:
1. Den v4-Lesezugriff im angemeldeten Friedrich-Pilot am echten Profil bestätigen. Wenn Google SERVICE_DISABLED anzeigt, die v4 Google My Business API im bestehenden genehmigten Projekt prüfen; **kein neues Projekt und keine neue Zustimmung, solange die bestehende gültig ist**.
2. Datenschutzhinweis und Anwendungsbeschreibung um organische Beiträge ergänzen. Die Mitgliedschaft als Inhaber bleibt Voraussetzung; auf diesem Weg gibt es keine Freigabe für Angestellte oder andere Betriebe.
3. Migration für die Sperre gegen doppelte Einreichungen einspielen, Berechtigungen prüfen, erst dann das neue Projekt in der serverseitigen Produktionsprüfung ausdrücklich freigeben.
4. Den nächsten ohnehin freigegebenen, echten Beitrag aus dem Entwurf einreichen und bei Google prüfen. Keinen öffentlichen Testbeitrag erstellen. Keine automatische Wiederholung bei Zeitüberschreitung.
5. Windsor erst abkoppeln, wenn seine übrigen genutzten Wege separat ersetzt und geprüft wurden. Das umfasst insbesondere Facebook-Seiten und professionelle Instagram-Konten über eigene Meta-Berechtigungen; persönliche Facebook-Profile haben keinen entsprechenden Pages-Endpunkt. Analytics, Search Console und Merchant Center sind separate Quellen.

Die Sperre speichert nur den Fingerabdruck des eingereichten Entwurfs, Inhaberbezug und den Einreichungsstatus, keinen Beitragstext oder Google-Token. Die bestehenden OAuth-Geheimnisse liegen unverändert nur in Supabase.

„Text bearbeiten“ erlaubt nur den Beitragstext sichtbarer Beiträge des einen bestätigten Friedrich-Standorts. Die Vorher/Nachher-Vorschau liest den Beitrag frisch. Änderungen an dieser Fassung vor Bestätigung werden erkannt; konkurrierende GastroPilot-Änderungen derselben Fassung teilen sich eine Einreichungssperre. Bestellbutton und Originalfoto bleiben durch die Feldmaske unverändert. Kein Löschen und kein Ändern von Profilangaben.
