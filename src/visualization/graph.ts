import type { WorkflowRenderer, RendererHandle } from './types.ts';
import { button, el, icon, svg } from '../ui/components/dom.ts';
import { flow } from '../animation/flow.ts';
import { layout } from './layout.ts';
import { illustration, palette } from './objects.ts';
import { motif, cargo } from './story.ts';

interface GraphHandle extends RendererHandle {
  setSpeed(speed: number): void;
  cancelMotion(): void;
}

export const graphRenderer = {
  id: 'flow',
  mount(container, def, options): GraphHandle {
    let model = layout(def);
    const viewport = el('div', 'viewport');
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'region');
    viewport.setAttribute('aria-label', 'Prozessdiagramm, mit Pfeiltasten verschieben');
    const frame = el('div', 'frame');
    const board = el('div', 'board');
    board.style.height = model.height + 'px';
    const lines = svg('svg', { class:'routes', 'aria-hidden': 'true' });
    const arrow = svg('marker', { id: 'pw-arrow', markerWidth: '8', markerHeight: '10', refX: '2', refY: '5', orient: 'auto', markerUnits: 'userSpaceOnUse' });
    arrow.append(svg('path', { d: 'M0 0L8 5L0 10Z', fill: 'currentColor' }));
    lines.append(palette(),arrow);
    board.append(lines);
    const routes = new Map<string, SVGPathElement>();
    const labels = new Map<string, HTMLButtonElement>();
    for (const e of def.edges) {
      const path = svg('path', { class: 'edge', 'marker-end': 'url(#pw-arrow)' });
      routes.set(e.id, path);
      lines.append(path);
      if (e.label) {
        const label = button(e.label, () => options.callbacks.onEdgeChoose?.(e.id));
        label.className = 'branch';
        board.append(label);
        labels.set(e.id, label);
      }
    }
    const objects = new Map(def.nodes.map(n=>[n.id,motif(def,n)]));
    const transfers = new Map(def.edges.map(e=>[e.id,cargo(objects.get(e.from)!,objects.get(e.to)!)]));
    for (const [id,kind] of transfers) routes.get(id)!.dataset.cargo=kind;
    const nodes = def.nodes.map(n => {
      const node = button(n.title, () => {
        if (node.dataset.choice) options.callbacks.onEdgeChoose?.(node.dataset.choice);
        else options.callbacks.onNodeActivate?.(n.id);
      });
      node.className = 'node ' + n.type;
      node.dataset.nodeId = n.id;
      const scene = el('span','scene');
      const object = objects.get(n.id)!;
      node.dataset.object = object;
      scene.append(illustration(object), icon('check'));
      const caption = el('span','caption');
      caption.append(el('strong','',n.title));

      node.replaceChildren(scene,caption);
      board.append(node);
      return { node, id: n.id };
    });
    const packet = el('span', 'packet');
    packet.hidden = true;
    packet.setAttribute('aria-hidden','true');
    board.append(packet);
    const animation = flow(packet, routes, board, transfers);
    animation.setReducedMotion(options.reducedMotion);
    function position() {
      const { width, height, compact, points, paths } = model;
      board.style.height = height + 'px';
      lines.setAttribute('height', String(height));
      board.style.width = width + 'px';
      board.classList.toggle('compact', compact);
      board.classList.toggle('multi',model.lanes>2);
      lines.setAttribute('width', String(width));
      for (const { id, node } of nodes) {
        const p = points.get(id)!;
        node.dataset.side = p.side;
        node.style.left = p.x + 'px';
        node.style.top = p.y + 'px';
      }
      for (const e of def.edges) {
        routes.get(e.id)!.setAttribute('d', paths.get(e.id)!);
        const label = labels.get(e.id);
        if (!label) continue;
        const p = model.labels.get(e.id)!;
        label.style.left = p.x + 'px';
        label.style.top = p.y + 'px';
      }
    }
    position();
    frame.append(board);
    viewport.append(frame);
    const tools = el('div', 'tools');
    const ratio = button('Aktiven Schritt zentrieren', () => zoom(1));
    let active = def.startNodeId;
    let scale = 1;
    let mode: 'auto' | 'fit' | 'manual' = 'auto';
    let reduced = options.reducedMotion;
    function center(follow = false) {
      const p = model.points.get(active)!;
      const fork = def.edges.some(e=>e.from===active && e.label);
      const left = (p.x + (fork && !model.compact ? 90 : 0)) * scale - viewport.clientWidth / 2;
      const top = p.y * scale - viewport.clientHeight * (model.compact ? (fork ? .20 : .39) : .5);
      viewport.scrollTo({left,top,behavior:follow && !reduced ? 'smooth' : 'instant'});
    }
    function zoom(value: number, sizing: typeof mode = 'manual') {
      mode = sizing;
      scale = value;
      frame.style.width = model.width * scale + 'px';
      frame.style.height = model.height * scale + 'px';
      board.style.transform = 'scale(' + scale + ')';
      ratio.textContent = Math.round(scale * 100) + '%';
      center();
    }
    let lastAspect = 0;
    function resize() {
      if (!viewport.clientWidth || !viewport.clientHeight) return;
      const compact = viewport.clientWidth < 735;
      const aspect = viewport.clientWidth/viewport.clientHeight;
      if (compact !== model.compact || (!compact && aspect!==lastAspect)) {
        lastAspect = aspect;
        animation.cancel();
        model = layout(def, compact, aspect);
        position();
      }
      const w = viewport.clientWidth / model.width;
      if (mode === 'fit') zoom(Math.min(w, viewport.clientHeight / model.height, 1), mode);
      else if (mode === 'auto') {
        const h = viewport.clientHeight / model.height;
        zoom(compact ? Math.min(1.13,Math.max(.82,w)) : Math.min(1.35,Math.max(.75,Math.min(w,h))), mode);
      }
      else center();
    }
    tools.append(button('Verkleinern', () => zoom(Math.max(.2, scale - .15)), 'minus'), ratio,
      button('Vergrößern', () => zoom(Math.min(2, scale + .15)), 'plus'),
      button('Gesamten Prozess anzeigen', () => { mode = 'fit'; resize(); }, 'fit'));
    container.append(viewport, tools);
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    viewport.onpointerdown = e => {
      if (e.pointerType !== 'mouse' || e.button || (e.target as Element).closest('button:enabled')) return;
      viewport.setPointerCapture(e.pointerId);
      const x = e.clientX + viewport.scrollLeft, y = e.clientY + viewport.scrollTop;
      viewport.onpointermove = move => viewport.scrollTo(x - move.clientX, y - move.clientY);
    };
    viewport.onlostpointercapture = () => { viewport.onpointermove = null; };

    return {
      update(view, transition) {
        active = view.currentNode.id;
        for (const { id, node } of nodes) {
          const done = id !== active && view.pathNodeIds.includes(id);
          const choice = view.choices.length>1 ? view.choices.find(e=>e.to===id) : undefined;
          node.dataset.choice = choice?.id ?? '';
          node.disabled = !done && !choice;
          node.classList.toggle('available',!!choice);
          node.classList.toggle('done', done);
          if (id === active) node.setAttribute('aria-current', 'step');
          else node.removeAttribute('aria-current');
          node.setAttribute('aria-label', node.title + (choice ? ', '+choice.label : done ? ', abgeschlossen, zurückspringen' : ''));
        }
        for (const [id, route] of routes) {
          route.classList.toggle('taken', view.takenEdgeIds.includes(id));
          const label = labels.get(id);
          if (label) {
            label.disabled = !view.choices.some(e => e.id === id);
            label.classList.toggle('taken', view.takenEdgeIds.includes(id));
          }
        }
        center(transition?.kind !== 'init');
        if (transition) void animation.animate(transition, view);
      },
      resize,
      setSpeed: animation.setSpeed,
      cancelMotion() {
        animation.cancel();
        center();
      },
      setReducedMotion(value) {
        reduced = value;
        animation.setReducedMotion(value);
      },
      destroy() { observer.disconnect(); animation.destroy(); container.replaceChildren(); },
    };
  },
} satisfies WorkflowRenderer;

