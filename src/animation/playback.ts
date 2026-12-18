import type { WorkflowController } from '../workflows/controller.ts';
import type { PlaybackController, PlaybackState } from './types.ts';

export function playback(wf: WorkflowController): PlaybackController {
  let state: PlaybackState = 'idle';
  let speed = 1;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<(value: PlaybackState) => void>();

  function change(next: PlaybackState) {
    clearTimeout(timer);
    state = next;
    if (state === 'playing') {
      timer = setTimeout(() => {
        wf.next();
        if (state === 'playing') change(wf.view.canNext ? 'playing' : 'paused');
      }, 3600 / speed);
    }
    for (const notify of listeners) notify(state);
  }
  return {
    get state() { return state; },
    play() { if (wf.view.canNext) change('playing'); },
    pause() { change('paused'); },
    stop() { change('idle'); },
    setSpeed(factor) {
      speed = factor;
      if (state === 'playing') change(state);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
