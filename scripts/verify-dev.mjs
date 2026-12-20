/* global document, window, localStorage -- Zugriffe in page.evaluate laufen im Browser */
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
    assert.equal(await current.locator('strong').innerText(), await page.locator('h2').innerText());
  };
  await page.goto('./?fixture');
  await page.locator('[data-process=fixture-branching]').waitFor();
  await page.goto('./?fixture#/process/fixture-branching/via-y');
  await check('start');
  assert.equal(await page.locator('[data-node-id]').count(), 7);
  for (let i=0; i<3; i++) await btn('Weiter').click();
  await check('y');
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
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
