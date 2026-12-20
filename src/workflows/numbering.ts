import type { ProcessDefinition } from '../core/types/index.ts';

/**
 * Stabile Schrittnummern (1-basiert) in der Reihenfolge der Knoten in der Prozessdefinition.
 * Unabhängig vom gegangenen Pfad, damit Nummer und Schritt in Diagramm, Infobereich und Wissensbereich
 * immer übereinstimmen – auch nach Sprüngen und bei Verzweigungen.
 */
export function stepNumbers(definition: Pick<ProcessDefinition, 'nodes'>): ReadonlyMap<string, number> {
  return new Map(definition.nodes.map((n, i) => [n.id, i + 1]));
}
