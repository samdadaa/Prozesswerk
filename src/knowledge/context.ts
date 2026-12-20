import type { LinkTarget } from '../core/knowledge/inline.ts';

/** Gemeinsamer Zustand beim Aufbau eines Artikels. Renderer sind prozessunabhängig. */
export interface RenderCtx {
  /** Interne Verknüpfung auslösen (Schritt im selben Prozess oder anderer Prozess). */
  navigate(target: LinkTarget): void;
  /** Zeigt alle noch ausstehenden Einheiten sofort (z. B. vor dem Sprung zu einem Abschnitt). */
  revealAll?: () => void;
  /** Laufende Zähler je Einheit (für gestaffelten Aufbau); vom Artikel-Builder zurückgesetzt. */
  word: number;
  part: number;
}
