import type { LinkTarget } from '../core/knowledge/inline.ts';
import type { ProcessNode } from '../core/types/process.ts';
import { button, el, icon } from '../ui/components/dom.ts';
import { buildArticle, prepare } from './article.ts';
import { createSequencer, type Sequencer } from './sequencer.ts';
import { DEFAULT_WIDTH, MAX_WIDTH, MIN_WIDTH, clampWidth, loadSettings, saveSettings, type Side } from './settings.ts';

export interface KnowledgePanelOptions {
  /** Interne Verknüpfung (Schritt oder Prozess). */
  navigate(target: LinkTarget): void;
  /** Wird beim Öffnen aufgerufen (z. B. um die Prozesswiedergabe zu pausieren). */
  onOpen(): void;
  /** Tempofaktor der Prozesswiedergabe, auch für den Aufbau genutzt. */
  speed(): number;
  reducedMotion: boolean;
}

export interface KnowledgePanel {
  /** Container der Bereiche: [Panel, Trenner] – vom Workspace in `.work` eingefügt. */
  elements: HTMLElement[];
  toggleButton: HTMLButtonElement;
  /** `key` identifiziert den Inhalt eindeutig (Prozess + Schritt); gleicher Schlüssel = kein Neuaufbau. */
  setStep(node: ProcessNode, stepNumber: number, key?: string): void;
  setReducedMotion(value: boolean): void;
  isOpen(): boolean;
  destroy(): void;
}

/**
 * Optionaler Wissensbereich: links/rechts, in der Breite veränderbar, ein-/ausblendbar,
 * eigener Scrollbereich. Zeigt den Artikel zum aktuellen Schritt (oder die Kurzinfo).
 */
/** Schlüssel bereits vollständig angezeigter Artikel (gilt für die Dauer der Seite, über Prozesswechsel hinweg). */
const readKeys = new Set<string>();

export function createKnowledgePanel(host: HTMLElement, opts: KnowledgePanelOptions): KnowledgePanel {
  /** Immer aktuelle Einstellungen (saveSettings ersetzt das Objekt). */
  const cfg = () => loadSettings();
  let reduced = opts.reducedMotion;
  let node: ProcessNode | undefined;
  let step = 1;
  let nodeKey = '';
  /** Schlüssel des aktuell aufgebauten Artikels; verhindert Neuaufbau bei unverändertem Schritt. */
  let renderedKey: string | undefined;
  let sequencer: Sequencer | undefined;
  let offSequencer: (() => void) | undefined;
  let follow = true;
  let articleEl: HTMLElement | undefined;
  const skipAll = () => {
    follow = false; // Überspringen: Leseposition nicht verändern
    articleEl?.classList.add('kw-static'); // Rest ohne Animation zeigen
    sequencer?.skip();
  };

  const aside = el('aside', 'knowledge');
  aside.id = 'kw-panel';
  aside.setAttribute('aria-label', 'Wissensbereich');
  const bar = el('div', 'kw-bar');
  const barText = el('div', 'kw-bar-text');
  const barEyebrow = el('span', 'kw-bar-eyebrow', 'Wissen');
  const barTitle = el('strong', 'kw-bar-title');
  barText.append(barEyebrow, barTitle);
  const tools = el('div', 'kw-tools');
  const body = el('div', 'kw-body');
  body.tabIndex = -1;
  const resizer = el('div', 'kw-resizer');
  resizer.id = 'kw-resizer';
  resizer.tabIndex = 0;
  resizer.setAttribute('role', 'separator');
  resizer.setAttribute('aria-orientation', 'vertical');
  resizer.setAttribute('aria-label', 'Breite des Wissensbereichs ändern');
  resizer.setAttribute('aria-controls', aside.id);

  const toggle = el('button', 'kw-toggle');
  toggle.type = 'button';
  toggle.setAttribute('aria-controls', aside.id);
  toggle.append(icon('book'), el('span', '', 'Wissen'));

  const pause = button('Aufbau pausieren', () => (sequencer?.state === 'paused' ? sequencer.resume() : sequencer?.pause()), 'pause');
  const skip = button('Aufbau überspringen', () => skipAll(), 'skip');
  skip.classList.add('kw-skip');
  skip.append(el('span', '', 'Alles anzeigen'));
  const anim = button('Animation', () => {
    saveSettings({ animate: !cfg().animate });
    syncAnim();
    renderedKey = undefined;
    render();
  }, 'spark');
  anim.classList.add('kw-anim');
  const swap = button('Seite wechseln', () => {
    saveSettings({ side: cfg().side === 'right' ? 'left' : 'right' });
    applyLayout();
  }, 'swap');
  const close = button('Wissensbereich schließen', () => setOpen(false), 'close');
  tools.append(pause, skip, anim, swap, close);
  bar.append(barText, tools);
  aside.append(bar, body);

  const animated = () => cfg().animate && !reduced;

  function syncAnim() {
    anim.setAttribute('aria-pressed', String(cfg().animate));
    anim.title = reduced ? 'Animation aus (reduzierte Bewegung ist eingestellt)' : cfg().animate ? 'Animierten Aufbau ausschalten' : 'Animierten Aufbau einschalten';
    anim.setAttribute('aria-label', anim.title);
    anim.disabled = reduced;
  }
  function syncSequencer(state: Sequencer['state']) {
    const building = state === 'running' || state === 'paused';
    pause.hidden = skip.hidden = !building;
    const paused = state === 'paused';
    pause.title = paused ? 'Aufbau fortsetzen' : 'Aufbau pausieren';
    pause.setAttribute('aria-label', pause.title);
    pause.replaceChildren(icon(paused ? 'play' : 'pause'));
  }

  function maxWidth(): number {
    return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, host.clientWidth - 420));
  }
  function applyLayout() {
    const open = cfg().open;
    host.dataset.kw = open ? 'open' : 'closed';
    host.dataset.side = cfg().side;
    aside.hidden = resizer.hidden = !open;
    const width = clampWidth(cfg().width, maxWidth());
    host.style.setProperty('--kw-width', width + 'px');
    resizer.setAttribute('aria-valuemin', String(MIN_WIDTH));
    resizer.setAttribute('aria-valuemax', String(maxWidth()));
    resizer.setAttribute('aria-valuenow', String(width));
    toggle.setAttribute('aria-expanded', String(open));
    toggle.title = open ? 'Wissensbereich schließen' : 'Wissensbereich öffnen';
    swap.title = cfg().side === 'right' ? 'Wissensbereich nach links verschieben' : 'Wissensbereich nach rechts verschieben';
    swap.setAttribute('aria-label', swap.title);
  }

  function setOpen(open: boolean) {
    if (open === cfg().open) return;
    saveSettings({ open });
    // Beim Öffnen zum Lesen: Wiedergabe anhalten
    if (open) opts.onOpen();
    applyLayout();
    if (open) {
      render();
      (body.querySelector<HTMLElement>('.kw-h2') ?? body).focus({ preventScroll: true });
    } else {
      sequencer?.destroy();
      sequencer = undefined;
      renderedKey = undefined;
      toggle.focus({ preventScroll: true });
    }
  }
  toggle.onclick = () => setOpen(!cfg().open);
  aside.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      setOpen(false);
    }
  });

  // Nutzer scrollt selbst: automatisches Mitscrollen beim Aufbau beenden
  for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const) body.addEventListener(type, () => { follow = false; }, { passive: true });

  function render() {
    if (!node || !cfg().open) return;
    // Vorherigen Aufbau zuerst vollständig beenden (Timer, Listener), dann neu beginnen.
    offSequencer?.();
    sequencer?.destroy();
    sequencer = undefined;
    const key = nodeKey;
    renderedKey = key;
    const built = buildArticle(node, 'Schritt ' + step, {
      navigate: opts.navigate,
      revealAll: () => skipAll(),
    });
    barEyebrow.textContent = 'Wissen · Schritt ' + step + (built.fallback ? ' · Kurzinfo' : '');
    barTitle.textContent = node.title;
    articleEl = built.element;
    body.replaceChildren(built.element);
    body.scrollTo({ top: 0, behavior: 'instant' });
    // Bereits vollständig angezeigte Inhalte erscheinen bei erneuter Auswahl sofort.
    const instant = !animated() || readKeys.has(key);
    follow = !instant; // Sofortanzeige: nie mitscrollen, der Anfang bleibt sichtbar
    built.element.classList.toggle('kw-static', instant);
    if (!instant) prepare(built);
    // Mitscrollen: neu eingeblendete Einheit in den sichtbaren Bereich holen
    const units = built.units.map((u) => ({
      duration: u.duration,
      show() {
        u.show();
        if (!follow) return;
        const over = u.el.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom;
        if (over > 0) body.scrollBy({ top: over + 16, behavior: 'smooth' });
      },
    }));
    const current = createSequencer(units, opts.speed);
    sequencer = current;
    offSequencer = current.subscribe((state) => {
      syncSequencer(state);
      if (state === 'done') readKeys.add(key);
    });
    current.start(instant);
    if (instant) body.scrollTo({ top: 0, behavior: 'instant' });
    syncSequencer(sequencer.state);
  }

  // --- Breite ändern (Zeiger und Tastatur) ---
  function setWidth(w: number) {
    saveSettings({ width: clampWidth(w, maxWidth()) });
    applyLayout();
  }
  resizer.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    resizer.setPointerCapture(e.pointerId);
    const startX = e.clientX;
    const startW = clampWidth(cfg().width, maxWidth());
    resizer.classList.add('dragging');
    resizer.onpointermove = (m) => setWidth(startW + (cfg().side === 'right' ? startX - m.clientX : m.clientX - startX));
    const stop = () => {
      resizer.onpointermove = null;
      resizer.classList.remove('dragging');
    };
    resizer.onpointerup = resizer.onpointercancel = stop;
  });
  resizer.addEventListener('keydown', (e) => {
    const sign = cfg().side === 'right' ? -1 : 1; // ArrowLeft verbreitert rechts liegenden Bereich
    const w = clampWidth(cfg().width, maxWidth());
    if (e.key === 'ArrowLeft') setWidth(w + sign * 24);
    else if (e.key === 'ArrowRight') setWidth(w - sign * 24);
    else if (e.key === 'Home') setWidth(MIN_WIDTH);
    else if (e.key === 'End') setWidth(maxWidth());
    else return;
    e.preventDefault();
  });
  resizer.addEventListener('dblclick', () => setWidth(DEFAULT_WIDTH));
  const observer = new ResizeObserver(applyLayout);
  observer.observe(host);

  syncAnim();
  syncSequencer('idle');
  applyLayout();

  return {
    elements: [aside, resizer],
    toggleButton: toggle,
    setStep(n, number, key = n.id) {
      node = n;
      step = number;
      nodeKey = key;
      if (key !== renderedKey || !cfg().open) render();
    },
    setReducedMotion(value) {
      if (value === reduced) return;
      reduced = value;
      syncAnim();
      renderedKey = undefined;
      render();
    },
    isOpen: () => cfg().open,
    destroy() {
      observer.disconnect();
      sequencer?.destroy();
      offSequencer?.();
    },
  };
}
export type { Side };
