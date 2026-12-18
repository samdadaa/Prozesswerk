# Prozesswerk – Anweisungen für Coding Agents

## Auftrag
Baue eine wiederverwendbare, interaktive Workflow-Visualisierung für Business Central.
Arbeite ticketbasiert gemäß TODO.md. Die Agentenzuweisung ist verbindlich, bis der Benutzer sie ändert.

## Vorgehen
- Claude implementiert zuerst Struktur, Datenverträge, Build-System und Host-Schnittstellen. Keine visuelle Ausgestaltung oder finalen Prozessillustrationen vor der GPT-Phase.
- GPT übernimmt UX/UI, Workflow-Inhalte, Diagramme, Animationen und deren interaktive Umsetzung auf der vorhandenen Grundlage.
- Arbeite inkrementell; aktualisiere Ticketstatus, Architekturentscheidungen und Übergabe. Keine unnötigen Refactorings oder parallelen Implementierungen.
- Falls eine Schnittstelle geändert werden muss, dokumentiere Änderung und Migrationsbedarf.

## Technische Regeln
- Ein gemeinsamer Web-Kern; keine drei UI-Codebasen.
- Host-spezifische Funktionen nur in Adaptern bzw. Deployment-Konfiguration.
- Prozessdaten sind JSON, validiert und unabhängig von Darstellung und Host.
- TypeScript mit strict mode; keine fest eingebauten Geheimnisse, keine notwendigen Online-Dienste, keine CDN-Abhängigkeiten.
- Relative Asset- und Routingpfade; keine Abhängigkeit vom Root einer Domain.
- BC-Visualisierung ist read-only; keine produktiven BC-Daten erforderlich.
- Keine exakte Kopie einer existierenden proprietären Oberfläche. Fluent-inspiriert, mit eigenständiger visueller Identität.
- Accessibility, Tastaturbedienung, reduzierte Bewegung, responsive Darstellung und sichere Einbettung beachten.
- Keine zusätzliche Abhängigkeit ohne konkreten Nutzen.
- Keine externen Deployments, Git-Pushes, Releases oder BC-Publikationen ohne Freigabe.

## Quality Gates
Jedes Ticket: Anforderungen umsetzen, relevante Tests ausführen, Ergebnis dokumentieren und erst dann abhaken. Fehlende echte BC-Umgebung offen aufführen, nicht als bestandenen Integrationstest deklarieren.

## Übergaben
docs/HANDOFF.md aktuell halten: bearbeitete Tickets, geänderte Dateien, Datenverträge, Start-/Build-Befehle, Testergebnisse, offene Punkte und nächste Schritte.
