import type { AppApi, AppState } from '../app/types.ts';
import type { WorkflowController } from '../workflows/controller.ts';
import { createOutlineRenderer } from '../visualization/outline-renderer.ts';
import type { RendererHandle } from '../visualization/types.ts';

/**
 * TECHNISCHER Einstieg (PW-001/PW-004): ungestylte Shell, die nur beweist, dass
 * Katalog -> Prozess -> Workflow -> Renderer über AppApi zusammenspielen.
 * Phase 2 (PW-008/PW-009) ersetzt sie vollständig durch das echte UI. Nur textContent, kein innerHTML.
 */
export function mountShell(root: HTMLElement, app: AppApi): () => void {
  const renderer = createOutlineRenderer();
  let handle: RendererHandle | null = null;
  let boundWorkflow: WorkflowController | null = null;
  let offWorkflow: (() => void) | null = null;

  root.replaceChildren();
  const h1 = el('h1', 'Prozesswerk (technischer Einstieg)');
  const status = el('p');
  status.setAttribute('role', 'status');
  const list = el('ul');
  list.setAttribute('aria-label', 'Prozesse');
  const controls = el('div');
  controls.hidden = true;
  const stage = el('div');
  const info = el('p');
  info.setAttribute('aria-live', 'polite');
  root.append(h1, status, list, controls, info, stage);

  const btn = (label: string, onClick: () => void): HTMLButtonElement => {
    const b = el('button', label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  };

  function renderWorkflow(wf: WorkflowController): void {
    const v = wf.view;
    info.textContent = `Schritt ${v.stepIndex + 1}/${v.stepCount}: ${v.currentNode.title} – ${v.currentNode.description} [${v.status}]`;
    controls.replaceChildren(
      btn('Zurück', () => void wf.back()),
      btn('Weiter', () => void wf.next()),
      btn('Reset', () => void wf.reset()),
      btn('Übersicht', () => app.clearSelection()),
    );
    controls.querySelectorAll('button')[0]!.disabled = !v.canBack;
    controls.querySelectorAll('button')[1]!.disabled = !v.canNext;
    if (v.status === 'awaiting-decision') {
      for (const edge of v.choices) controls.append(btn(`→ ${edge.label ?? edge.to}`, () => void wf.choose(edge.id)));
    }
    handle?.update(v, wf.lastTransition);
  }

  function render(s: Readonly<AppState>): void {
    root.lang = s.locale;
    document.documentElement.dataset.theme = s.theme;
    status.textContent = s.error ? `Fehler (${s.error.code}): ${s.error.message}` : s.status === 'booting' ? 'Lädt …' : `${s.catalog.length} Prozess(e) im Katalog.`;
    list.replaceChildren(
      ...s.catalog.map((c) => {
        const li = el('li');
        li.append(btn(`${c.name} – ${c.summary}`, () => void app.selectProcess(c.processId)));
        return li;
      }),
    );
    list.hidden = s.processId !== null;

    const wf = app.getWorkflow();
    if (wf !== boundWorkflow) {
      offWorkflow?.();
      handle?.destroy();
      handle = null;
      boundWorkflow = wf;
      if (wf) {
        handle = renderer.mount(stage, wf.definition, {
          reducedMotion: s.reducedMotion,
          callbacks: { onNodeActivate: (id) => { const i = wf.view.pathNodeIds.lastIndexOf(id); if (i >= 0) wf.goToStep(i); } },
        });
        offWorkflow = wf.subscribe(() => renderWorkflow(wf));
        renderWorkflow(wf);
      } else {
        offWorkflow = null;
        info.textContent = '';
      }
    }
    controls.hidden = wf === null;
  }

  const off = app.subscribe(render);
  render(app.getState());
  return () => {
    off();
    offWorkflow?.();
    handle?.destroy();
    root.replaceChildren();
  };
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  return e;
}
