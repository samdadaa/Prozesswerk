/// Container-Page: hostet nur das Control Add-in (kein zweiter Renderer, keine Tabelle, keine BC-Daten).
/// Objekt-ID 50100 ist ein PLATZHALTER und muss in den bestätigten ID-Bereich passen (siehe README).
page 50100 "PW Prozesswerk"
{
    Caption = 'Prozesswerk';
    PageType = Card;
    ApplicationArea = All;
    UsageCategory = Documents;
    Editable = false;

    layout
    {
        area(Content)
        {
            usercontrol(Prozesswerk; "PW Prozesswerk")
            {
                ApplicationArea = All;

                trigger ControlReady()
                begin
                    AddInReady := true;
                    Prozesswerk.Initialize(BuildOptionsJson());
                end;

                trigger ProcessChanged(ProcessId: Text; NodeId: Text)
                begin
                    // Hook für spätere Host-Reaktionen (z. B. Kontexthilfe). Bewusst leer.
                end;

                trigger ErrorOccurred(Code: Text; Message: Text)
                begin
                    Message(ErrorFormatLbl, Code, Message);
                end;
            }
        }
    }

    var
        AddInReady: Boolean;
        StartProcessId: Text;
        StartScenarioId: Text;
        ErrorFormatLbl: Label 'Prozesswerk: %1 – %2', Comment = '%1 = Fehlercode, %2 = Meldung';

    /// Optionale Vorauswahl, vor dem Öffnen der Page aufrufbar (z. B. aus einer Aktion).
    procedure SetInitialProcess(ProcessId: Text; ScenarioId: Text)
    begin
        StartProcessId := ProcessId;
        StartScenarioId := ScenarioId;
        if AddInReady then
            CurrPage.Prozesswerk.SelectProcess(ProcessId, ScenarioId);
    end;

    local procedure BuildOptionsJson(): Text
    var
        Options: JsonObject;
        Result: Text;
    begin
        if StartProcessId <> '' then
            Options.Add('processId', StartProcessId);
        if StartScenarioId <> '' then
            Options.Add('scenarioId', StartScenarioId);
        Options.WriteTo(Result);
        exit(Result);
    end;
}
