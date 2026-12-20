import type { ProcessDefinition } from '../types/index.ts';
import type { ValidationIssue } from './issues.ts';
import { collectKnowledgeTargets } from './validate-knowledge.ts';

/** Prüft prozessübergreifende Verweise der Wissensartikel gegen alle geladenen Definitionen. */
export function checkCrossLinks(defs: readonly ProcessDefinition[]): { processId: string; issue: ValidationIssue }[] {
  const byId = new Map(defs.map((d) => [d.id, d]));
  const out: { processId: string; issue: ValidationIssue }[] = [];
  for (const def of defs) {
    def.nodes.forEach((n, i) => {
      if (!n.knowledge) return;
      for (const { path, target } of collectKnowledgeTargets(n.knowledge, `nodes[${i}].knowledge`)) {
        if (target.type !== 'process') continue;
        const other = byId.get(target.processId);
        const err = (code: string, message: string) => out.push({ processId: def.id, issue: { severity: 'error', code, path, message } });
        if (!other) err('unknown-process-link', `Verweis auf unbekannten Prozess "${target.processId}".`);
        else if (target.stepId && !other.nodes.some((x) => x.id === target.stepId)) err('unknown-step-link', `Prozess "${target.processId}" hat keinen Schritt "${target.stepId}".`);
      }
    });
  }
  return out;
}
