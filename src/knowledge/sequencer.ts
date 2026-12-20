/**
 * Schrittweiser Aufbau (rein lokal, ohne KI): zeigt nacheinander Einheiten. DOM-frei und mit
 * Fake-Timern testbar. Pausierbar, überspringbar; `instant` zeigt alles sofort (Animation aus).
 */
export interface RevealUnit {
  show(): void;
  /** Geschätzte Dauer der Einblendung in ms bei Tempo 1. */
  duration: number;
}
export type SequencerState = 'idle' | 'running' | 'paused' | 'done';

export interface Sequencer {
  readonly state: SequencerState;
  start(instant: boolean): void;
  pause(): void;
  resume(): void;
  /** Zeigt alle verbleibenden Einheiten sofort. */
  skip(): void;
  destroy(): void;
  subscribe(listener: (state: SequencerState) => void): () => void;
}

export function createSequencer(units: readonly RevealUnit[], speed: () => number = () => 1): Sequencer {
  let state: SequencerState = 'idle';
  let index = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<(s: SequencerState) => void>();
  const set = (next: SequencerState) => {
    if (state === next) return;
    state = next;
    for (const l of [...listeners]) l(state);
  };
  const finish = () => {
    clearTimeout(timer);
    set('done');
  };
  const step = () => {
    if (state !== 'running') return;
    const unit = units[index++];
    if (!unit) return finish();
    unit.show();
    if (index >= units.length) {
      // Letzte Einheit: Zustand erst nach ihrer Einblendung abschließen
      timer = setTimeout(finish, unit.duration / Math.max(0.25, speed()));
      return;
    }
    timer = setTimeout(step, unit.duration / Math.max(0.25, speed()));
  };
  return {
    get state() { return state; },
    start(instant) {
      clearTimeout(timer);
      index = 0;
      if (instant || units.length === 0) {
        units.forEach((u) => u.show());
        index = units.length;
        return finish();
      }
      set('running');
      step();
    },
    pause() {
      if (state !== 'running') return;
      clearTimeout(timer);
      set('paused');
    },
    resume() {
      if (state !== 'paused') return;
      set('running');
      step();
    },
    skip() {
      if (state === 'done' || state === 'idle') return;
      clearTimeout(timer);
      while (index < units.length) units[index++]!.show();
      finish();
    },
    destroy() {
      clearTimeout(timer);
      listeners.clear();
    },
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

/** Dauer einer Einheit aus Wort- und Teilanzahl (gedeckelt, damit Aufbau zügig bleibt). */
export function unitDuration(words: number, parts: number): number {
  return 280 + Math.min(words * 24, 1500) + Math.min(parts * 90, 1000);
}
