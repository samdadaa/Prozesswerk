import type { WorkflowController } from '../../workflows/controller.ts';
import { graphRenderer } from '../../visualization/graph.ts';
import { playback } from '../../animation/playback.ts';
import { button, el, icon } from '../components/dom.ts';
import type { LinkTarget } from '../../core/knowledge/inline.ts';
import { createKnowledgePanel } from '../../knowledge/panel.ts';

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
  function manual(action: () => void) {
    player.pause();
    action();
  }
  function navigate(target: LinkTarget) {
    player.pause();
    if (target.type === 'external') return;
    if (target.type === 'step') wf.goToNode(target.stepId);
    else if (target.processId === wf.definition.id) {
      if (target.stepId) wf.goToNode(target.stepId);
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
      onNodeActivate: id => manual(() => wf.goToStep(wf.view.pathNodeIds.lastIndexOf(id))),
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
  bar.append(reset, back, play, next, speed, knowledge.toggleButton);
  root.replaceChildren(...[main, ...knowledge.elements]);
  const offPlayer = player.subscribe(state => {
    const playing = state === 'playing';
    play.title = playing ? 'Pause' : 'Abspielen';
    play.setAttribute('aria-label', play.title);
    play.replaceChildren(icon(playing ? 'pause' : 'play'));
  });

  function render() {
    const view = wf.view;
    const node = view.currentNode;
    const focused = document.activeElement;
    const moveFocus = panel.contains(focused) || stage.contains(focused) && focused instanceof HTMLButtonElement;
    const step = 'Schritt ' + (view.stepIndex + 1);
    live.textContent = step + ' · ' + node.title + '. ' + node.description;
    next.disabled = play.disabled = !view.canNext;
    back.disabled = !view.canBack;
    graph.update(view, wf.lastTransition);
    knowledge.setStep(node, view.stepIndex + 1);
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
  const off = wf.subscribe(render);
  render();
  return {
    setReducedMotion(value: boolean) { graph.setReducedMotion(value); knowledge.setReducedMotion(value); },
    destroy() { knowledge.destroy(); off(); offPlayer(); player.stop(); graph.destroy(); },
  };
}
