# Fachliche Prozessabdeckung

PW-020 erweitert die 16 vorhandenen Module um 22 Standardabläufe. Die Themenauswahl priorisiert häufige Vorgänge mit eigenen Belegen, Buchungen oder Entscheidungen. In jedem der 52 bisherigen Workflows kam mindestens eine Praxisprüfung mit konkretem Feld, Belegbezug oder Korrekturhinweis hinzu.

| Modul | Neu im Katalog | Beispiele für offene Vertiefungen |
|---|---|---|
| Einrichtung | [Stammdaten per Konfigurationspaket übernehmen](../data/processes/setup/configuration-package.json) · [Mandantenbezogene Berechtigungen vergeben](../data/processes/setup/permissions.json) | Lokalisierungsabhängige Steuer- und E-Beleg-Einrichtung |
| Stammdaten | [Kunden- und Lieferantenartikelnummern hinterlegen](../data/processes/master-data/item-reference.json) · [Artikel je Lagerort und Variante planen](../data/processes/master-data/stockkeeping-unit.json) | Preislisten und Artikelvorlagen im Detail |
| Verkauf | [Verkaufsanzahlung abrechnen](../data/processes/sales/prepayment.json) · [Gebuchte Verkaufsrechnung korrigieren](../data/processes/sales/invoice-correction.json) | Streckengeschäft und Sammelrechnungen |
| Einkauf | [Rahmenbestellung in Teilmengen abrufen](../data/processes/purchase/blanket-order.json) · [Frachtkosten einem Wareneingang zuordnen](../data/processes/purchase/item-charge.json) | Einkaufsvorauszahlungen und Reklamationen mit Ersatzlieferung |
| Lagerbestand | [Bestand für einen Verkaufsauftrag reservieren](../data/processes/inventory/reservation.json) · [Inventur mit Auftrag und Zählbelegen durchführen](../data/processes/inventory/physical-inventory-documents.json) | Zyklusinventur und Varianten der Artikelverfolgung |
| Lagerlogistik | [Ware zwischen Lagerplätzen bewegen](../data/processes/warehouse/bin-movement.json) | Cross-Docking und erweiterte Lagerinventur |
| Finanzbuchhaltung | [Bankzahlungen importieren und offenen Posten zuordnen](../data/processes/finance/payment-reconciliation.json) · [Offene Fremdwährungsposten zum Stichtag regulieren](../data/processes/finance/currency-adjustment.json) | Mahnungen, Zinsrechnungen und zusätzliche Berichtswährung |
| CRM | [Kontaktsegment bilden und Interaktion protokollieren](../data/processes/crm/segment.json) | Kampagnen und Dublettenbearbeitung |
| Fertigung | [Fremdarbeitsgang bestellen und abrechnen](../data/processes/manufacturing/subcontracting.json) | Rückbuchung von Fertigungs-Istmeldungen und Komponentenversorgung für Fremdarbeit |
| Produktionsplanung | [Wiederbeschaffungsverfahren mit Testbedarf prüfen](../data/processes/planning/reorder-policy.json) | ATP/CTP-Lieferterminzusage und Prognosen |
| Montage | [Gebuchte Lagermontage rückgängig machen](../data/processes/assembly/undo-posting.json) | Rahmenmontageaufträge und kombinierte Lager- und Auftragsmontage |
| Projektmanagement | [Unfertige Projektleistungen bewerten und buchen](../data/processes/projects/wip.json) | Projektlager, Einkaufsbezug und Mehrwährungsprojekte |
| Service | [Serviceartikel aus verkaufter Ausrüstung anlegen](../data/processes/service/service-item.json) | Serviceangebote, Vertragsänderungen und Garantieabrechnung |
| Anlagenbuchhaltung | [Anlage auf eine andere Abteilung umbuchen](../data/processes/fixed-assets/reclassification.json) | Teilabgänge und mehrere AfA-Bücher |
| Genehmigungen | [Überfällige Genehmigung delegieren](../data/processes/approval/delegation.json) | Mehrstufige wertabhängige Freigaben als eigener Lernpfad |
| Controlling | [Liquiditätsvorschau aktualisieren](../data/processes/controlling/cash-flow.json) | Kostenrechnung mit Kostenstellen und Kostenumlagen |

## Wissensartikel der neuen Abläufe

PW-021 vertieft die 118 Artikel der 22 neuen Abläufe. Einstiege nennen die erforderliche Einrichtung und Stammdaten, Arbeitsschritte beschreiben mehrere konkrete BC-Aktionen und Abschlüsse geben eine Prüfliste. Fehlerbilder, Korrekturen, Buchungsfolgen und Entscheidungshilfen sind beim betroffenen Schritt hinterlegt. Bei der Rechnungskorrektur zeigt ein Entscheidungsdiagramm den Pfad je Zahlungsstatus. Bei der Verkaufsanzahlung und der Fremdwährungsregulierung ergänzen Soll-/Haben-Beispiele die Buchungsschritte.

## Fachliche Grenzen

- Der Katalog bezieht sich auf den dokumentierten Business-Central-Standard. Positionsabhängige Steuern, Zahlungsformate und andere Ländervarianten hängen vom Zielmandanten ab.
- Fertigung und Service setzen in den dargestellten Beispielen Premium voraus. Die neue Lagerbewegung zeigt einen Lagerort mit gesteuerter Einlagerung und Kommissionierung.
- Die Rechnungskorrektur hat zwei Szenarien. Eine unbezahlte Direktrechnung wird vom gebuchten Beleg aus storniert. Für eine teilweise oder vollständig bezahlte Rechnung wird eine separate Gutschrift erstellt.
- Die Prüfung fand auf Basis der veröffentlichten Microsoft-Dokumentation statt. Feldnamen, Belegzustände und Buchungsergebnisse wurden in keiner BC-Sandbox geprüft.

Die Prozessdefinitionen enthalten die verwendeten Microsoft-Learn-Artikel direkt am Schritt. Das [Quellenregister](../data/sources.json) gruppiert Quellen nach Prozess. Weitere Standardthemen finden sich in der [Business-Central-Dokumentation von Microsoft](https://learn.microsoft.com/de-de/dynamics365/business-central/).
