/* global document, window, localStorage, getComputedStyle, innerHeight, innerWidth -- Zugriffe in page.evaluate laufen im Browser */
import { existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const executablePath = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
if (!executablePath) {
  console.log('verify:dev SKIPPED (kein Chrome/Chromium gefunden; CHROME_BIN setzen)');
  process.exit(0);
}
const server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ executablePath });
const baseURL = server.resolvedUrls.local[0];
const errors = [];
mkdirSync('test-results', { recursive: true });
try {
  const page = await browser.newPage({ baseURL });
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  const btn = name => page.getByRole('button', { name, exact: true });
  const current = page.locator('[aria-current=step]');
  const check = async id => {
    assert.equal(await current.getAttribute('data-node-id'), id);
    assert.equal(await current.locator('strong').innerText(), await page.locator('.details h2').innerText());
  };
  await page.goto('./?fixture');
  await page.locator('[data-process=fixture-branching]').waitFor();
  await page.goto('./?fixture#/process/fixture-branching/via-y');
  await check('start');
  assert.equal(await page.locator('[data-node-id]').count(), 7);
  for (let i=0; i<3; i++) await btn('Weiter').click();
  await check('y');
  for (const [scenario, expectedNode] of [['unpaid', 'n2'], ['paid', 'credit']]) {
    await page.goto('./#/process/sales-invoice-correction/' + scenario);
    await page.locator('[data-node-id=start][aria-current]').waitFor();
    await btn('Weiter').click();
    await check('n1');
    await btn('Weiter').click();
    await check(expectedNode);
  }
  await page.locator('.kw-toggle').click();
  await page.getByRole('button', { name: 'Aufbau überspringen' }).click();
  await page.getByRole('complementary', { name: 'Wissensbereich' })
    .getByRole('button', { name: 'Verkaufsretoure', exact: true }).click();
  await page.waitForURL('**/#/process/sales-return');
  console.log('OK Rechnungskorrektur: beide Szenarien und Verweis zur Verkaufsretoure');
  const initialViewport = page.viewportSize();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [processId, nodeId, block, viewport] of [
    ['sales-invoice-correction', 'n1', '.kw-diagram', { width: 1366, height: 840 }],
    ['sales-prepayment', 'n2', '.kw-ledger', { width: 390, height: 780 }],
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('./#/process/' + processId);
    await page.locator('[data-node-id=' + nodeId + ']').click();
    await check(nodeId);
    if (await page.locator('.work').getAttribute('data-kw') !== 'open') {
      await page.locator('.kw-toggle').click();
    }
    const article = page.getByRole('complementary', { name: 'Wissensbereich' });
    await article.locator(block).waitFor();
    assert.ok(await article.locator('.kw-steps li').count() >= 2, processId + ': konkrete Arbeitsschritte');
    await article.locator('.kw-sources a[href^="https://learn.microsoft.com/"]').first().waitFor();
    await article.getByRole('button', { name: 'Wissensbereich schließen', exact: true }).click();
  }
  await page.setViewportSize(initialViewport);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  console.log('OK neue Wissensartikel: Entscheidungsdiagramm, Buchungsbeispiel und Quellen');
  await page.goto('./?fixture#/process/gibt-es-nicht');
  await page.getByText(/Fehler \(process-data-invalid\)/).waitFor();
  await page.goto('./');
  await page.locator('[data-process]').first().waitFor();
  await page.screenshot({path:'test-results/catalog.png'});
  await page.getByLabel('Modul', {exact:true}).selectOption('Verkauf');
  assert.equal(await page.locator('.module').allTextContents().then(all=>all.every(m=>m==='Verkauf')),true);
  await page.getByLabel('Modul', {exact:true}).selectOption('');
  await page.getByRole('searchbox').fill('Teilzahlung');
  assert.equal(await page.locator('[data-process]').count(), 1);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await check('start');
  await page.getByLabel('Prozess wechseln').selectOption('sales-quote-to-cash');
  await page.locator('[data-node-id=n7]').waitFor();
  await btn('Vollbild').click();
  await btn('Vollbild beenden').click();
  await btn('Weiter').focus();
  for (let i=0; i<3; i++) await page.keyboard.press('Enter');
  await check('n3');
  assert.equal(await page.locator('.choice:focus').count(),1);
  await page.keyboard.press('Enter');
  await check('n4');
  await page.locator('.packet').waitFor({state:'visible'});
  await page.locator('.transport').evaluate(bar => {
    for (const name of ['Zurück','Neu starten','Weiter','Zurück','Neu starten']) {
      bar.querySelector('[aria-label="'+name+'"]').click();
    }
  });
  await check('start');
  assert.equal(await page.locator('.packet').isVisible(),false);
  await btn('Übersicht').click();
  assert.equal(await page.getByRole('searchbox').inputValue(), 'Teilzahlung');
  await page.getByRole('searchbox').fill('');
  for (const narrow of [false,true]) {
    await page.setViewportSize(narrow ? {width:390,height:780} : {width:1366,height:840});
    await page.emulateMedia({ reducedMotion:narrow?'reduce':'no-preference' });
    if (narrow) await btn('Dunkles Design').click();
    for (const [id, decision] of [['sales-quote-to-cash','n3'],['purchase-order-to-payment','n2'],['finance-customer-payment','n3']]) {
      await page.locator('[data-process="'+id+'"]').click();
      await check('start');
      const next = btn('Weiter');
      const options = page.locator('.choice');
      for (const branch of [0,1]) {
        for (let n=0; n<10 && await next.isEnabled(); n++) await next.click();
        await check(decision);
        if (!branch) {
          await page.locator('.packet').waitFor({state:'hidden'});
          assert.equal(await page.locator('.node').evaluateAll(nodes=>nodes.every(node=>{
            const view = node.closest('.viewport').getBoundingClientRect();
            const rect = node.getBoundingClientRect();
            return rect.left >= view.left && rect.right <= view.right;
          })), true);
          await page.screenshot({path:'test-results/'+id+(narrow?'-narrow':'-desktop')+'.png'});
        }
        assert.equal(await options.count(), 2);
        if (branch) await page.locator('.node.available').nth(branch).click();
        else await options.nth(branch).click();
        if (narrow) assert.equal(await page.locator('.packet').isVisible(), false);
        for (let n=0; n<10 && await next.isEnabled(); n++) await next.click();
        await check(branch && id.startsWith('finance') ? 'partial' : 'end');
        await btn('Zurück').click();
        await btn('Neu starten').click();
        await check('start');
      }
      await btn('Gesamten Prozess anzeigen').click();
      await btn('Vergrößern').click();
      await btn('Aktiven Schritt zentrieren').click();
      assert.equal(await page.locator('.pw,.details,.caption,.transport,header').evaluateAll(els=>els.some(e=>e.scrollWidth>e.clientWidth+1)),false);
      await btn('Übersicht').click();
      console.log('OK',id,narrow?'schmal, dunkel, reduziert':'Desktop, hell');
    }
  }
  // ---- Wissensbereich --------------------------------------------------------
  await page.setViewportSize({width:1366,height:840});
  await page.emulateMedia({ reducedMotion:'no-preference' });
  await page.evaluate(() => localStorage.clear());
  await page.locator('[data-process="sales-quote-to-cash"]').click();
  const work = page.locator('.work');
  const panel = page.getByRole('complementary', { name: 'Wissensbereich' });
  assert.equal(await work.getAttribute('data-kw'), 'closed');
  await page.locator('.kw-toggle').click();
  assert.equal(await work.getAttribute('data-kw'), 'open');
  await panel.locator('.kw-article h2, .kw-article h3').first().waitFor();
  assert.ok(await page.locator('.kw-article').count() > 0, 'Artikel sichtbar');
  // Visualisierung bleibt sichtbar
  const stage = await page.locator('.frame').boundingBox();
  assert.ok(stage && stage.width > 300 && stage.height > 200, 'Visualisierung sichtbar');
  // Schrittwechsel aktualisiert den Artikel
  const t0 = await panel.locator('.kw-head').innerText();
  await btn('Weiter').click();
  await page.waitForFunction(t => document.querySelector('.kw-head')?.textContent !== t, t0);
  // Aufbau überspringen -> alles sichtbar, Abschnitte vorhanden
  await page.getByRole('button', { name: 'Aufbau überspringen' }).click();
  assert.ok(await panel.locator('.kw-section').count() > 0, 'Abschnitte nach Überspringen');
  // Eigener Scrollbereich: Panel scrollt, Seite nicht
  assert.equal(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1), true);
  // Seitenwechsel
  const side0 = await work.getAttribute('data-side');
  await page.getByRole('button', { name: /Wissensbereich nach (links|rechts) verschieben/ }).click();
  assert.notEqual(await work.getAttribute('data-side'), side0);
  const pb = await panel.boundingBox();
  assert.ok((await work.getAttribute('data-side')) === 'left' ? pb.x < 400 : pb.x > 600, 'Seite stimmt mit Position überein');
  // Breite per Tastatur
  const resizer = page.getByRole('separator', { name: 'Breite des Wissensbereichs ändern' });
  const w0 = (await panel.boundingBox()).width;
  await resizer.focus();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  const w1 = (await panel.boundingBox()).width;
  assert.notEqual(Math.round(w0), Math.round(w1), 'Breite per Tastatur geändert');
  // Breite per Ziehen
  const rb = await resizer.boundingBox();
  await page.mouse.move(rb.x + rb.width / 2, rb.y + 200);
  await page.mouse.down();
  await page.mouse.move(rb.x + rb.width / 2 + ((await work.getAttribute('data-side')) === 'left' ? 60 : -60), rb.y + 200, { steps: 4 });
  await page.mouse.up();
  assert.notEqual(Math.round((await panel.boundingBox()).width), Math.round(w1), 'Breite per Ziehen geändert');
  // Einstellungen bleiben nach Neuladen erhalten, geöffnet wird nicht gemerkt
  await page.reload();
  await page.locator('.scene .art').first().waitFor();
  assert.equal(await work.getAttribute('data-kw'), 'closed');
  assert.equal(await work.getAttribute('data-side'), (await page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /knowledge|kw/i.test(k)) ?? '') ?? '{}').side)));
  // Öffnen pausiert die Wiedergabe
  await page.getByLabel('Geschwindigkeit').selectOption('2');
  await btn('Abspielen').click();
  await page.locator('.kw-toggle').click();
  await btn('Abspielen').waitFor();
  // Interner Link (step:) navigiert; Prozesslink wechselt Prozess
  await page.getByRole('button', { name: 'Aufbau überspringen' }).click();
  // Vollbild
  await btn('Vollbild').click();
  assert.equal(await work.getAttribute('data-kw'), 'open');
  assert.ok((await panel.boundingBox()).width > 250, 'Panel im Vollbild sichtbar');
  await btn('Vollbild beenden').click();
  // Schmal: Wissen steht unter der Visualisierung
  await page.setViewportSize({width:390,height:780});
  const f = await page.locator('.work .main').boundingBox();
  assert.ok(f.height >= 280, 'Schmal: Visualisierung behält Höhe');
  const k = await panel.boundingBox();
  assert.ok(k.y >= f.y + f.height - 2, 'Schmal: Wissensbereich unter der Visualisierung');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'Kein horizontaler Überlauf (schmal)');
  await page.screenshot({path:'test-results/knowledge-narrow.png'});
  await page.setViewportSize({width:1366,height:840});
  await page.screenshot({path:'test-results/knowledge-desktop.png'});
  // Schließen
  await page.getByRole('button', { name: 'Wissensbereich schließen' }).first().click();
  assert.equal(await work.getAttribute('data-kw'), 'closed');
  // Prozess ohne Artikel: Kurzinfo
  await btn('Übersicht').click();
  await page.locator('[data-process="crm-opportunity"]').click();
  await page.locator('.kw-toggle').click();
  await panel.locator('.kw-article').waitFor();
  await page.getByRole('button', { name: 'Aufbau überspringen' }).click().catch(() => {});
  assert.ok((await panel.locator('.kw-head').innerText()).length > 0, 'Kurzinfo für Prozess ohne Artikel');
  await page.getByRole('button', { name: 'Wissensbereich schließen' }).first().click();
  console.log('OK Wissensbereich');
  await btn('Übersicht').click();
  await page.locator('[data-process]').first().click();
  await page.getByLabel('Geschwindigkeit').selectOption('2');
  await btn('Abspielen').click();
  await page.locator('[data-node-id=n1][aria-current]').waitFor();
  await btn('Pause').click();
  await page.waitForTimeout(1900);
  await check('n1');
  await btn('Übersicht').click();
  const ids = await page.locator('[data-process]').evaluateAll(rows=>rows.map(row=>row.dataset.process));
  for (const width of [390,1366]) {
    await page.setViewportSize({width,height:width===390?780:840});
    for (const id of ids) {
      await page.locator('[data-process="'+id+'"]').click();
      await page.locator('.scene .art').first().waitFor();
      const clashes = await page.locator('.frame').evaluate(async frame=>{
        await new Promise(resolve=>frame.ownerDocument.defaultView.requestAnimationFrame(()=>frame.ownerDocument.defaultView.requestAnimationFrame(resolve)));
        const bounds=frame.getBoundingClientRect();
        const items=Array.from(frame.querySelectorAll('.scene,.caption,.branch'));
        return items.filter((item,index)=>{
          const a=item.getBoundingClientRect();
          if (a.left<bounds.left-1 || a.right>bounds.right+1 || a.top<bounds.top-1 || a.bottom>bounds.bottom+1) return true;
          return items.slice(index+1).some(other=>{
            const b=other.getBoundingClientRect();
            return b.left<a.right-1 && b.right>a.left+1 && b.top<a.bottom-1 && b.bottom>a.top+1;
          });
        }).map(item=>item.outerHTML.slice(0,100));
      });
      assert.deepEqual(clashes,[],id+' bei '+width+' px '+clashes.join(','));
      await btn('Übersicht').click();
    }
    console.log('Layout OK',ids.length,'Prozesse bei',width,'px');
  }
  // ---- Auswahl, Wiedergabe, Wissenspanel, Zoom, Resize -----------------------
  await page.setViewportSize({width:1366,height:840});
  await page.emulateMedia({ reducedMotion:'no-preference', colorScheme:'light' });
  await page.evaluate(() => localStorage.clear());
  await page.locator('[data-process="sales-quote-to-cash"]').click();
  const node = id => page.locator('[data-node-id='+id+']');
  const sel = async id => { await node(id).click(); await page.waitForFunction(i => document.querySelector('[aria-current=step]')?.dataset.nodeId === i, id); };
  const done = () => page.locator('.node.done').evaluateAll(n => n.map(e => e.dataset.nodeId));
  // Hintergrund: einfarbig, kein Verlauf
  assert.equal(await page.locator('.pw').evaluate(e => { const c = getComputedStyle(e); return c.backgroundImage + '|' + c.backgroundColor; }), 'none|rgb(255, 255, 255)');
  // Alle Schritte von Anfang an anklickbar, ohne redundante Tooltips, mit Nummern
  assert.equal(await page.locator('.node:disabled').count(), 0);
  assert.equal(await page.locator('.node[title]').count(), 0);
  assert.equal(await page.locator('.node .num').allTextContents().then(a => a.join()), '1,2,3,4,5,6,7,8,9');
  // Direktauswahl: Fortschritt unverändert, Details/Fokus synchron
  await sel('n6');
  assert.deepEqual(await done(), []);
  assert.equal(await page.locator('.details h2').innerText(), await node('n6').locator('strong').innerText());
  assert.equal(await page.locator('.progress').getAttribute('aria-valuenow'), '0');
  assert.equal(await page.locator('.progress-text').innerText(), '7 / 9');
  // Auswahl-Stil: blauer Rahmen nur um den Schritt (Illustration), kein Glow, Beschriftung ungerahmt
  assert.equal(await page.locator('.node.selected').count(), 1);
  const style = await node('n6').evaluate(e => { const c = getComputedStyle(e.querySelector('.scene')); return { shadow: c.boxShadow, bg: c.backgroundColor, filter: getComputedStyle(e.querySelector('.art')).filter }; });
  assert.notEqual(style.shadow, 'none'); assert.notEqual(style.bg, 'rgba(0, 0, 0, 0)'); assert.equal(style.filter, 'none');
  assert.equal(await node('n6').locator('.caption strong').evaluate(e => getComputedStyle(e).boxShadow), 'none');
  // Hover = gleicher Rahmen wie Auswahl
  await page.mouse.move(0, 0);
  await node('n2').hover();
  assert.equal(await node('n2').locator('.scene').evaluate(e => getComputedStyle(e).boxShadow), style.shadow);
  await page.mouse.move(0, 0);
  // Wiedergabe läuft, manuelle Auswahl pausiert und zeigt sofort
  await page.getByLabel('Geschwindigkeit').selectOption('2');
  await sel('n1');
  await btn('Abspielen').click();
  await page.waitForFunction(() => document.querySelector('[aria-current=step]')?.dataset.nodeId === 'n2');
  assert.deepEqual(await done(), ['n1'], 'nur sequenziell verlassene Schritte sind abgespielt');
  await sel('n7');
  await btn('Abspielen').waitFor();
  await page.waitForTimeout(2000);
  assert.equal(await current.getAttribute('data-node-id'), 'n7', 'bleibt nach Auswahl pausiert');
  assert.deepEqual(await done(), ['n1']);
  // Schnelle Wechsel, Vorwärts-/Rückwärtssprünge
  for (const id of ['end','start','n4','n2','n5','n1','n6','n3']) await node(id).click();
  await check('n3');
  assert.deepEqual(await done(), ['n1']);
  // Weiterspielen nach Auswahl ab dem ausgewählten Schritt
  await sel('n2');
  await btn('Abspielen').click();
  await page.waitForFunction(() => document.querySelector('[aria-current=step]')?.dataset.nodeId === 'n3');
  assert.deepEqual((await done()).sort(), ['n1','n2']);
  assert.equal(await page.locator('.node.selected').count(), 0, 'Auswahlmarkierung beim Abspielen entfernt');
  await btn('Pause').click();
  assert.equal(await page.locator('.node.selected').count(), 0);
  // Tastatur: Pfeile bewegen den Fokus, Enter wählt aus, Umschalt+Pfeil = Weiter/Zurück
  await node('n1').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.nodeId), 'n2');
  await page.keyboard.press('Enter');
  await check('n2');
  await page.keyboard.press('Shift+ArrowRight');
  await check('n3');
  await page.keyboard.press('Shift+ArrowLeft');
  await check('n2');
  // Wissenspanel: Kopf zeigt den Schrittnamen, schnelle Wechsel brechen alte Aufbauten ab
  await page.locator('.kw-toggle').click();
  const header = page.locator('.kw-bar-title');
  await sel('n3');
  assert.equal(await header.innerText(), await node('n3').locator('strong').innerText());
  assert.match(await page.locator('.kw-bar-eyebrow').innerText(), /Schritt 4/i);
  for (const id of ['n1','n4','n2','n5']) await node(id).click();
  await check('n5');
  assert.equal(await header.innerText(), await node('n5').locator('strong').innerText());
  assert.equal(await page.locator('.kw-article').count(), 1);
  await page.getByRole('button', { name: 'Aufbau überspringen' }).click();
  assert.equal(await page.locator('.kw-article [hidden]').count(), 0);
  // Bereits gelesen: erneute Auswahl ohne Animation, kein Aufbau-Werkzeug
  await sel('n1');
  await sel('n5');
  assert.equal(await page.locator('.kw-article.kw-static').count(), 1);
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.kw-body').evaluate(e => e.scrollTop), 0, 'gelesener Artikel beginnt oben');
  assert.equal(await page.getByRole('button', { name: 'Aufbau überspringen' }).count() ? await page.getByRole('button', { name: 'Aufbau überspringen' }).isVisible() : false, false);
  // Noch nicht gelesen: animiert, ca. 3x schneller und überspringbar
  await sel('n6');
  assert.equal(await page.locator('.kw-article.kw-static').count(), 0);
  await page.getByRole('button', { name: 'Aufbau überspringen' }).click();
  // Panel öffnen/vergrößern: ausgewählter Schritt bleibt sichtbar (auch bei Zoom)
  const visible = async id => page.evaluate(i => {
    const v = document.querySelector('.viewport').getBoundingClientRect();
    const r = document.querySelector('[data-node-id='+i+']').getBoundingClientRect();
    return r.left >= v.left - 1 && r.right <= v.right + 1 && r.top >= v.top - 1 && r.bottom <= v.bottom + 1;
  }, id);
  await sel('n7');
  const resizer2 = page.getByRole('separator', { name: 'Breite des Wissensbereichs ändern' });
  await resizer2.focus();
  await page.keyboard.press('End');
  await page.waitForTimeout(300);
  assert.equal(await visible('n7'), true, 'sichtbar nach Panel-Vergrößerung');
  await page.keyboard.press('Home');
  await page.waitForTimeout(300);
  assert.equal(await visible('n7'), true, 'sichtbar nach Panel-Verkleinerung');
  for (let i = 0; i < 4; i++) await btn('Vergrößern').click();
  await page.waitForTimeout(200);
  assert.equal(await visible('n7'), true, 'sichtbar nach Zoom');
  await btn('Gesamten Prozess anzeigen').click();
  await page.waitForTimeout(200);
  assert.equal(await visible('n7'), true, 'sichtbar bei Gesamtansicht');
  await page.screenshot({path:'test-results/selection-desktop-light.png'});
  // Transport bleibt im Blick; kein Seiten-Scroll; Panel schließen passt den Workflow an
  assert.equal(await page.locator('.transport').evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), true);
  await page.getByRole('button', { name: 'Wissensbereich schließen' }).first().click();
  await page.waitForTimeout(200);
  assert.equal(await visible('n7'), true);
  // Dunkel: einfarbiger Hintergrund
  await btn('Dunkles Design').click();
  const dark = await page.locator('.pw').evaluate(e => { const c = getComputedStyle(e); return c.backgroundImage + '|' + c.backgroundColor; });
  assert.match(dark, /^none\|rgb\(\d+, \d+, \d+\)$/);
  await sel('n4');
  await page.screenshot({path:'test-results/selection-desktop-dark.png'});
  await page.setViewportSize({width:390,height:780});
  await sel('n3');
  assert.equal(await page.locator('.transport').evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), true, 'Transport schmal sichtbar');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  await page.screenshot({path:'test-results/selection-narrow-dark.png'});
  // Reduzierte Bewegung: keine Aufbau-Animation, Auswahl funktioniert
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.locator('.kw-toggle').click();
  await sel('n6');
  assert.equal(await page.locator('.kw-article.kw-static').count(), 1);
  await page.getByRole('button', { name: 'Wissensbereich schließen' }).first().click();
  console.log('OK Auswahl, Wiedergabe, Panel, Zoom');
  // ---- Layout-Stabilität während der automatischen Wiedergabe -------------------
  await page.emulateMedia({ reducedMotion:'no-preference' });
  await page.setViewportSize({width:1366,height:840});
  const snap = () => page.evaluate(() => {
    const r = e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(v => Math.round(v * 10) / 10).join(','); };
    const v = document.querySelector('.viewport');
    return JSON.stringify({
      nodes: [...document.querySelectorAll('.node')].map(r), branches: [...document.querySelectorAll('.branch')].map(r),
      stage: r(document.querySelector('.stage')), transport: r(document.querySelector('.transport')), details: r(document.querySelector('.details')),
      frame: r(document.querySelector('.frame')), zoom: document.querySelector('.tools button:nth-child(2)').textContent,
      scroll: [v.scrollLeft, v.scrollTop], transform: document.querySelector('.board').style.transform, controls: [...document.querySelectorAll('.transport > *')].map(r),
    });
  });
  for (const [id, withPanel] of [['sales-direct-invoice', false], ['sales-quote-to-cash', true], ['planning-mrp', false], ['finance-customer-payment', true]]) {
    await btn('Übersicht').click();
    await page.locator('[data-process="'+id+'"]').click();
    await page.getByLabel('Geschwindigkeit').selectOption('2');
    const open = await page.locator('.work').getAttribute('data-kw') === 'open';
    if (withPanel !== open) await page.locator('.kw-toggle').click();
    await page.waitForTimeout(400);
    const before = await snap();
    await btn('Abspielen').click();
    const seen = new Set();
    for (let i = 0; i < 6; i++) {
      await page.waitForFunction(prev => document.querySelector('[aria-current=step]')?.dataset.nodeId !== prev, await current.getAttribute('data-node-id'), { timeout: 8000 }).catch(() => {});
      for (const t of [100, 900]) { // mitten in der Animation und nach dem Schritt
        await page.waitForTimeout(t);
        assert.equal(await snap(), before, id + ': Layout/Position/Zoom/Scroll unverändert während der Wiedergabe');
        assert.equal(await page.locator('.node.selected').count(), 0, id + ': keine Auswahlmarkierung bei Wiedergabe');
      }
      seen.add(await current.getAttribute('data-node-id'));
      if (!(await btn('Pause').count())) break; // Ende erreicht (an Entscheidungen hält die Wiedergabe)
    }
    assert.ok(seen.size >= 2, id + ': Wiedergabe schreitet voran');
    assert.ok(await page.locator('.node.done').count() >= 1, id + ': grüne Häkchen');
    if (await btn('Pause').count()) await btn('Pause').click();
    // Direktauswahl nach Wiedergabe: Markierung erscheint, Layout bleibt (Nachbarn unverändert)
    const first = await page.locator('.node').first().getAttribute('data-node-id');
    const rects = await page.locator('.node').evaluateAll(n => n.map(e => JSON.stringify(e.getBoundingClientRect())));
    await node(first).click();
    assert.equal(await page.locator('.node.selected').count(), 1);
    assert.deepEqual(await page.locator('.node').evaluateAll(n => n.map(e => JSON.stringify(e.getBoundingClientRect()))), rects, 'Auswahl verändert keine Schritte');
    // Längere/kürzere Schrittinformationen: Detailbereich behält seine Höhe
    const heights = new Set();
    for (const n of await page.locator('.node').evaluateAll(a => a.map(e => e.dataset.nodeId))) { await node(n).click(); heights.add(await page.locator('.details').evaluate(e => e.getBoundingClientRect().height)); }
    assert.equal(heights.size, 1, id + ': feste Höhe des Infobereichs');
    await page.screenshot({path:'test-results/stability-'+id+'.png'});
  }
  console.log('OK Layout-Stabilität bei Wiedergabe');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
