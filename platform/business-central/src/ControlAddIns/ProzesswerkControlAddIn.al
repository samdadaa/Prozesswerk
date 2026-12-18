/// Control Add-in-Vertrag zum gemeinsamen Web-Kern (siehe docs/ARCHITECTURE.md, docs/HANDOFF.md).
/// Die Namen der Events/Prozeduren müssen exakt zu src/hosts/business-central/bc-host.ts passen
/// (BC_EVENTS / BC_PROCEDURES). Read-only: es werden keine BC-Daten übergeben oder geändert.
controladdin "PW Prozesswerk"
{
    Scripts = 'resources/prozesswerk.js';
    StartupScript = 'resources/startup.js';
    StyleSheets = 'resources/prozesswerk.css';

    RequestedHeight = 600;
    MinimumHeight = 300;
    RequestedWidth = 400;
    MinimumWidth = 280;
    VerticalStretch = true;
    VerticalShrink = true;
    HorizontalStretch = true;
    HorizontalShrink = true;

    /// Add-in ist gestartet und Katalog geladen; erst danach Initialize aufrufen.
    event ControlReady();
    /// Prozess/Schritt hat gewechselt. NodeId leer, wenn nur der Prozess gewählt/verlassen wurde.
    event ProcessChanged(ProcessId: Text; NodeId: Text);
    event ErrorOccurred(Code: Text; Message: Text);

    /// OptionsJson: {"theme":"light|dark","processId":"...","scenarioId":"...","reducedMotion":true,"locale":"de"}; alle Felder optional.
    procedure Initialize(OptionsJson: Text);
    /// Leere ProcessId = zurück zur Übersicht.
    procedure SelectProcess(ProcessId: Text; ScenarioId: Text);
    procedure SetTheme(Theme: Text);
}
