<div align="center">

<img src="docs/readme/logo.png" alt="Prozesswerk Logo" width="140">

# Prozesswerk

### Geschäftsprozesse sehen, durchspielen und verstehen – direkt in Business Central oder im Browser.

![Business Central](https://img.shields.io/badge/Dynamics%20365-Business%20Central-087E8B?style=flat-square)
![Prozesse](https://img.shields.io/badge/Prozesse-74%20in%2016%20Modulen-0A4F57?style=flat-square)
![Read only](https://img.shields.io/badge/BC--Daten-nur%20lesend-1FB5BC?style=flat-square)
![Ohne Backend](https://img.shields.io/badge/Backend%20%26%20CDN-keine-087E8B?style=flat-square)
![Hell und Dunkel](https://img.shields.io/badge/Design-Hell%20%7C%20Dunkel-0A4F57?style=flat-square)

**Interaktive, animierte Prozesslandkarte für Microsoft Dynamics 365 Business Central**

**Version 0.1.0** · Deutsch · eine Web-Anwendung für GitHub Pages, Offline-Datei und Business Central

<br>

<img src="docs/readme/workflow.png" alt="Der Prozess „Angebot bis Zahlung“ mit ausgewähltem Schritt, Wiedergabesteuerung und Schrittinformationen" width="100%">

</div>

## Inhalt

1. [Produktübersicht](#1-produktübersicht)
2. [Warum Prozesswerk?](#2-warum-prozesswerk)
3. [Funktionsumfang](#3-funktionsumfang)
4. [Ein Blick in die App](#4-ein-blick-in-die-app)
5. [Die Prozesse](#5-die-prozesse)
6. [Eigene Prozesse ergänzen](#6-eigene-prozesse-ergänzen)
7. [Sicherheit und Datenschutz](#7-sicherheit-und-datenschutz)
8. [Architektur](#8-architektur)
9. [Qualitätssicherung](#9-qualitätssicherung)
10. [Installation und erste Schritte](#10-installation-und-erste-schritte)
11. [Dokumentation](#11-dokumentation)
12. [Entwicklungsstand](#12-entwicklungsstand)

---

## 1. Produktübersicht

Wer Business Central lernt oder erklärt, steht vor demselben Problem: Ein Geschäftsvorfall wie „Angebot bis Zahlung“ zieht sich über viele Seiten, Belege und Posten. Handbücher beschreiben das als Text, Schulungsfolien als Momentaufnahme. Wie die Schritte zusammenhängen, wo sich der Ablauf verzweigt und was ein Schritt in den Belegen und Posten bewirkt, bleibt abstrakt.

**Prozesswerk macht den Ablauf sichtbar.** Jeder Prozess ist ein Diagramm aus illustrierten Schritten. Man spielt ihn ab oder klickt sich durch, wählt an Entscheidungen den Pfad und liest zu jedem Schritt, wer ihn ausführt, welche BC-Seite dafür gebraucht wird, welcher Beleg entsteht und was gebucht wird. Zu jedem Schritt gibt es zusätzlich einen Wissensbereich mit Hintergrund, Entscheidungshilfe, typischen Fehlern und Quellen.

Prozesswerk ist eine reine Lern- und Visualisierungsanwendung. Sie liest keine Geschäftsdaten aus Business Central und schreibt nichts hinein.

<p align="center">
  <img src="docs/readme/uebersicht.png" alt="Prozessübersicht mit Suche, Modulfilter und der Liste der Prozesse" width="100%">
</p>

*Die Prozessübersicht: Suche, Modulfilter und alle Prozesse auf einen Blick.*

---

## 2. Warum Prozesswerk?

- **Ablauf statt Textwüste.** Ein Prozess ist ein Bild mit Bewegung: Belege und Daten wandern animiert von Schritt zu Schritt.
- **Entscheidungen erlebbar.** Verzweigungen wie „getrennt oder gemeinsam fakturieren“ lassen sich auswählen. Der Pfad und seine Folgen werden sofort sichtbar.
- **Jederzeit selbst bestimmen.** Jeder Schritt ist von Anfang an anklickbar, unabhängig davon, wie weit die automatische Wiedergabe ist. Die Wiedergabe pausiert, der Schritt erscheint sofort.
- **Ruhig und stabil.** Während der Wiedergabe bleiben Diagramm, Zoom und Steuerung an ihrem Platz. Nichts springt, wenn die Infotexte unterschiedlich lang sind.
- **Wissen dort, wo man es braucht.** Der Wissensbereich passt sich dem gewählten Schritt an, baut sich auf Wunsch animiert auf und zeigt bereits Gelesenes sofort.
- **Inhalte sind Daten.** Prozesse sind versionierte JSON-Dateien. Ein neuer Prozess braucht keine UI-Änderung.
- **Ruhig im Betrieb.** Kein Backend, keine Anmeldung, keine externen Dienste, kein CDN, keine KI-Laufzeitkosten.
- **Eigenständige Identität.** Fluent-inspiriert, aber kein Abbild einer bestehenden Microsoft-Oberfläche.

---

## 3. Funktionsumfang

<details open>
<summary><b>Prozessauswahl</b></summary>

- 74 Prozesse in 16 Modulen mit Suche und Modulfilter.
- Wechsel zwischen Prozessen ohne Umweg über die Übersicht; die Übersicht merkt sich Suche und Filter.
- Deep-Links auf Prozess und Szenario (`#/process/<id>/<szenario>`).
</details>

<details>
<summary><b>Workflow-Diagramm</b></summary>

- Illustrierte Schritte mit Nummern, gerichtete Verbindungen, Verzweigungen und Entscheidungsbeschriftungen.
- Automatisches Layout für lineare, verzweigte und komplexe Prozesse, ohne Anpassung im Renderer.
- Zoom, Gesamtansicht und Verschieben; das Layout wird beim Laden berechnet und ändert sich nur bei echter Größenänderung des Arbeitsbereichs.
- Animierte Belegflüsse zwischen den Schritten; grüne Häkchen für abgespielte Schritte.
</details>

<details>
<summary><b>Wiedergabe und Auswahl</b></summary>

- Abspielen, Pause, Weiter, Zurück, Neu starten, Geschwindigkeit 0,5× bis 2×.
- Kompakte Fortschrittsanzeige, immer sichtbare Steuerung.
- Wiedergabe, manuelle Auswahl und Layout sind technisch getrennt: Direktes Anklicken markiert den Schritt, ohne übersprungene Schritte als abgespielt zu zählen; beim Fortsetzen verschwindet die Markierung.
- Reduzierte Bewegung: Systemeinstellung und Host-Vorgabe werden beachtet.
</details>

<details>
<summary><b>Schrittinformationen</b></summary>

- Rolle, BC-Seite, Beleg, Auswirkungen, Voraussetzungen und Hinweise direkt am gewählten Schritt.
- Entscheidungsoptionen mit Bedingung und optionaler Szenariovorgabe.
- Fester Informationsbereich, der bei langen Inhalten scrollt.
</details>

<details>
<summary><b>Wissensbereich</b></summary>

- Zu jedem der 447 Schritte ein Wissensartikel mit Quellen und Geltungsbereich. Je nach Schritt kommen Anleitungen, Entscheidungshilfen und typische Fehlerbilder hinzu.
- Für die 22 neuen Abläufe sind 118 Wissensartikel mit Voraussetzungen, konkreten BC-Aktionen und Prüflisten vertieft. Beim passenden Schritt stehen auch Fehlerbilder, Korrekturen, Entscheidungsdiagramme oder Buchungsbeispiele.
- Mehrere Bausteine: Schrittfolgen, Tabellen, Buchungsbeispiele mit Soll und Haben, Entscheidungsdiagramme, Checklisten, Hinweiskästen und Verweise auf andere Schritte und Prozesse.
- Links oder rechts, verstellbare Breite, animierter Aufbau ca. dreimal so schnell wie zuvor, „Alles anzeigen“ jederzeit, bereits Gelesenes erscheint sofort.
- Fixierter Kopf mit Schrittnummer und Schrittname.
</details>

<details>
<summary><b>Bedienung und Barrierefreiheit</b></summary>

- Volle Tastaturbedienung: Pfeile, Pos1 und Ende bewegen den Fokus zwischen den Schritten, Enter wählt aus, Umschalt+Pfeil blättert, Leertaste startet und pausiert.
- Beschriftete Bedienelemente, Live-Region für Schrittwechsel, sichtbarer Fokus.
- Hell und Dunkel, Vollbild, responsive bis zum schmalen eingebetteten Fenster.
</details>

---

## 4. Ein Blick in die App

### Wissen zum Schritt – direkt neben dem Diagramm
Der Wissensbereich begleitet den ausgewählten Schritt. Seine Breite ist verstellbar, das Diagramm passt sich dem verbleibenden Platz an.

<p align="center">
  <img src="docs/readme/wissen.png" alt="Workflow mit geöffnetem Wissensbereich zum Schritt „Auftrag erstellen“" width="100%">
</p>

### Hell und Dunkel
Beide Designs nutzen einen einfarbigen Hintergrund und denselben petrolfarbenen Akzent.

<table>
<tr>
<td width="50%"><img src="docs/readme/workflow-dunkel.png" alt="Workflow im dunklen Design" /></td>
<td width="50%"><img src="docs/readme/wissen-dunkel.png" alt="Wissensbereich im dunklen Design" /></td>
</tr>
<tr>
<td align="center"><sub><b>Workflow</b> – ausgewählter Schritt mit Fortschritt</sub></td>
<td align="center"><sub><b>Wissen</b> – Artikel im dunklen Design</sub></td>
</tr>
</table>

> Alle Bilder stammen aus der Browser-Ansicht, nicht aus einem Business-Central-Mandanten.

---

## 5. Die Prozesse

74 Prozesse, 447 Schritte, 380 Verbindungen und 15 vorkonfigurierte Szenarien in 16 Modulen:

| Modul | Prozesse |
|---|---|
| **Einrichtung** | Mandant einrichten · Buchungsgruppen einrichten · Dimensionen einrichten · Nummernserien einrichten · Stammdaten per Konfigurationspaket übernehmen · Mandantenbezogene Berechtigungen vergeben |
| **Stammdaten** | Debitor anlegen · Kreditor anlegen · Artikel anlegen · Kunden- und Lieferantenartikelnummern hinterlegen · Artikel je Lagerort und Variante planen |
| **Verkauf** | Angebot bis Zahlung · Direkte Verkaufsrechnung · Verkaufsretoure · Auftrag und Teillieferung · Verkaufsanzahlung abrechnen · Gebuchte Verkaufsrechnung korrigieren |
| **Einkauf** | Anfrage zur Bestellung · Bestellung bis Zahlung · Direkte Einkaufsrechnung · Einkaufsretoure · Rahmenbestellung in Teilmengen abrufen · Frachtkosten einem Wareneingang zuordnen |
| **Lagerbestand** | Umlagerung · Inventur · Bestandskorrektur · Chargen- und Serienverfolgung · Bestand für einen Verkaufsauftrag reservieren · Inventur mit Auftrag und Zählbelegen durchführen |
| **Lagerlogistik** | Wareneingang und Einlagerung · Kommissionierung und Warenausgang · Einfache Lagerkommissionierung · Ware zwischen Lagerplätzen bewegen |
| **Finanzbuchhaltung** | FiBu-Buchblatt · Zahlungseingang und OP-Ausgleich · Lieferantenzahlung · Bankabstimmung · Geschäftsjahresabschluss · Bankzahlungen importieren und offenen Posten zuordnen · Offene Fremdwährungsposten zum Stichtag regulieren |
| **CRM** | Geschäftskontakt entwickeln · Verkaufschance · Kontaktinteraktion · Kontaktsegment bilden und Interaktion protokollieren |
| **Fertigung** | Fertigungsgrundlagen · Fertigungsauftrag ausführen · Verbrauch und Istmeldung · Fremdarbeitsgang bestellen und abrechnen |
| **Produktionsplanung** | Bedarfsplanung mit MPS/MRP · Bestellvorschläge · Auftragsbezogene Planung · Wiederbeschaffungsverfahren mit Testbedarf prüfen |
| **Montage** | Montagestückliste · Montage für Lager · Auftragsmontage · Gebuchte Lagermontage rückgängig machen |
| **Projektmanagement** | Projekt planen · Projektverbrauch und Zeit · Projektabrechnung · Unfertige Projektleistungen bewerten und buchen |
| **Service** | Serviceauftrag · Servicevertrag · Serviceartikel aus verkaufter Ausrüstung anlegen |
| **Anlagenbuchhaltung** | Anlagenanschaffung · Anlagenabschreibung · Anlagenabgang · Anlage auf eine andere Abteilung umbuchen |
| **Genehmigungen** | Genehmigungsworkflow einrichten · Einkaufsfreigabe · Überfällige Genehmigung delegieren |
| **Controlling** | Finanzbericht erstellen · FiBu-Budget und Soll-Ist · Dimensionsanalyse · Liquiditätsvorschau aktualisieren |

Die Inhalte beschreiben Standardabläufe. Seitennamen, Assistenten und Optionen unterscheiden sich je nach BC-Version, Lokalisierung und Hosting. Jeder Artikel nennt seinen Geltungsbereich und seine Microsoft-Learn-Quellen. Die [fachliche Prozessabdeckung](docs/PROCESS-COVERAGE.md) zeigt je Modul, welche Standardfälle ergänzt wurden und welche Varianten offen bleiben.

---

## 6. Eigene Prozesse ergänzen

Prozesse sind JSON, validiert gegen ein Schema und unabhängig von Darstellung und Host. Eine neue Datei braucht keine UI-Änderung.

1. Prozessdatei unter `data/processes/<modul>/<name>.json` anlegen (Schritte, Verbindungen, optional Szenarien und Wissensartikel).
2. In `data/catalog/catalog.json` eintragen (`definition`: `processes/<modul>/<name>.json`).
3. `npm run validate:data` ausführen, dann `npm run build`.

Der Datenvertrag steht in [docs/PROCESS-MODEL.md](docs/PROCESS-MODEL.md), das Schreiben von Wissensartikeln in [docs/KNOWLEDGE.md](docs/KNOWLEDGE.md). Für Business Central werden die Daten ins Bundle eingebettet; die AL-App muss danach neu gepackt und veröffentlicht werden, am AL-Code ändert sich nichts.

---

## 7. Sicherheit und Datenschutz

- **Nur lesend.** Prozesswerk führt keine Buchungen aus und ändert keine BC-Daten. Es sind keine produktiven BC-Daten erforderlich.
- **Keine Netzwerkabhängigkeit.** Alle Daten und Assets sind Teil des Pakets, es gibt keine Backend-Aufrufe, keine CDN-Abhängigkeiten und keine Telemetrie.
- **Sichere Einbettung.** Inhalte werden ausschließlich über DOM-APIs ausgegeben, nie als HTML. Das Offline-Paket setzt eine Content-Security-Policy mit Skript-Hash; `verify:dist` prüft, dass keine externen URLs geladen werden.
- **Keine Geheimnisse im Code.** Relative Pfade, kein Root-Domain-Bezug.
- **Lokale Einstellungen.** Nur Darstellungseinstellungen des Wissensbereichs (Seite, Breite, Animation) werden im Browser gespeichert; ist der Speicher gesperrt, gelten Standardwerte.

---

## 8. Architektur

```mermaid
flowchart TB
    subgraph DATA["Daten (JSON)"]
        direction LR
        CAT["Katalog"] --> PROC["Prozessdefinitionen<br/>inkl. Wissensartikel"]
    end
    subgraph CORE["Gemeinsamer Web-Kern (TypeScript, strict)"]
        direction TB
        REPO["Repository · Validierung"] --> WF["Workflow-Engine<br/>Pfade · Entscheidungen"]
        WF --> UI["UI-Schale · Workspace"]
        UI --> VIZ["Renderer<br/>Layout · SVG"]
        UI --> ANI["Wiedergabe · Animation"]
        UI --> KW["Wissensbereich"]
    end
    subgraph HOSTS["Host-Adapter"]
        direction LR
        WEB["Standalone<br/>(Pages / Offline)"]
        BCH["Business Central<br/>Control Add-in"]
        MOCK["Mock-Host<br/>(Tests)"]
    end
    DATA --> REPO
    CORE --- HOSTS

    classDef core fill:#087E8B,stroke:#0A4F57,color:#ffffff;
    classDef edge fill:#0A4F57,stroke:#0A4F57,color:#ffffff;
    class REPO,WF,UI,VIZ,ANI,KW core;
    class CAT,PROC,WEB,BCH,MOCK edge;
```

| Schicht | Aufgabe |
|---|---|
| **Daten** | Versionierte JSON-Dateien mit Schema; Katalog verweist auf die Prozessdefinitionen |
| **Workflow-Engine** | Reiner Zustand ohne DOM: Pfad, Entscheidungen, Vor/Zurück, Sprung, Reset; deterministisch testbar |
| **Renderer und Animation** | Automatisches Layout, HTML/SVG und Web Animations API; der Zustand wartet nie auf Animationen |
| **Wissensbereich** | Artikel-Renderer mit sicherer Inline-Syntax und animiertem Aufbau |
| **Host-Adapter** | Standalone, Business Central und Mock hinter derselben App-Schnittstelle; Thema, Größe und Initialisierung kommen vom Host |

Technologie: TypeScript (strict), Vite, HTML, CSS, JSON; keine Laufzeit-Abhängigkeiten. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Ziel-Builds

| Ziel | Ergebnis |
|---|---|
| GitHub Pages | `dist/pages/` – statische Website mit relativen Assetpfaden; Deploy per `.github/workflows/pages.yml` nach `https://samdadaa.github.io/Prozesswerk/` (Details: `platform/github-pages/README.md`) |
| Offline/Lokal | `dist/offline/prozesswerk.html` – eine eigenständige HTML-Datei |
| Business Central | `dist/bc/prozesswerk.{js,css}` → `platform/business-central/resources/` plus AL Control Add-in ([Anleitung](platform/business-central/README.md)) |

---

## 9. Qualitätssicherung

| Prüfung | Stand (22.12.2026) |
|---|---|
| TypeScript strict, ESLint | ohne Fehler |
| Unit-Tests (Vitest) | 157 von 157 bestanden |
| Datenvalidierung (Schema und Laufzeit) | alle 74 Prozesse bestanden |
| Artefaktprüfung | relative Pfade, keine externen URLs, Unterpfad-Auslieferung, `file://`-Start, BC-Mock bestanden |
| Browser-Durchlauf in Chrome | Layout aller 74 Prozesse bei 390 und 1366 px ohne Überlappung; Auswahl, Wiedergabe, Wissensbereich, Zoom und Layout-Stabilität sowie beide Szenarien der Rechnungskorrektur |

```bash
npm run check   # typecheck + lint + test + validate:data + build + verify:dist + verify:dev
```

**Grenzen dieser Nachweise:** Es gibt noch keine Prüfung in einer echten Business-Central-Umgebung. Die AL-Seite wurde nicht kompiliert, das Control Add-in lief nur gegen eine simulierte Brücke. Browser-Tests laufen nur in Chrome; Firefox, Safari und Edge sind ungeprüft. PW-020 gleicht die 22 neuen Abläufe und die ergänzten Praxisprüfungen in den 52 bestehenden Abläufen mit Microsoft Learn ab. Für die übrigen Abschnitte älterer Wissensartikel steht eine vollständige redaktionelle Einzelprüfung aus.

---

## 10. Installation und erste Schritte

| | |
|---|---|
| Voraussetzung | Node.js ≥ 22.18 (getestet mit 24), für Browser-Tests Chrome oder Chromium (`CHROME_BIN`) |
| Betriebsarten | GitHub Pages (statisch), Offline-Datei, Business Central Control Add-in |
| Business Central | Zielversion, Publisher, App-GUID und ID-Bereich sind noch nicht festgelegt ([offene Angaben](platform/business-central/README.md)) |

**Lokal ausprobieren**

```bash
npm ci               # reproduzierbare Installation (Lockfile)
npm start            # öffnet die Prozessübersicht auf http://localhost:5173/
```

**Ohne Server:** `npm run build:offline`, dann `dist/offline/prozesswerk.html` per Doppelklick öffnen.

**Befehle**

| Befehl | Zweck |
|---|---|
| `npm run dev` | Vite-Dev-Server (`?fixture` lädt die Test-Fixture, nur im Dev) |
| `npm run typecheck` / `lint` / `test` | TypeScript strict, ESLint, Vitest |
| `npm run validate:data` | Katalog und Prozesse unter `data/` gegen den Vertrag prüfen |
| `npm run build` | alle Ziele nach `dist/pages`, `dist/offline`, `dist/bc` plus BC-Ressourcenübergabe |
| `npm run build:pages` / `build:offline` / `build:bc` | einzelne Ziele |
| `npm run verify:dist` | Artefakte prüfen (relative Pfade, keine externen URLs, Unterpfad, `file://`, BC-Mock) |
| `npm run verify:dev` | Browser-Durchlauf in Chrome mit Screenshots unter `test-results/` |

Die Browser-Prüfungen nutzen ein vorhandenes Chrome/Chromium; ohne Browser werden sie als SKIPPED ausgewiesen, nicht als bestanden.

**Business Central:** `npm run build` erzeugt das Bundle und kopiert es nach `platform/business-central/resources/`; das AL-Projekt wird danach in VS Code mit der AL-Language-Erweiterung geöffnet. Die Schritte stehen in [platform/business-central/README.md](platform/business-central/README.md).

---

## 11. Dokumentation

| Dokument | Inhalt |
|---|---|
| [Architektur](docs/ARCHITECTURE.md) · [Prozessdaten-Konzept](docs/PROCESS-MODEL.md) | Aufbau, Datenvertrag |
| [Wissensartikel](docs/KNOWLEDGE.md) | Autorenleitfaden für den Wissensbereich |
| [Gestaltungsauftrag](docs/UX-BRIEF.md) · [Phase 2](docs/PHASE-2.md) | Design, geprüfte Lernabläufe mit Screenshots |
| [Test- und Abnahmeplan](docs/QUALITY-GATES.md) | Quality Gates |
| [Architekturentscheidungen](docs/decisions/0001-phase-1-grundlagen.md) · [Phase 2](docs/decisions/0002-phase-2.md) · [Wissensbereich](docs/decisions/0003-wissensbereich.md) | Entscheidungen und Begründungen |
| [Datenintegration](data/INTEGRATION.md) · [Fachliche Prozessabdeckung](docs/PROCESS-COVERAGE.md) | Katalog, Validierung, Ergänzungen je Modul und offene Vertiefungen |
| [Übergabe](docs/HANDOFF.md) · [TODO.md](TODO.md) · [AGENTS.md](AGENTS.md) | Stand, Tickets, Regeln für Coding-Agenten |

---

## 12. Entwicklungsstand

| Status | Thema |
|---|---|
| **Abgenommen** | Phase 1 (PW-001 bis PW-007): Struktur, Datenmodell, Workflow-Kern, Hosts, Build, AL-Gerüst (mit Vorbehalt, siehe oben) |
| **Abgenommen** | Phase 2 (PW-008 bis PW-016): Designsystem, Prozessauswahl, Renderer, Animation, Schrittinformationen, drei geprüfte Lernabläufe |
| **Umgesetzt** | Wissensbereich, Auswahl und Wiedergabe getrennt, stabiles Layout, alle 74 Prozesse mit Wissensartikeln angebunden |
| **Offen** | PW-017 Integration und Ziel-Builds, PW-018 finale UX-Abnahme, PW-019 Release-Vorbereitung |
| **Offen** | Test in einer BC-Sandbox, AL-Kompilierung, vollständige Einzelprüfung der älteren Wissensartikel |

Es gibt derzeit weder einen Release noch einen AppSource-Eintrag. Dieses Repository erteilt keine Lizenz.

<br>

<div align="center">
<sub>Prozesswerk – Entwickelt von Samer Dadah · Für Microsoft Dynamics 365 Business Central</sub>
</div>
