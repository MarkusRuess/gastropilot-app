# Zentraler Softwareauftrag – 29.11.2026
Verbindliche Nutzervorgabe: bestehende Infrastruktur zuerst; keine Zusatzkosten, keine Kundendaten in Tests, keine Doppelentwicklung. Lizenz, Version, Abhängigkeiten, Sicherheitsprüfung, Testbeleg und Produktivstatus vor Freigabe dokumentieren. Unbekannte Angaben bleiben offen. Bestehende Tageskontrolle 08:00 übernimmt inkrementelle Bearbeitung.
| Programm | Zweck | Nachweisstand / nächster Prüfschritt |
|---|---|---|
| MCP | Schnittstellen | GitHub, Supabase, Hostinger und WordPress vorhanden; weitere nur bei konkretem Bedarf |
| Playwright | Browser-Tests | qa/playwright, PR 240, CI 46246571095; PR 241 und Live-Gate offen |
| MarkItDown | Dokumente | 0.1.9, lxml 6.1.3, PR 242, CI 46247780868; Python-Produktivhost offen |
| Firecrawl | Website-Analyse | AGPL-3.0; offizieller Self-host-Stack benötigt Docker Compose, Datenbanken, Queue und abgesicherten Host. Kein geeigneter Host nachgewiesen; Playwright bevorzugen. Nicht installiert. |
| Composio | Ergänzende Social-, Mail- und Kalender-Schnittstellen | [Issue #239](https://github.com/MarkusRuess/gastropilot-app/issues/239), [PR #243](https://github.com/MarkusRuess/gastropilot-app/pull/243) in `main` gemergt (4be175e0); MIT, SDK Node 22+/Python 3.11+; lokaler mandantengetrennter, kostenloser Policy-Adapter über bestehendes `uz-cli`, 7/7 synthetische Tests und bestehende CLI-/Zentrale-CI erfolgreich. Supabase-Knowledge synchronisiert. SDK, OAuth und echte Social-/E-Mail-/Kalender-Verbindung mangels API-Key, DPA-Nachweis, getrenntem OAuth und Kosten-/Tool-Sperre **blockiert**. Direkte MCP bevorzugen. |
| Hermes Agent | Automatisierung | Offizielles Projekt `NousResearch/hermes-agent`, MIT-Lizenz verifiziert (29.11.). Kein VPS im verbundenen Hostinger-Konto (Abfrage lieferte `[]`); Agent-Laufzeit und verlässliche kostenfreie Modellanbindung nicht nachgewiesen. Keine Installation oder produktive Agent-Ausführung; bestehende GitHub Actions/Automations weiter nutzen. |
| Remotion | Video | Upstream-Lizenz: kostenlose kommerzielle Nutzung für Einzelpersonen und Unternehmen bis 3 Mitarbeiter; keine gruppenweite kostenlose Berechtigung nachgewiesen. Nicht installiert. |
| Claude Code | Codeprüfung | Offizielles Repository anthropics/claude-code geprüft; kein autorisierter kostenloser Modellzugang nachgewiesen. Nicht installiert. |
| Obsidian | Wissen | Zurückgestellt wegen funktionaler Redundanz zu GitHub und geschütztem Supabase-Wissen; keine Installation. |
| Prompts.chat | Promptbibliothek | Upstream f/prompts.chat LICENSE geprüft: MIT für Code, CC0 für Prompt-Daten. Bestehende Wissensbibliothek bevorzugen; kein zusätzlicher Webdienst installiert. |
| Perplexity | Recherche | Bestehende Recherche bevorzugen; kein kostenfreier automatisierter API-Zugang nachgewiesen. Nicht installiert. |
| JARVIS OS | Systemintegration | Eindeutige Projektidentität fehlt; keine Installation. |
| Firecracker | Isolation | Apache-2.0; Linux/KVM oder geeignete Nitro-Umgebung erforderlich; kein autorisierter Host nachgewiesen. Nicht installiert. |
| CLI Anything | Programmausführung | Bestehendes unternehmenszentrale/cli-anything und CI wiederverwenden; produktive Ausführung separat nachweisen |
Details zu vorhandenen Komponenten: GEMEINSAMES_WISSEN.md. Dieses Register ist eine Arbeitsliste, kein Installationsnachweis. Keine vertraulichen Daten aufnehmen.
