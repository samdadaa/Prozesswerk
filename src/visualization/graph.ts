import type { WorkflowRenderer, RendererHandle } from './types.ts';
import { button, el, icon, svg } from '../ui/components/dom.ts';
import { flow } from '../animation/flow.ts';
import { layout } from './layout.ts';
import { illustration, palette } from './objects.ts';
import { motif, cargo } from './story.ts';
import { stepNumbers } from '../workflows/numbering.ts';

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
        label.removeAttribute('title'); // sichtbarer Text genügt
        board.append(label);
        labels.set(e.id, label);
      }
    }
    const objects = new Map(def.nodes.map(n=>[n.id,motif(def,n)]));
    const transfers = new Map(def.edges.map(e=>[e.id,cargo(objects.get(e.from)!,objects.get(e.to)!)]));
    for (const [id,kind] of transfers) routes.get(id)!.dataset.cargo=kind;
    const numbers = stepNumbers(def);
    const nodes = def.nodes.map(n => {
      // Jeder Schritt ist jederzeit auswählbar; sichtbarer Text ersetzt Tooltip.
      const node = el('button', 'node ' + n.type);
      node.type = 'button';
      node.onclick = () => options.callbacks.onNodeActivate?.(n.id);
      node.dataset.nodeId = n.id;
      const scene = el('span','scene');
      const object = objects.get(n.id)!;
      node.dataset.object = object;
      const num = el('span', 'num', String(numbers.get(n.id)));
      num.setAttribute('aria-hidden', 'true');
      scene.append(illustration(object), icon('check'), num);
      const caption = el('span','caption');
      caption.append(el('strong','',n.title));

      node.replaceChildren(scene,caption);
      board.append(node);
      return { node, id: n.id, title: n.title, number: numbers.get(n.id)! };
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
    /** Liegt der Schritt samt Beschriftung vollständig im sichtbaren Ausschnitt? */
    function isVisible(id: string) {
      const node = nodes.find(n => n.id === id)?.node;
      if (!node) return false;
      const view = viewport.getBoundingClientRect();
      const r = node.getBoundingClientRect();
      const m = 8;
      return r.left >= view.left + m && r.right <= view.right - m && r.top >= view.top + m && r.bottom + 56 * scale <= view.bottom - m;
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
    let lastW = 0, lastH = 0;
    /**
     * Layout/Zoom nur bei tatsächlicher Größenänderung des Arbeitsbereichs (Border-Box, unabhängig von Scrollleisten)
     * oder explizit (`force`: Benutzeraktion). Schrittwechsel, Status und Inhalte lösen das nie aus.
     */
    function resize(force = false) {
      const vw = viewport.offsetWidth, vh = viewport.offsetHeight;
      if (!vw || !vh) return;
      if (!force && vw === lastW && vh === lastH) return;
      lastW = vw; lastH = vh;
      const compact = vw < 735;
      const aspect = vw/vh;
      if (compact !== model.compact || (!compact && aspect!==lastAspect)) {
        lastAspect = aspect;
        animation.cancel();
        model = layout(def, compact, aspect);
        position();
      }
      const w = vw / model.width;
      if (mode === 'fit') zoom(Math.min(w, vh / model.height, 1), mode);
      else if (mode === 'auto') {
        const h = vh / model.height;
        zoom(compact ? Math.min(1.13,Math.max(.82,w)) : Math.min(1.35,Math.max(.75,Math.min(w,h))), mode);
      }
      else center();
    }
    tools.append(button('Verkleinern', () => zoom(Math.max(.2, scale - .15)), 'minus'), ratio,
      button('Vergrößern', () => zoom(Math.min(2, scale + .15)), 'plus'),
      button('Gesamten Prozess anzeigen', () => { mode = 'fit'; resize(true); }, 'fit'));
    container.append(viewport, tools);
    // Größenänderungen (Panel öffnen/ziehen, Fenster) pro Frame bündeln
    let frameRequest = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frameRequest);
      frameRequest = requestAnimationFrame(() => resize());
    });
    observer.observe(viewport);
    viewport.onpointerdown = e => {
      if (e.pointerType !== 'mouse' || e.button || (e.target as Element).closest('button:enabled')) return;
      viewport.setPointerCapture(e.pointerId);
      const x = e.clientX + viewport.scrollLeft, y = e.clientY + viewport.scrollTop;
      viewport.onpointermove = move => viewport.scrollTo(x - move.clientX, y - move.clientY);
    };
    // Tastatur: Pfeile/Pos1/Ende bewegen den Fokus zwischen den Schritten, Enter/Leertaste wählt aus.
    board.addEventListener('keydown', e => {
      const at = nodes.findIndex(n => n.node === document.activeElement);
      if (at < 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const to = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? at + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? at - 1
        : e.key === 'Home' ? 0 : e.key === 'End' ? nodes.length - 1 : -1;
      if (to < 0) return;
      e.preventDefault();
      nodes[Math.min(nodes.length - 1, Math.max(0, to))]!.node.focus();
    });
    viewport.onlostpointercapture = () => { viewport.onpointermove = null; };

    return {
      update(view, transition, progress) {
        active = view.currentNode.id;
        // Ausgewählter Schritt (aria-current) und Wiedergabefortschritt (done) sind getrennt.
        const played = progress?.played ?? new Set(view.pathNodeIds.filter(id => id !== active));
        for (const { id, node, title, number } of nodes) {
          const done = played.has(id);
          const choice = view.choices.length>1 ? view.choices.find(e=>e.to===id) : undefined;
          node.classList.toggle('available',!!choice);
          node.classList.toggle('done', done);
          // Blaue Auswahl nur nach gezieltem Anklicken; aria-current markiert immer den aktuellen Schritt.
          node.classList.toggle('selected', id === progress?.selected);
          if (id === active) node.setAttribute('aria-current', 'step');
          else node.removeAttribute('aria-current');
          node.setAttribute('aria-label', 'Schritt ' + number + ': ' + title + (id === progress?.selected ? ', ausgewählt' : id === active ? ', aktuell' : '') + (done ? ', abgespielt' : '') + (choice?.label ? ', Option ' + choice.label : ''));
        }
        for (const [id, route] of routes) {
          route.classList.toggle('taken', view.takenEdgeIds.includes(id));
          const label = labels.get(id);
          if (label) {
            label.disabled = !view.choices.some(e => e.id === id);
            label.classList.toggle('taken', view.takenEdgeIds.includes(id));
          }
        }
        // Direkte Auswahl: nur scrollen, wenn der Schritt nicht ohnehin vollständig sichtbar ist.
        // Position bleibt stabil: nur scrollen, wenn der aktive Schritt nicht ohnehin vollständig sichtbar ist.
        if (transition?.kind === 'init' || !isVisible(active)) center(transition?.kind === 'forward');
        if (transition) void animation.animate(transition, view);
      },
      resize: () => resize(true),
      setSpeed: animation.setSpeed,
      cancelMotion() {
        animation.cancel();
        center();
      },
      setReducedMotion(value) {
        reduced = value;
        animation.setReducedMotion(value);
      },
      destroy() { cancelAnimationFrame(frameRequest); observer.disconnect(); animation.destroy(); container.replaceChildren(); },
    };
  },
} satisfies WorkflowRenderer;

