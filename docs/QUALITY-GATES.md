# Abnahme und Test-Harness

## Phase 1
- Reproduzierbare lokale Installation, Development-Start und Produktionsbuild.
- Typecheck, Lint, Unit-Tests, JSON-Validierung grün.
- Testdaten mit normalem Pfad und Entscheidung.
- Statischer Build funktioniert auch unter einem Unterpfad.
- Host-Adapter über Mock testbar; BC-spezifische Ressourcen isoliert.

## Phase 2
- Alle drei MVP-Prozesse selectable und vollständig navigierbar.
- Start, Pause, Weiter, Zurück, Reset und Entscheidungen ändern den Zustand nachvollziehbar.
- Prozessdetails stimmen mit dargestelltem Ablauf überein; fachliche Quellen dokumentiert.
- Kleine und große Viewports, Light/Dark, Tastatur, Reduced Motion.
- Keine überlappenden Labels, abgeschnittenen Inhalte oder unlesbaren Knoten.
- Keine Abhängigkeit von externem Netzwerk oder realen Kundendaten.
- Visuelle Browser-Abnahme mit Screenshots aller MVP-Prozesse (mindestens Desktop + schmaler Viewport).

## Phase 3
- GitHub-Pages-Artefakt unter einem simulierten Repository-Unterpfad testen.
- Lokalen Offline-Build ohne Netzwerk testen.
- BC-Adapter per Mock prüfen; tatsächliche AL-Kompilierung und Control-Add-in-Ausführung in Sandbox separat bestätigen.
- Fehlende Sandbox/Zugang, Zielversion oder IDs als offenes Gate kennzeichnen.
- README mit validierten Befehlen, Build-Artefakten und Integrationsschritten aktualisieren.
