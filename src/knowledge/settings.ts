export type Side = 'left' | 'right';
export interface KnowledgeSettings {
  open: boolean;
  side: Side;
  /** Breite in px (Seitenmodus). */
  width: number;
  /** Aufbau animieren (zusätzlich zu prefers-reduced-motion). */
  animate: boolean;
}

export const MIN_WIDTH = 300;
export const MAX_WIDTH = 760;
export const DEFAULT_WIDTH = 440;
const KEY = 'prozesswerk.knowledge';

const defaults: KnowledgeSettings = { open: false, side: 'right', width: DEFAULT_WIDTH, animate: true };
/** Lebt für die Dauer der Seite; öffnen/schließen bleibt beim Prozesswechsel erhalten. */
let current: KnowledgeSettings | undefined;

export function clampWidth(width: number, available = Infinity): number {
  const max = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, available));
  return Math.round(Math.min(max, Math.max(MIN_WIDTH, Number.isFinite(width) ? width : DEFAULT_WIDTH)));
}

/** Liest nur Darstellungseinstellungen aus localStorage (falls verfügbar); Fehler/Sperre werden ignoriert. */
export function loadSettings(): KnowledgeSettings {
  if (current) return current;
  let stored: Partial<KnowledgeSettings> = {};
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (raw) stored = JSON.parse(raw) as Partial<KnowledgeSettings>;
  } catch {
    /* Speicher gesperrt (z. B. eingebettet): Standardwerte */
  }
  current = {
    open: false,
    side: stored.side === 'left' ? 'left' : 'right',
    width: clampWidth(typeof stored.width === 'number' ? stored.width : defaults.width),
    animate: typeof stored.animate === 'boolean' ? stored.animate : defaults.animate,
  };
  return current;
}

export function saveSettings(patch: Partial<KnowledgeSettings>): KnowledgeSettings {
  current = { ...loadSettings(), ...patch };
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify({ side: current.side, width: current.width, animate: current.animate }));
  } catch {
    /* ignorieren */
  }
  return current;
}

/** Nur für Tests. */
export function resetSettingsForTests(): void {
  current = undefined;
}
