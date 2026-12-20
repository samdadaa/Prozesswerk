import type { WorkflowController } from '../../workflows/controller.ts';
import type { WorkflowEvent } from '../../workflows/types.ts';
import { graphRenderer } from '../../visualization/graph.ts';
import { playback } from '../../animation/playback.ts';
import { button, el, icon } from '../components/dom.ts';
import type { LinkTarget } from '../../core/knowledge/inline.ts';
import { createKnowledgePanel } from '../../knowledge/panel.ts';
import { stepNumbers } from '../../workflows/numbering.ts';

export interface WorkspaceHost {
  /** Wechselt zu einem anderen Prozess (und optional Schritt). */
  openProcess(processId: string, stepId?: string): void;
}

export function workspace(root: HTMLElement, wf: WorkflowController, reducedMotion: boolean, host: WorkspaceHost = { openProcess() {} }) {
  const main = el('div', 'main');
  const panel = el('aside', 'details');
  const stage = el('section', 'stage');
  const bar = el('div', 'transport');
  const live = el('div', 'sr');
  live.setAttribute('role', 'status');
  main.append(stage, bar, panel, live);
  const player = playback(wf);
  const numbers = stepNumbers(wf.definition);
  const total = wf.definition.nodes.length;
  /**
   * Wiedergabefortschritt: Schritte, die sequenziell (Abspielen/Weiter) verlassen wurden. Getrennt vom ausgewählten
   * Schritt (`wf.view.currentNode`): direktes Auswählen markiert nichts als abgespielt.
   */
  const played = new Set<string>();
  let selecting = false;
  /** Gezielt angeklickter Schritt (nur Darstellung); unabhängig von Wiedergabe und Layout. */
  let selected: string | null = null;
  /** Sequenzielle Bedienung (Weiter, Zurück, Zweig wählen): hält die Wiedergabe an. */
  function manual(action: () => void) {
    player.pause();
    action();
  }
  /** Direkte Auswahl eines Schrittes: hält die Wiedergabe an, springt sofort, ändert den Fortschritt nicht. */
  function select(id: string, action: () => void) {
    player.pause();
    selecting = true;
    selected = id;
    try { action(); } finally { selecting = false; }
    if (wf.view.currentNode.id !== id) { selected = null; paint(); }
  }
  function paint() { graph.update(wf.view, wf.lastTransition, { played, selected }); }
  function track(event?: WorkflowEvent) {
    const t = event?.transition;
    if (!t) return;
    if (!selecting) selected = null; // jede Bewegung außerhalb gezielter Auswahl entfernt die Markierung
    if (t.kind === 'reset') played.clear();
    else if (t.kind === 'back') played.delete(t.toNodeId);
    else if (t.kind === 'forward' && !selecting) {
      if (t.fromNodeId) played.add(t.fromNodeId);
      if (wf.view.status === 'completed') played.add(t.toNodeId); // Ende erreicht: letzter Schritt ebenfalls abgespielt
    }
  }
  function navigate(target: LinkTarget) {
    player.pause();
    if (target.type === 'external') return;
    if (target.type === 'step') { const id = target.stepId; select(id, () => wf.goToNode(id)); }
    else if (target.processId === wf.definition.id) {
      if (target.stepId) { const id = target.stepId; select(id, () => wf.goToNode(id)); }
    } else host.openProcess(target.processId, target.stepId);
  }
  const knowledge = createKnowledgePanel(root, {
    navigate,
    onOpen: () => player.pause(),
    speed: () => Number(speed.value) || 1,
    reducedMotion,
  });
  const graph = graphRenderer.mount(stage, wf.definition, {
    reducedMotion,
    callbacks: {
      onNodeActivate: id => select(id, () => {
        // An einer Entscheidung wird die direkt folgende Option gewählt, sonst per Pfad zum Schritt gesprungen.
        const view = wf.view;
        const edge = view.choices.length > 1 ? view.choices.find(e => e.to === id) : undefined;
        if (edge) wf.choose(edge.id);
        else wf.goToNode(id);
      }),
      onEdgeChoose: id => manual(() => wf.choose(id)),
    },
  });
  const reset = button('Neu starten', () => { player.stop(); wf.reset(); }, 'reset');
  const back = button('Zurück', () => manual(() => wf.back()), 'left');
  const next = button('Weiter', () => manual(() => wf.next()), 'right');
  const play = button('Abspielen', () => {
    if (player.state === 'playing') {
      player.pause();
      graph.cancelMotion();
    } else player.play();
  }, 'play');
  play.className = 'primary';
  const speed = el('select');
  speed.setAttribute('aria-label', 'Geschwindigkeit');
  for (const factor of [.5, 1, 1.5, 2]) {
    speed.add(new Option(factor.toLocaleString('de') + '×', String(factor), false, factor === 1));
  }
  speed.onchange = () => {
    player.setSpeed(Number(speed.value));
    graph.setSpeed(Number(speed.value));
  };
  back.setAttribute('aria-keyshortcuts', 'Shift+ArrowLeft');
  next.setAttribute('aria-keyshortcuts', 'Shift+ArrowRight');
  const progress = el('div', 'progress');
  progress.setAttribute('role', 'progressbar');
  progress.setAttribute('aria-valuemin', '0');
  progress.setAttribute('aria-valuemax', String(total));
  progress.setAttribute('aria-label', 'Wiedergabefortschritt');
  const fill = el('span', 'progress-fill');
  const mark = el('span', 'progress-mark');
  const count = el('span', 'progress-text');
  progress.append(fill, mark);
  const meter = el('div', 'meter');
  meter.append(progress, count);
  bar.append(reset, back, play, next, meter, speed, knowledge.toggleButton);
  // Tastatur: Umschalt+Pfeil = Zurück/Weiter, Leertaste (außerhalb von Bedienelementen) = Abspielen/Pause.
  main.addEventListener('keydown', e => {
    const target = e.target as HTMLElement;
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || target.closest('input,select,textarea,summary,a,[contenteditable]')) return;
    if (e.shiftKey && e.key === 'ArrowRight' && !next.disabled) manual(() => wf.next());
    else if (e.shiftKey && e.key === 'ArrowLeft' && !back.disabled) manual(() => wf.back());
    else if (e.key === ' ' && !e.shiftKey && !target.closest('button') && !play.disabled) play.click();
    else return;
    e.preventDefault();
  });
  root.replaceChildren(...[main, ...knowledge.elements]);
  const offPlayer = player.subscribe(state => {
    const playing = state === 'playing';
    if (playing && selected) { selected = null; paint(); } // Fortsetzen entfernt die manuelle Markierung
    play.title = playing ? 'Pause' : 'Abspielen';
    play.setAttribute('aria-label', play.title);
    play.replaceChildren(icon(playing ? 'pause' : 'play'));
  });

  function render() {
    const view = wf.view;
    const node = view.currentNode;
    const focused = document.activeElement;
    const moveFocus = panel.contains(focused) || stage.contains(focused) && focused instanceof HTMLButtonElement;
    const number = numbers.get(node.id) ?? view.stepIndex + 1;
    const step = 'Schritt ' + number;
    live.textContent = step + ' · ' + node.title + '. ' + node.description;
    next.disabled = play.disabled = !view.canNext;
    back.disabled = !view.canBack;
    paint();
    knowledge.setStep(node, number, view.processId + ':' + node.id);
    const done = Math.min(total, played.size);
    progress.setAttribute('aria-valuenow', String(done));
    progress.setAttribute('aria-valuetext', done + ' von ' + total + ' Schritten abgespielt, Schritt ' + number + ' ausgewählt');
    fill.style.width = (done / total * 100) + '%';
    mark.style.left = ((number - .5) / total * 100) + '%';
    count.textContent = number + ' / ' + total;
    const heading = el('h2', '', node.title);
    const intro = el('div','intro');
    intro.append(el('div', 'eyebrow', step + (view.status === 'completed' ? ' · Ende' : '')), heading, el('p', '', node.description));
    const extra = el('div','extra');
    panel.replaceChildren(intro);
    const choices = el('div','choices');
    if (view.choices.length > 1) {
      const preset = wf.definition.scenarios?.find(s => s.id === view.scenarioId)?.decisions[node.id];
      for (const e of view.choices) {
        const name = e.label ?? e.to;
        const b = button(name, () => manual(() => wf.choose(e.id)));
        b.removeAttribute('title');
        b.className = 'choice';
        const copy = el('span', '', name);
        if (e.condition && e.condition !== name) copy.append(el('small', '', e.condition));
        if (preset === e.id) copy.append(el('small', '', 'Szenariovorgabe'));
        b.removeAttribute('aria-label');
        b.replaceChildren(copy, icon('arrow'));
        choices.append(b);
      }
    }
    if (choices.childElementCount) panel.append(choices);
    const meta = el('dl');
    for (const [label, value] of [['Rolle', node.actor], ['BC-Seite', node.bcPage], ['Beleg', node.document]]) {
      if (value) meta.append(el('dt', '', label), el('dd', '', value));
    }
    if (meta.childElementCount) panel.append(meta);
    function group(title: string, lines?: string[]) {
      if (lines?.length) extra.append(el('h3', '', title), ...lines.map(text => el('p', 'note', text)));
    }
    group('Auswirkung', node.effects?.map(effect => effect.text));
    group('Voraussetzungen', node.prerequisites);
    group('Hinweis', node.notes);
    if (extra.childElementCount) panel.append(extra);
    panel.scrollTop = 0;
    if (moveFocus || (focused instanceof HTMLButtonElement && focused.disabled)) {
      const target = panel.querySelector('button') ?? (view.canNext ? next : reset);
      target.focus();
    }
  }
  const off = wf.subscribe(event => { track(event); render(); });
  render();
  return {
    setReducedMotion(value: boolean) { graph.setReducedMotion(value); knowledge.setReducedMotion(value); },
    destroy() { knowledge.destroy(); off(); offPlayer(); player.stop(); graph.destroy(); },
  };
}
