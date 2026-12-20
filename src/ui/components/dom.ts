export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
  const item = document.createElement(tag);
  item.className = cls;
  if (text) item.textContent = text;
  return item;
}

export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>) {
  const item = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
  return item;
}

const paths = {
  flow: 'M6 4v13q0 3 3 3h8M6 12h7q5 0 5-5V4M3 4h6M15 4h6M16 17l3 3-3 3',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  moon: 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  reset: 'M4 10a8 8 0 1 1 1 6M4 4v6h6',
  play: 'M6 4v16l13-8Z',
  pause: 'M8 5v14M16 5v14',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  expand: 'M3 9V3h6M3 3l7 7M21 15v6h-6m6 0-7-7M15 3h6v6M9 21H3v-6',
  fit: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  start: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 9l5 3-5 3Z',
  task: 'M5 4h14v16H5ZM9 9h6m-6 5h4',
  document: 'M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6m-6 4h4',
  posting: 'M3 6l9-4 9 4-9 4ZM3 12l9 4 9-4M3 18l9 4 9-4',
  decision: 'M12 2l10 10-10 10L2 12ZM10 10a2 2 0 1 1 3 2l-1 1m0 3h.1',
  end: 'M5 22V3h14l-3 5 3 5H5',
  check: 'M4 12l5 5L20 6',
  book: 'M4 5a2 2 0 0 1 2-2h13v14H6a2 2 0 0 0-2 2ZM4 19a2 2 0 0 0 2 2h13v-4M9 7h6M9 11h4',
  close: 'M5 5l14 14M19 5L5 19',
  swap: 'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7',
  skip: 'M5 4l10 8-10 8ZM19 4v16',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
};
export type Icon = keyof typeof paths;
export function icon(name: Icon) {
  const s = svg('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' });
  s.append(svg('path', { d: paths[name] }));
  return s;
}
export function button(label: string, click: () => void, symbol?: Icon) {
  const b = el('button');
  b.type = 'button';
  b.title = label;
  b.setAttribute('aria-label', label);
  if (symbol) b.append(icon(symbol));
  else b.textContent = label;
  b.onclick = click;
  return b;
}
