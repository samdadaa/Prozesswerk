# Prozesswerk

Interaktive, animierte Prozesslandkarte für Microsoft Dynamics 365 Business Central.

Prozesswerk erklärt Geschäftsprozesse visuell: Nutzer wählen einen Prozess aus, verfolgen dessen Schritte, Entscheidungen und Datenflüsse und verstehen die Auswirkungen in Business Central.

## Ziele
- Eine gemeinsame Webanwendung für GitHub Pages, lokale Nutzung und Business Central (JavaScript Control Add-in).
- Moderne, minimalistische, Fluent-inspirierte Benutzeroberfläche mit hochwertigen, funktionalen Animationen.
- Prozesse als versionierte, austauschbare JSON-Daten statt hartcodierter UI.
- Nutzung ohne Backend, Anmeldung, externe APIs oder KI-Laufzeitkosten.
- Read-only-Lern- und Visualisierungsanwendung: keine Buchungen oder Änderungen in BC ausführen.

## Start
Dieses ZIP ist bewusst ein Startergerüst, noch keine ausführbare Anwendung.
1. ZIP entpacken und den Ordner in VS Code öffnen.
2. Claude: `AGENTS.md`, `TODO.md` und `docs/ARCHITECTURE.md` lesen und die Claude-Tickets der Phase 1 bearbeiten.
3. Nach erfolgreicher Übergabe GPT: die GPT-Tickets der Phase 2 bearbeiten.
4. Zum Schluss die Integration und Abnahme der Phase 3 durchführen.

## Ziel-Builds
| Ziel | Ergebnis |
| --- | --- |
| GitHub Pages | Statische Website mit relativen Assetpfaden |
| Lokal | Offline nutzbares Webpaket; möglichst eine eigenständige HTML-Datei |
| Business Central | Gebündelte lokale JS/CSS-Ressourcen plus AL Control Add-in |

Geplante Technologie: TypeScript, Vite, HTML, CSS, JSON und eine schlanke, austauschbare Render-/Animationsschicht. Die konkrete Bibliothekswahl erfolgt durch die implementierenden Agenten nach Bedarf.

## Dokumentation
- [Projektregeln](AGENTS.md)
- [Implementierungsplan](TODO.md)
- [Architektur](docs/ARCHITECTURE.md)
- [Prozessdaten-Konzept](docs/PROCESS-MODEL.md)
- [Gestaltungsauftrag](docs/UX-BRIEF.md)
- [Test- und Abnahmeplan](docs/QUALITY-GATES.md)
