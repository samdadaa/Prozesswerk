# Prozesswerk – TODO

Status: ☐ Offen · ◐ In Arbeit · ☑ Abgenommen

Reihenfolge: Claude (Phase 1) → GPT (Phase 2) → Integration und Abnahme (Phase 3). Die Agentenzuweisung steht an jeder Ticketüberschrift. Abhängige Folge-Tickets erst nach erfolgreicher Übergabe starten.

## Phase 1 – Fundament und Übergabe (Claude)

### ☑ PW-001 | Claude – Projektstruktur und Toolchain
- Verzeichnisstruktur überprüfen; Vite/TypeScript-Projekt, package.json, Lockfile, TypeScript strict, Lint und Test-Runner einrichten.
- Minimalen ausführbaren technischen Einstieg erstellen, ohne finales UI-Design.
- Abnahme: Install, Dev-Start, Typecheck, Tests und Produktionsbuild reproduzierbar.

### ☑ PW-002 | Claude – Datenmodell und JSON-Schema
- Datenvertrag aus docs/PROCESS-MODEL.md in TS-Typen und JSON Schema umsetzen; Katalog und Prozess-Repository.
- Eine minimale, klar als Test-Fixture gekennzeichnete Prozessdefinition mit Abzweigung erstellen.
- Abnahme: gültige Definition wird geladen, fehlerhafte IDs/Kanten/Startpunkte werden erkannt.

### ☑ PW-003 | Claude – Workflow-Kern und öffentliche Schnittstellen
- Zustandsmodell, aktuelle Schritte, Pfadverfolgung, Entscheidungen, Zurück/Nächster Schritt, Reset und deterministische Tests.
- Renderer- und Animationsschnittstelle definieren, keine finale Visualisierung.
- Abnahme: Workflow-Logik funktioniert unabhängig von DOM, Host und Animation.

### ☑ PW-004 | Claude – Host-Abstraktion
- Gemeinsamen App-Bootstrap, Standalone- und BC-Host-Verträge, Mock-Host, Theme-/Resize-/Initialisierungsereignisse.
- Abnahme: gleiche App-API lässt sich ohne echten BC-Zugriff testen.

### ☑ PW-005 | Claude – Build und plattformübergreifendes Packaging
- Static/GitHub-Pages, Offline-Lokal und BC-Ressourcenpaket vorbereiten. Relative Pfade, keine externen Runtime-Abhängigkeiten.
- GitHub-Actions-Workflow für CI/Build vorbereiten; kein Release ohne Freigabe.
- Abnahme: alle Web-Artefakttypen gebaut und überprüft; AL-spezifische Abnahme separat.

### ☑ PW-006 | Claude – BC AL-Integrationsgerüst
- Isoliertes AL-Projekt mit sinnvoller Struktur, Control-Add-in-Ressourcenvertrag, Page-Bootstrap und Build-Übergabe vorbereiten.
- Offene Zielversion, Publisher, IDs und erforderliche Symbole dokumentieren; keine produktiven IDs behaupten.
- Abnahme: nachvollziehbarer Integrationsweg, Mock-Test; echte Kompilierung falls Umgebung konfiguriert.
- **Abgenommen mit Vorbehalt:** Mock-Test grün; AL-Kompilierung/BC-Sandbox **offen** (kein AL-Compiler, keine Zielversion/Publisher/IDs bestätigt).

### ☑ PW-007 | Claude – Harness, Quality Gates und Übergabe an GPT
- Testbefehle und Build-Matrix dokumentieren, technische Tests ausführen, Architekturentscheidungen festhalten.
- docs/HANDOFF.md aktualisieren; GPT erhält Datenverträge, funktionsfähigen Bootstrap und klare Einstiegspunkte.
- Abnahme: Phase-1-Gates erfüllt; noch nicht prüfbare Host-Gates ausdrücklich markieren.
- Ergebnis: siehe docs/HANDOFF.md (Testergebnisse, offene Host-Gates).

## Phase 2 – Produkt, UI und Workflows (GPT)

[Prüfergebnisse, Quellen und Screenshots für PW-008 bis PW-016](docs/PHASE-2.md)

### ☑ PW-008 | GPT – UX-Konzept und Designsystem
- Eigenständige moderne Fluent-inspirierte Gestaltung gemäß UX-Brief entwickeln: Hierarchie, Typografie, Farben, Spacing, Light/Dark und responsive Regeln.
- Abnahme: sichtbarer, konsistenter erster Prototyp mit großzügigem Prozessbereich; keine Kachelwände.

### ☑ PW-009 | GPT – Prozessauswahl und Workspace
- Einstieg, Modul-/Prozessauswahl, Suche bzw. Filter, kompakte Navigation und dynamisches Laden.
- Abnahme: Prozess mit wenigen Interaktionen auswählen, wechseln und zurück zur Übersicht navigieren.

### ☑ PW-010 | GPT – Interaktiver Workflow-Renderer
- Knoten, gerichtete Kanten, Abzweigungen, aktiver Pfad, Status, Layout, Fit-to-view und erforderliche Zoom-/Pan-Bedienung implementieren.
- Abnahme: verschiedene Prozessdefinitionen ohne Anpassung des Renderers lesbar und navigierbar darstellen.

### ☑ PW-011 | GPT – Animationsengine und Playback
- Hochwertige funktionale Animationen von Schrittwechseln, Beleg-/Datenflüssen und Verzweigungen.
- Play/Pause, Vor/Zurück, Reset, Geschwindigkeit und Reduced Motion; Nutzeraktionen jederzeit responsiv.
- Abnahme: Darstellung und Workflow-Zustand bleiben synchron, auch bei schnellen Bedienfolgen.

### ☑ PW-012 | GPT – Schrittinformationen und Entscheidungserlebnis
- Kontext zu Rolle, Geschäftsvorfall, BC-Seite, Beleg, Buchung und Auswirkung direkt am aktiven Schritt integrieren.
- Entscheidungspfade interaktiv auswählbar; relevante alternative Abläufe sichtbar.
- Abnahme: fachliche Informationen wechseln korrekt mit Schritt und Pfad; keine redundante Textlast.

### ☑ PW-013 | GPT – Workflow Verkauf (Order-to-Cash)
- Fachlich geprüfte JSON-Definition: Angebot, Auftrag, Lieferung, Rechnung, Debitor, Zahlung und Ausgleich; sinnvolle Varianten zeigen.
- Abnahme: vollständiger animierter Ablauf inklusive Daten-/Belegflüssen und Entscheidungen, ohne UI-Sondercode.

### ☑ PW-014 | GPT – Workflow Einkauf (Procure-to-Pay)
- Fachlich geprüfte JSON-Definition: Bestellung, Wareneingang, Rechnung, Kreditor, Zahlung und Ausgleich; sinnvolle Varianten zeigen.
- Abnahme: vollständiger animierter Ablauf inklusive Auswirkungen auf Belege und Posten.

### ☑ PW-015 | GPT – Workflow Finanzbuchhaltung (Zahlung und OP-Ausgleich)
- Fachlich geprüfte JSON-Definition für Zahlungserfassung und Ausgleich, inklusive Teilzahlung als Beispiel.
- Abnahme: offene/ausgeglichene Posten und Auswirkungen verständlich visualisiert.

### ☑ PW-016 | GPT – Visuelle Qualität, Performance und Accessibility
- Alle MVP-Workflows auf Desktop und schmalem eingebettetem Viewport prüfen. Light/Dark, Tastatur, Reduced Motion, Fokus, Labels und Lesbarkeit optimieren.
- Abnahme: visuelle Prüfung sämtlicher Prozesse, reproduzierbare Browser-Tests und keine bekannten blockierenden UI-Fehler.

### ☑ PW-020 | GPT – Prozesskatalog und Wissensartikel fachlich erweitern
- Die 16 vorhandenen Module gegen Microsoft Learn für Business Central abgleichen und wichtige fehlende Standardabläufe als Prozessdefinitionen ergänzen.
- Bestehende Wissensartikel um konkrete BC-Felder, Prüfpunkte, Buchungsgrenzen oder Korrekturmöglichkeiten erweitern. Abdeckung und Geltungsgrenzen dokumentieren.
- Abnahme: Katalog, Wissensartikel, Quellen, Szenarien und alle Web-Builds prüfen. Eine BC-Sandbox separat ausweisen.
- Ergebnis: 74 Prozesse und 447 Wissensartikel. `npm run check` bestanden, beide neuen Szenarien in Chrome geprüft, 149 Microsoft-Learn-Zielseiten erreichbar. BC-Sandbox und AL-Kompilierung bleiben offen.

### ☑ PW-021 | GPT – Wissensartikel der 22 neuen Abläufe vertiefen
- Alle 118 Wissensartikel der neuen Prozesse mit konkreten Voraussetzungen, BC-Aktionen, Prüfungen und relevanten Fehlern, Korrekturen und Buchungsfolgen ausarbeiten.
- Abnahme: Artikel in Schema und Laufzeit prüfen, Entscheidungsdiagramm und Buchungsbeispiel in Chrome testen. Nur Microsoft Learn für Business Central als fachliche Quelle verwenden.
- Ergebnis: 118 Artikel vertieft. `npm run check` bestanden. Entscheidungsdiagramm und Buchungsbeispiel in Chrome bei 1366 und 390 px geprüft.

## Phase 3 – Integration und finale Abnahme

### ☐ PW-017 | Claude – Integrieren und Ziel-Builds validieren
- Finale GPT-Web-Runtime unverändert für drei Ziele paketieren, CI und Host-Tests ausführen.
- BC-Integration mit bestätigter Zielversion/IDs und Sandbox testen, falls verfügbar; fehlende Umgebung offen kennzeichnen.
- Abnahme: geprüfte GitHub-Pages-, Offline- und BC-Auslieferungspfade; keine unbeabsichtigten Code-Duplikate.

### ☐ PW-018 | GPT – Finale UX-Abnahme und gezielte Korrekturen
- Darstellung aus den tatsächlichen Build-Artefakten prüfen, vor allem eingebettete Größen und Interaktionen. BC-Sandbox-Visuelltest falls verfügbar.
- Abnahme: fachlich und visuell stimmiger MVP; dokumentierte Screenshots, offene Punkte und Korrekturen.

### ☐ PW-019 | Claude – Release-Vorbereitung
- README und Deployment-Anleitungen mit getesteten Commands aktualisieren. Nicht benötigte Dateien entfernen, Lizenzabhängigkeiten dokumentieren.
- Vollständige Quality Gates prüfen, docs/HANDOFF.md finalisieren und versionierbare Artefakte bereitstellen.
- Abnahme: keine Publikation ohne Zustimmung, alle offenen Gates transparent.

## Definition of Done
Jedes Ticket enthält implementierte Anforderungen, relevante Tests mit Ergebnis, und bei Bedarf aktualisierte Dokumentation. Ein Häkchen bedeutet tatsächlich abgenommen, nicht lediglich implementiert.
