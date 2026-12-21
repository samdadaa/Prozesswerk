import type { AppApi, AppState } from '../app/types.ts';
import { button, el, icon } from './components/dom.ts';
import { workspace } from './views/workspace.ts';
import logoUrl from '../assets/logo.png?inline';

/** Host-/Deployment-spezifische Optionen. Der Kern kennt kein Portfolio; die URL kommt aus der Build-Konfiguration. */
export interface ShellOptions {
  /** Dezenter Rücklink im Header (nur https-Ziele werden akzeptiert). */
  backLink?: { label: string; url: string };
}

function safeUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url, document.baseURI);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : undefined;
  } catch {
    return undefined;
  }
}

export function mountShell(root: HTMLElement, app: AppApi, options: ShellOptions = {}): () => void {
  root.classList.add('pw');
  const header = el('header');
  const brand = button('Prozessübersicht', () => app.clearSelection(), 'flow');
  brand.className = 'brand';
  const logo = el('img', 'logo');
  logo.src = logoUrl;
  logo.alt = '';
  logo.setAttribute('aria-hidden', 'true');
  brand.querySelector('.icon')?.replaceWith(logo);
  brand.append(el('strong', '', 'Prozesswerk'));
  const theme = button('Dunkles Design', () => app.setTheme(app.getState().theme === 'dark' ? 'light' : 'dark'), 'moon');
  const title = el('h1');
  title.tabIndex = -1;
  const overview = button('Übersicht', () => app.clearSelection(), 'left');
  const switcher = el('select', 'switcher');
  switcher.setAttribute('aria-label', 'Prozess wechseln');
  switcher.onchange = () => void app.selectProcess(switcher.value);
  const nav = el('nav');
  const full = button('Vollbild', async () => {
    if (document.fullscreenElement === root) await document.exitFullscreen();
    else if (root.classList.contains('expanded')) root.classList.remove('expanded');
    else {
      try { await root.requestFullscreen(); }
      catch { root.classList.add('expanded'); }
    }
    syncFull();
  }, 'expand');
  function syncFull() {
    const expanded = document.fullscreenElement === root || root.classList.contains('expanded');
    full.title = expanded ? 'Vollbild beenden' : 'Vollbild';
    full.setAttribute('aria-label',full.title);
  }
  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      root.classList.remove('expanded');
      syncFull();
    }
  }
  document.addEventListener('fullscreenchange',syncFull);
  document.addEventListener('keydown',escape);
  nav.append(overview, title, switcher, full);
  header.append(brand, nav);
  const backUrl = safeUrl(options.backLink?.url);
  if (options.backLink && backUrl) {
    const back = el('a', 'backlink');
    back.href = backUrl;
    back.rel = 'noopener';
    back.title = options.backLink.label;
    back.setAttribute('aria-label', options.backLink.label);
    back.append(el('span', '', options.backLink.label), icon('external'));
    header.append(back);
  }
  header.append(theme);
  const alert = el('div', 'error');
  alert.setAttribute('role', 'alert');
  const home = el('main', 'home');
  const body = el('div', 'catalog');
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Prozesse durchsuchen';
  search.setAttribute('aria-label', search.placeholder);
  const field = el('label', 'search');
  field.append(icon('search'), search);
  const filter = el('select');
  filter.setAttribute('aria-label', 'Modul');
  const filters = el('div', 'filters');
  filters.append(field, filter);
  const count = el('p', 'count');
  count.setAttribute('role', 'status');
  const list = el('div', 'list');
  body.append(el('div', 'eyebrow', 'Business Central'), el('h1', '', 'Prozesse entdecken'), filters, count, list);
  home.append(body);
  const work = el('main', 'work');
  root.replaceChildren(header, alert, home, work);

  let catalog: AppState['catalog'] | undefined;
  let bound = app.getWorkflow();
  let active: ReturnType<typeof workspace> | undefined;
  let last: HTMLButtonElement | undefined;
  function results() {
    const query = search.value.trim().toLowerCase();
    const matches = (catalog ?? []).filter(c => (!filter.value || c.category === filter.value) &&
      [c.name, c.category, c.summary, ...c.tags].join(' ').toLowerCase().includes(query));
    matches.sort((a,b) => Number(b.tags.includes('Einstieg')) - Number(a.tags.includes('Einstieg')));
    count.textContent = matches.length === 1 ? '1 Prozess' : matches.length + ' Prozesse';
    list.replaceChildren();
    if (!matches.length) list.append(el('p', '', 'Keine Treffer. Ändere den Suchbegriff oder das Modul.'));
    for (const c of matches) {
      const row = button(c.name, () => { last = row; void app.selectProcess(c.processId); });
      row.removeAttribute('aria-label');
      row.dataset.process = c.processId;
      const text = el('span', 'copy');
      text.append(el('strong', '', c.name), el('small', '', c.summary));
      const badge = el('span', 'badge');
      badge.append(icon('flow'));
      row.replaceChildren(badge, text, el('span', 'module', c.category), icon('arrow'));
      list.append(row);
    }
  }
  search.oninput = filter.onchange = results;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function render(s: Readonly<AppState>) {
    root.lang = s.locale;
    document.documentElement.dataset.theme = s.theme;
    theme.setAttribute('aria-pressed', String(s.theme === 'dark'));
    alert.textContent = s.error ? 'Fehler (' + s.error.code + '): ' + s.error.message : '';
    if (s.status === 'booting') count.textContent = 'Katalog wird geladen …';
    else if (catalog !== s.catalog) {
      catalog = s.catalog;
      filter.replaceChildren(new Option('Alle Module', ''));
      const prompt = new Option('Prozess wechseln', '');
      prompt.disabled = true;
      switcher.replaceChildren(prompt);
      for (const category of new Set(catalog.map(c => c.category))) {
        filter.add(new Option(category));
        const group = el('optgroup');
        group.label = category;
        for (const c of catalog.filter(c => c.category === category)) group.append(new Option(c.name, c.processId));
        switcher.append(group);
      }
      results();
    }
    const wf = app.getWorkflow();
    home.hidden = !!wf;
    nav.hidden = work.hidden = !wf;
    const reduced = motion.matches || s.reducedMotion;
    if (wf !== bound || (wf && !active)) {
      active?.destroy();
      active = undefined;
      bound = wf;
      if (wf) {
        title.textContent = wf.definition.title;
        active = workspace(work, wf, reduced, {
          openProcess(processId, stepId) {
            void app.selectProcess(processId).then(() => {
              if (stepId) app.getWorkflow()?.goToNode(stepId);
            });
          },
        });
        title.focus();
      } else {
        if (document.fullscreenElement === root) void document.exitFullscreen();
        root.classList.remove('expanded');
        syncFull();
        work.replaceChildren();
        (last?.isConnected ? last : search).focus();
      }
    }
    switcher.value = '';
    active?.setReducedMotion(reduced);
  }
  const refresh = () => render(app.getState());
  motion.addEventListener('change', refresh);
  const off = app.subscribe(render);
  refresh();
  return () => {
    motion.removeEventListener('change', refresh);
    document.removeEventListener('fullscreenchange',syncFull);
    document.removeEventListener('keydown',escape);
    off();
    active?.destroy();
    root.replaceChildren();
  };
}
