export type IssueSeverity = 'error' | 'warning';

export interface ValidationIssue {
  severity: IssueSeverity;
  /** Maschinenlesbarer Code, stabil für Tests und Tooling. */
  code: string;
  /** JSON-Pfad, z. B. "edges[2].to". */
  path: string;
  message: string;
}

export interface ValidationResult<T> {
  /** true, wenn keine Issues mit severity "error" vorliegen. */
  ok: boolean;
  /** Nur gesetzt, wenn ok. */
  value?: T;
  issues: ValidationIssue[];
}

export function hasErrors(issues: readonly ValidationIssue[]): boolean {
  return issues.some((i) => i.severity === 'error');
}

export function formatIssues(issues: readonly ValidationIssue[]): string {
  return issues.map((i) => `[${i.severity}] ${i.code} @ ${i.path || '$'}: ${i.message}`).join('\n');
}
