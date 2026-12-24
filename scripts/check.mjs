// npm run build && npm run check ['part name'] : is the map clean, does every island open, does it work without 3D?
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { existsSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium } from 'playwright';
import { spring, trip } from '../src/move.js';

const dist = new URL('../dist/', import.meta.url);
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const PROJECTS = ['stocksense', 'diabetes', 'bangkok', 'eadd'], ISLANDS = [...PROJECTS, 'about'];
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

const mine = new AsyncLocalStorage(); // the pages of the check that is running, closed when it is done: a forgotten one keeps drawing and slows the others
const open = async (width, height, { flat, lost, stuck, hash = '', motion = 'reduce', dpr = 1, sharpness } = {}) => {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, reducedMotion: motion })).newPage(); mine.getStore().push(page);
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  page.strangers = []; page.on('request', (r) => { if (!/^(http:\/\/site\.test\/|data:|blob:)/.test(r.url())) page.strangers.push(r.url()); });
  await page.route('http://site.test/**', (r) => { const f = new URL('.' + new URL(r.request().url()).pathname, dist); return r.fulfill({ path: f.pathname, contentType: TYPE[extname(f.pathname)] ?? 'application/octet-stream' }); });
  page.models = []; page.on('response', (r) => { if (r.url().endsWith('.glb') && r.ok()) page.models.push(new URL(r.url()).pathname); });
  if (lost) await page.route('**/*.glb', (r) => r.abort());
  if (stuck) await page.route('**/*.glb', (r) => stuck.push(r));
  if (flat) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  if (sharpness) await page.addInitScript(() => { window.sharpness = []; const look = () => { const c = document.querySelector('html.gl canvas:not(#sky)'), s = c && c.width / innerWidth; if (c && s !== window.sharpness.at(-1)) { window.sharpness.push(s); window.late = (window.late ?? 0) + document.documentElement.classList.contains('begun'); } requestAnimationFrame(look); }; look(); }); // dots per pixel, each time it changes
  await page.goto('http://site.test/index.html' + hash);
  if (!flat && !lost && !stuck) await page.waitForSelector('html.gl', { state: 'attached', timeout: 30000 });
  await page.waitForTimeout(700);
  return page;
};
const box = (page, q) => page.locator(q).boundingBox();
const apart = (a, b) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
const inside = (b, w, h) => b.x >= 0 && b.y >= 0 && b.x + b.width <= w + 0.5 && b.y + b.height <= h + 0.5;

const copy = async () => {
  const page = await open(1280, 800, { flat: true });
  for (const id of PROJECTS) {
    const s = await page.$eval('#' + id, (e) => ({ what: e.querySelector('.what')?.textContent, proof: e.querySelector('.proof')?.textContent, alt: e.querySelector('img')?.alt, buttons: [...e.querySelectorAll('.btn')].map((b) => b.textContent), words: e.innerText.split(/\s+/).length }));
    assert.match(s.what ?? '', /^[A-Z].{20,90}\.$/, `${id}: one sentence saying what it does`);
    assert.match(s.proof ?? '', /\d/, `${id}: one number that proves it`);
    assert(s.alt.length > 30 && !s.buttons.includes('Demo') && s.words <= 60, `${id}: picture described, button says what happens, ${s.words} words`);
  }
};

const facts = async () => { // who, where, what for: on the first screen, and the proof in About me
  const page = await open(1280, 800, { flat: true }), hello = await page.locator('#hello').innerText(), about = await page.locator('#about').innerText();
  for (const w of [/full-stack developer/i, /Bangkok/, /internship/]) assert.match(hello, w, `the greeting says ${w}`);
  for (const w of [/Mahidol University/, /AZ-900/, /Google Data Analytics/, /Hult Prize 2021/]) assert.match(about, w, `About me says ${w}`);
  assert.equal(await page.locator('#about a[href="tel:+66802240539"]').innerText(), '+66 80 224 0539', 'the phone number can be tapped');
};

const horizon = async (width, height) => { // a clean line where the sea meets the sky, just under the greeting, not a mist
  const page = await open(width, height), under = await page.evaluate(() => Math.max(...[...document.querySelector('#hello').children].map((e) => e.getBoundingClientRect().bottom))), png = (await page.screenshot({ clip: { x: 0, y: 0, width, height: Math.round(height / 2) } })).toString('base64');
  const line = await page.evaluate(async (b) => { // how many columns change tone sharply, row by row
    const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data, t = (x, y) => { const k = (y * i.width + x) * 4; return 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]; };
    let best = [0, 0]; for (let y = 4; y < i.height - 4; y++) { let n = 0; for (let x = 0; x < i.width; x += 4) if (t(x, y - 2) - t(x, y + 2) > 14) n++; if (n > best[0]) best = [n, y]; } return { share: best[0] / (i.width / 4), y: best[1] };
  }, png);
  assert(line.share > 0.45, `the horizon is one clear line, ${Math.round(line.share * 100)}% of the width`); assert(Math.abs(line.y - under) <= 5, `and her name stands on it (${line.y} against ${Math.round(under)})`);
};

const map = async (width, height) => { // the first screen: few words, one typeface, nothing touching anything else
  const page = await open(width, height), at = `${width}x${height}`;
  const seen = await page.evaluate(() => {
    const leaves = [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !/SCRIPT|STYLE/.test(e.tagName) && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
    return { words: leaves.map((e) => e.innerText).join(' ').split(/\s+/).length, fonts: new Set(leaves.map((e) => getComputedStyle(e).fontFamily)).size, colours: new Set(leaves.map((e) => getComputedStyle(e).color)).size, wide: document.documentElement.scrollWidth > innerWidth, tall: document.documentElement.scrollHeight > innerHeight + 1 };
  });
  assert(seen.words <= 45, `${at}: ${seen.words} words on the map, keep it under 45`);
  assert(seen.fonts === 1 && seen.colours <= 2, `${at}: one typeface and at most two text colours ${JSON.stringify(seen)}`);
  assert(!seen.wide && !seen.tall, `${at}: the map fits the screen`);
  const parts = [...ISLANDS.map((i) => `#map a[href="#${i}"]`), '#hello h1', '#hello p', 'header', ...(height > 480 ? ['.go'] : [])], boxes = await Promise.all(parts.map((q) => box(page, q)));
  boxes.forEach((b, i) => { assert(b && inside(b, width, height), `${at}: ${parts[i]} is on screen ${JSON.stringify(b)}`); for (let j = 0; j < i; j++) assert(apart(b, boxes[j]), `${at}: ${parts[i]} touches ${parts[j]}`); });
  for (const i of ISLANDS) assert((await box(page, `#map a[href="#${i}"]`)).height >= (height < 480 ? 32 : 40), `${at}: the ${i} label is big enough to press`);
  for (const q of ['#hello p', 'header']) { const clip = await page.locator(q).evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); const { x, y, width, height } = r.getBoundingClientRect(); return { x, y, width, height }; }), [a, b] = [await page.screenshot({ clip }), await page.screenshot({ clip, style: 'canvas:not(#sky){visibility:hidden}' })]; assert(a.equals(b), `${at}: nothing flies in front of ${q}`); }
  const ink = async (style) => page.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data; const n = Array(24).fill(0); for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - 28) + Math.abs(d[k + 1] - 44) + Math.abs(d[k + 2] - 102) < 12) n[Math.floor((((k / 4) % i.width) / i.width) * 24)]++; return n; }, (await page.screenshot({ clip: await box(page, '#hello h1'), style })).toString('base64'));
  const whole = await ink('canvas:not(#sky){visibility:hidden}'), left = await ink(''), worst = Math.min(...whole.map((n, i) => (n > 60 ? left[i] / n : 1))); assert(worst > 0.88, `${at}: the islands leave every letter of her name readable, the worst shows ${Math.round(100 * worst)}%`);
  await page.addStyleTag({ content: '#hello *, header * { color: transparent !important; text-decoration: none !important }' });
  for (const q of ['#hello h1', '#hello p', 'header']) { // the greeting reads on whatever is behind it: compare its ink with the darkest twentieth of the picture there
    const b = await box(page, q), png = (await page.screenshot({ clip: b })).toString('base64');
    const ratio = await page.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data, lum = (r, g, b) => [r, g, b].map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0), all = []; for (let k = 0; k < d.length; k += 16) all.push(lum(d[k], d[k + 1], d[k + 2])); all.sort((x, y) => x - y); return (all[Math.floor(all.length / 20)] + 0.05) / (lum(28, 44, 102) + 0.05); }, png);
    assert(ratio >= 4.5, `${at}: ${q} reads at ${ratio.toFixed(1)}:1 on the water, it needs 4.5`);
  }
  const free = await page.evaluate(() => { const c = document.querySelector('canvas:not(#sky)'); let n = 0; const words = [...document.querySelectorAll('#hello h1, #hello p')].map((e) => e.getBoundingClientRect()); for (const r of words) for (let x = r.left + 4; x < r.right; x += 12) for (let y = r.top + 4; y < r.bottom; y += 12) { c.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse' })); if (c.style.cursor === 'pointer') n++; } return n; });
  assert.equal(free, 0, `${at}: the greeting sits on open water, not on an island`);
  const cut = await page.evaluate(() => { const c = document.querySelector('canvas:not(#sky)'); let n = 0; for (const x of [1, innerWidth - 1]) for (let y = 4; y < innerHeight; y += 8) { c.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse' })); if (c.style.cursor === 'pointer') n++; } return n; });
  assert.equal(cut, 0, `${at}: no island is cut off by the edge`);
  if (height > width) { // on a phone the islands stand close: a name must not hide a neighbour's roof, and nothing small hangs over the edge
    const inked = async (clip) => page.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - 28) + Math.abs(d[k + 1] - 44) + Math.abs(d[k + 2] - 102) < 60) n++; return n / (d.length / 4); }, (await page.screenshot({ clip, style: '#map a{visibility:hidden}' })).toString('base64'));
    const hidden = await page.evaluate((ids) => ids.flatMap((id) => { const c = document.querySelector('canvas:not(#sky)'), b = document.querySelector(`#map a[href="#${id}"] span`).getBoundingClientRect(); return [0.05, 0.5, 0.95].flatMap((q) => { location.hash = 'map'; c.dispatchEvent(new MouseEvent('click', { clientX: b.left + b.width * q, clientY: b.bottom })); const hit = location.hash.slice(1); location.hash = 'map'; return hit === 'map' || hit === id ? [] : [`${id} hides ${hit}`]; }); }), PROJECTS); assert(!hidden.length, `${at}: ${hidden}`); await page.waitForTimeout(300);
    for (const x of [0, width - 2]) assert.equal(await inked({ x, y: 0, width: 2, height }), 0, `${at}: nothing is cut off at the ${x ? 'right' : 'left'} edge`);
  }
  assert.deepEqual(page.errors, []);
};

const sheets = async (width, height) => { // each island opens beside its sheet, and the sheet reads without squeezing
  const page = await open(width, height), at = `${width}x${height}`;
  for (const id of ISLANDS) {
    await page.evaluate((i) => { location.hash = i; }, id); await page.waitForFunction((i) => document.documentElement.dataset.bird === i, id, { timeout: 40000 }); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); // arrived, and drawn there
    const s = await box(page, `#${id}`), tag = await page.locator(`#map a[href="#${id}"]`).evaluate((e) => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top]; });
    assert(s && inside(s, width, height), `${at} ${id}: the sheet is on screen ${JSON.stringify(s)}`);
    const [x, y] = tag; assert(x > 0 && x < width && y > 0 && y < height && !(x > s.x && x < s.x + s.width && y > s.y + 6 && y < s.y + s.height), `${at} ${id}: the island shows beside its sheet, not under it (${x.toFixed()}, ${y.toFixed()})`);
    assert(await page.locator(`#${id}`).evaluate((e) => e.scrollWidth <= e.clientWidth), `${at} ${id}: nothing spills sideways`);
    assert.equal(await page.locator('.sheet:visible').count(), 1, `${at}: one sheet at a time`);
    const dark = async (clip) => page.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2] < 170) n++; return n; }, (await page.screenshot({ clip, style: '#back{visibility:hidden}' })).toString('base64'));
    assert.equal(await dark(await box(page, '#back')), 0, `${at} ${id}: her head is not behind the button`);
    assert.equal(await dark({ x: 0, y: 0, width: s.x > 0 ? s.x - 1 : width, height: 2 }), 0, `${at} ${id}: nothing is cut off at the top, only pale sky there`);
  }
  assert.deepEqual(page.errors, []);
};

const light = async () => { // the sun is on: the flamingo has a lit side and a shaded side, in her own pink
  const page = await open(1440, 900, { hash: '#stocksense' }); await page.waitForTimeout(500); const png = (await page.screenshot({ clip: { x: 0, y: 0, width: 900, height: 900 } })).toString('base64');
  const tones = await page.evaluate(async (b) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data, n = {};
    for (let k = 0; k < d.length; k += 4) { const [r, g, b] = d.subarray(k, k + 3); if (r > 150 && r - g > 70 && Math.abs(g - b) < 26) { const t = Math.round(r / 12); n[t] = (n[t] ?? 0) + 1; } } return Object.values(n).filter((v) => v > 250).length;
  }, png);
  assert(tones >= 3, `she should show at least three tones of pink, she shows ${tones}`);
};

const models = async () => { // everything solid on the map comes from the two 3D Builds, and the page still reads if they never arrive
  const page = await open(1440, 900); assert.deepEqual(page.models.map((m) => m.match(/(\w+)-[\w-]+\.glb$/)?.[1]).sort(), ['flamingo', 'islands']); assert.deepEqual(page.errors, []);
  const lost = await open(1440, 900, { lost: true });
  assert.equal(await lost.locator('.sheet:visible').count(), ISLANDS.length, 'no models: every sheet shows'); assert.equal(await lost.locator('canvas').count(), 0, 'no models: no empty water');
};

const slow = async () => { // the models are still on their way after ten seconds: stop waiting, show the plain page, and stay there when they do arrive
  const stuck = [], page = await open(390, 844, { stuck }); assert.equal(await page.locator('.sheet:visible').count(), 0, 'it waits for the lagoon first');
  await page.waitForFunction(() => !document.documentElement.classList.contains('three'), null, { timeout: 14000 });
  assert.equal(await page.locator('.sheet:visible').count(), ISLANDS.length, 'a slow line still gets every project');
  await Promise.all(stuck.map((r) => r.fallback())); await page.waitForTimeout(1500); assert.equal(await page.locator('canvas').count(), 0, 'and nothing jumps in on top of the page being read');
};

const travel = async () => { // scroll, swipe or arrow keys: one island at a time, and one long scroll is one step
  const page = await open(1200, 750), at = () => page.evaluate(() => location.hash.slice(1)), rest = () => page.waitForTimeout(1100);
  await page.mouse.move(600, 500); await page.evaluate(() => { for (let i = 0; i < 6; i++) document.querySelector('canvas:not(#sky)').dispatchEvent(new WheelEvent('wheel', { deltaY: 60, bubbles: true })); }); await rest(); assert.equal(await at(), 'stocksense', 'scrolling down flies to the first island, and one long scroll is one step');
  await page.mouse.wheel(0, 120); await rest(); assert.equal(await at(), 'diabetes', 'the next scroll goes on'); await page.mouse.wheel(0, -120); await rest(); assert.equal(await at(), 'stocksense', 'scrolling up goes back');
  await page.keyboard.press('ArrowRight'); await rest(); assert.equal(await at(), 'diabetes', 'so do the arrow keys'); await page.goBack(); await rest(); assert.equal(await page.locator('.sheet:visible').count(), 0, 'and Back goes straight to the map');
  const live = await open(480, 320, { motion: 'no-preference', hash: '#stocksense' }), where = () => live.evaluate(() => location.hash.slice(1)), wheel = (px) => live.evaluate((d) => document.querySelector('canvas:not(#sky)').dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true })), px); await live.waitForFunction(() => document.documentElement.dataset.bird === 'stocksense', null, { timeout: 40000 });
  await wheel(120); assert.equal(await where(), 'diabetes', 'scrolling sends her off'); for (let i = 0; i < 30 && await where() === 'diabetes'; i++) { await wheel(-120); await live.waitForTimeout(60); } assert.equal(await where(), 'stocksense', 'scrolling back turns her round in the air');
  await page.setViewportSize({ width: 1200, height: 420 }); await page.evaluate(() => { location.hash = 'eadd'; }); await rest(); const s = await box(page, '#eadd'); await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2); await page.mouse.wheel(0, 80); await rest();
  assert.equal(await at(), 'eadd', 'a card that still has something below scrolls first'); assert(await page.$eval('#eadd', (e) => e.scrollTop) > 0, 'and it did scroll');
  const phone = await open(390, 844), swipe = (from, to) => phone.evaluate(([a, b]) => { const c = document.querySelector('canvas:not(#sky)'), at = (t, y) => c.dispatchEvent(new PointerEvent(t, { pointerType: 'touch', clientX: 200, clientY: y, bubbles: true })); at('pointerdown', a); at('pointermove', (a + b) / 2); at('pointerup', b); }, [from, to]);
  await swipe(600, 420); await phone.waitForTimeout(500); assert.equal(await phone.evaluate(() => location.hash), '#stocksense', 'a swipe up flies on');
};

const stories = async () => { // each project island acts out its own proof, and says the number out loud: by itself, by button, and by the slider
  const page = await open(1024, 768), says = { stocksense: /10 sold.*6 turned away.*0 oversold/, diabetes: /138.*72%/, bangkok: /December 2025.*121/, eadd: /199/ }, said = () => page.locator('#play output').innerText(), slide = async (to) => { await page.locator('#play input').evaluate((e, k) => { e.value = e[k]; e.dispatchEvent(new Event('input')); }, to); await page.waitForTimeout(200); }, look = () => page.screenshot({ clip: { x: 0, y: 0, width: 560, height: 620 } });
  for (const [id, words] of Object.entries(says)) {
    await page.evaluate((i) => { location.hash = i; }, id); await page.waitForTimeout(400); const before = await look(); await page.click('#play button'); await page.waitForTimeout(400); assert.match(await said(), words, `${id}: the button shows how it ends`);
    const bar = await box(page, '#play'), sheet = await box(page, `#${id}`); assert(apart(bar, sheet) && inside(bar, 1024, 768), `${id}: the controls stand clear of the card`); const wide = (await box(page, '#play input')).width; assert(wide > 140, `${id}: the slider is long enough to use, ${Math.round(wide)} px`);
    await slide('max'); const end = [await look(), await said()]; await slide('min'); await page.waitForTimeout(200); assert(!end[0].equals(await look()) && end[1] !== await said(), `${id}: the slider moves the island and the words`); assert(before, id);
  }
  await page.evaluate(() => { location.hash = 'diabetes'; }); await page.waitForTimeout(300); await page.locator('#play input').focus(); const was = await said(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => location.hash), '#diabetes', 'arrow keys on the slider move the slider, not the camera'); assert.notEqual(await said(), was);
  await page.evaluate(() => { location.hash = 'about'; }); await page.waitForTimeout(300); assert(!(await page.isVisible('#play')), 'nothing to play on the About island');
  const live = await open(480, 320, { motion: 'no-preference', hash: '#eadd' }); await live.waitForFunction(() => /199/.test(document.querySelector('#play output').textContent), null, { timeout: 45000 }); assert.deepEqual([...page.errors, ...live.errors], [], 'with motion on it plays when she lands');
};
const intro = async () => { // a loading screen that tells how far it is, then the opening; nobody who prefers less motion, or has no 3D, has to wait for it
  const stuck = [], page = await open(600, 400, { stuck, motion: 'no-preference' }), p = () => page.locator('#load').getAttribute('aria-valuenow').then(Number); assert(await page.isVisible('#load svg'), 'the loading screen shows'); const early = await p(); assert(early > 0 && early < 100, `it says how far it is: ${early}`); assert.deepEqual(await page.locator('#load figcaption').allTextContents(), ['StockSense', 'Diabetes Risk API', 'Bangkok Air Quality', 'EADD Drift Detector'], 'and shows the projects');
  await page.emulateMedia({ reducedMotion: 'reduce' }); assert.equal(await page.$eval('#load .bird > path', (e) => getComputedStyle(e).opacity), '1', 'with less motion she stands there from the start'); await page.emulateMedia({ reducedMotion: 'no-preference' });
  await stuck.shift().fallback(); await page.waitForFunction((n) => +document.querySelector('#load').ariaValueNow > n, early, { timeout: 8000 }); // it moves on when a file arrives
  await Promise.all(stuck.map((r) => r.fallback()));
  const pink = async () => page.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]) > 60 && d[k + 2] < 240 && !(d[k] < 90 && d[k + 2] < 130)) n++; return n / (d.length / 4); }, (await page.screenshot({ style: '#skip,#load{visibility:hidden}' })).toString('base64')); // how much of the picture is in colour
  await page.waitForFunction(() => document.documentElement.classList.contains('opening'), null, { timeout: 40000 }); const ink = await pink(); assert(ink < 0.06, `it opens as an ink drawing, ${(ink * 100).toFixed(1)}% in colour`); assert(await page.isVisible('#skip'), 'and can be skipped');
  await page.waitForFunction(() => document.documentElement.dataset.bird === 'about', null, { timeout: 60000 }); await page.waitForFunction(() => !document.documentElement.classList.contains('opening'), null, { timeout: 60000 }); await page.waitForTimeout(1200); const full = await pink(); assert(full > 0.5, `then everything is in colour, ${(full * 100).toFixed(0)}%`); assert(!(await page.isVisible('#skip'))); assert.equal(await page.locator('#load').count(), 0);
  const h1 = await box(page, '#hello h1'); assert(inside(h1, 600, 400), 'the name has come up'); assert.deepEqual(page.errors, []);
  const calm = await open(900, 600); assert.equal(await calm.locator('#load').count(), 0, 'less motion: no show, straight in');
  const flat = await open(900, 600, { flat: true }); assert(!(await flat.isVisible('#load')), 'no 3D: no loading screen');
  const away = await open(600, 400, { motion: 'no-preference' }); await away.waitForFunction(() => document.documentElement.classList.contains('opening'), null, { timeout: 30000 }); await away.evaluate(() => { location.hash = 'eadd'; }); await away.waitForTimeout(1500); assert.equal(await away.evaluate(() => document.documentElement.matches('.paper, .opening')), false, 'going to an island in the middle of it ends the opening'); assert(await away.isVisible('#eadd h2'));
  const hasty = await open(600, 400, { motion: 'no-preference' }); await hasty.keyboard.press('Enter'); await hasty.waitForFunction(() => !document.documentElement.classList.contains('opening') && document.documentElement.dataset.bird === 'about', null, { timeout: 15000 });
};

const moves = async () => { // the camera and the flamingo start softly, stop softly, never swing past, and do the same on a slow and on a fast screen
  const run = (fps) => { const now = { x: 0 }, speed = {}, all = [0]; for (let i = 0; i < fps * 3; i++) { spring(now, speed, 'x', 10, 5, 1 / fps); all.push(now.x); } return all; }, slowly = run(30), fast = run(120);
  assert(slowly.every((x, i) => Math.abs(x - fast[i * 4]) < 1e-6), 'the same at 30 and at 120 frames a second'); assert(fast.every((x, i) => !i || (x >= fast[i - 1] && x <= 10)) && fast.at(-1) > 9.99, 'it arrives and never swings past');
  const step = fast.slice(1).map((x, i) => x - fast[i]), top = Math.max(...step); assert(step[0] < top * 0.15, `it starts from rest: first step ${(step[0] / top).toFixed(2)} of the fastest`);
  for (const aloft of [false, true]) { let was = trip(0, aloft); assert(was.way === 0 && trip(1, aloft).way === 1 && trip(1, aloft).air === 0, 'a flight goes all the way and ends on her legs'); for (let t = 0; t <= 1; t += 0.002) { const now = trip(t, aloft); assert(now.way >= was.way && Math.abs(now.way - was.way) < 0.006 && Math.abs(now.air - was.air) < 0.03, `no jump at ${t.toFixed(2)}`); was = now; } }
};

const smooth = async () => { // a slow device gets a softer picture in small steps, never below one dot per pixel, and a resize does not undo it
  const page = await open(420, 300, { motion: 'no-preference', dpr: 2, sharpness: true }), seen = () => page.evaluate(() => window.sharpness);
  for (let i = 0; i < 80 && (await seen()).at(-1) > 1.05; i++) await page.waitForTimeout(300);
  const steps = await seen(); assert(steps[0] > 1.9 && steps.at(-1) >= 1 && steps.at(-1) < 1.4, `it finds a sharpness this computer can draw: ${steps}`); await page.waitForTimeout(3000); assert.equal(await page.evaluate(() => window.late), 0, 'and does so behind the loading screen, before anything moves');
  await page.setViewportSize({ width: 430, height: 300 }); await page.waitForTimeout(600); assert((await seen()).at(-1) <= steps.at(-1) + 0.02, 'a resize keeps it');
  const calm = await open(420, 300, { dpr: 2, sharpness: true, hash: '#bangkok' }); await calm.evaluate(() => new Promise((ok) => { let n = 0; const busy = () => { const t = performance.now(); while (performance.now() - t < 45); ++n < 150 ? requestAnimationFrame(busy) : ok(); }; busy(); })); await calm.waitForTimeout(800); assert((await calm.evaluate(() => window.sharpness)).length > 1, 'a busy computer softens the still picture too');
  const drawn = await calm.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data, all = new Set(); for (let k = 0; k < d.length; k += 40) all.add((d[k] >> 4) + ',' + (d[k + 1] >> 4) + ',' + (d[k + 2] >> 4)); return all.size; }, (await calm.screenshot({ clip: { x: 0, y: 110, width: 200, height: 120 } })).toString('base64')); assert(drawn > 25, `and draws it again afterwards, ${drawn} colours`);
};

const press = async () => { // point at the island itself, open it, go back with Escape and with the browser's Back
  const page = await open(1440, 900), label = await box(page, '#map a[href="#bangkok"]');
  await page.mouse.click(label.x + label.width / 2, label.y - 70); await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => location.hash), '#bangkok', 'pressing the island opens it');
  assert(await page.isVisible('#bangkok h2'), 'its sheet shows');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  assert.equal(await page.locator('.sheet:visible').count(), 0, 'Escape goes back to the map');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '#bangkok', 'and leaves the keyboard on that island');
  await page.keyboard.press('Enter'); await page.waitForTimeout(300); await page.goBack(); await page.waitForTimeout(300);
  assert.equal(await page.locator('.sheet:visible').count(), 0, 'Back closes a sheet');
  const linked = await open(1440, 900, { hash: '#eadd' }); assert(await linked.isVisible('#eadd h2'), 'a link straight to an island works');
};

const flight = async () => { // with motion on, the flamingo reaches the island you pick
  const page = await open(640, 400, { motion: 'no-preference' }); await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.documentElement.dataset.bird === 'about', null, { timeout: 40000 });
  await page.evaluate(() => { location.hash = 'stocksense'; });
  await page.waitForFunction(() => document.documentElement.dataset.bird === 'stocksense', null, { timeout: 40000 });
  assert.deepEqual(page.errors, []);
};

const flat = async (width, height) => { // a browser without 3D still gets the whole page
  const page = await open(width, height, { flat: true });
  assert.equal(await page.locator('.sheet:visible').count(), ISLANDS.length, 'no 3D: every sheet shows');
  assert.equal(await page.locator('.close:visible').count(), 0, 'no 3D: nothing to close');
  assert(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'no 3D: fits the width');
  const plain = await page.locator('#map a').first().evaluate((e) => getComputedStyle(e).position); assert.notEqual(plain, 'fixed', 'no 3D: the labels are an ordinary list');
};

const deep = async () => { // a real place: plenty of shapes, the neighbours stay in sight, you can look around, and every sheet leads on
  const page = await open(1200, 750), at = (id) => page.locator(`#map a[href="#${id}"]`).evaluate((e) => e.getBoundingClientRect().left);
  const shapes = await page.evaluate(() => +document.documentElement.dataset.shapes); assert(shapes > 60000, `the lagoon is detailed, ${shapes} triangles`);
  const before = await at('diabetes'); await page.mouse.move(420, 700); await page.mouse.down(); await page.mouse.move(240, 700, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(900);
  assert(Math.abs(await at('diabetes') - before) > 20, 'dragging looks around'); assert.equal(await page.locator('.sheet:visible').count(), 0, 'and a drag is not a click');
  await page.evaluate(() => { location.hash = 'stocksense'; }); const been = []; for (let i = 0; i < ISLANDS.length; i++) { const id = await page.evaluate(() => location.hash.slice(1)); been.push(id); await page.locator(`#${id} .next`).click(); await page.waitForTimeout(250); }
  assert.deepEqual([...been].sort(), [...ISLANDS].sort(), 'Next goes round all five'); assert.equal(await page.evaluate(() => location.hash), '#stocksense', 'and comes back');
};

const contrast = async () => {
  const page = await open(1440, 900, { hash: '#eadd' });
  const low = await page.evaluate(() => {
    const px = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = (c) => { px.clearRect(0, 0, 1, 1); px.fillStyle = c; px.fillRect(0, 0, 1, 1); return [...px.getImageData(0, 0, 1, 1).data]; };
    const lum = (c) => rgb(c).slice(0, 3).map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ground = (e) => { for (; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (rgb(b)[3] > 250) return b; } return '#fff'; };
    return [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !/SCRIPT|STYLE/.test(e.tagName)).map((e) => { const a = lum(getComputedStyle(e).color), b = lum(ground(e)); return [e.textContent.trim().slice(0, 24), +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2)]; }).filter(([, r]) => r < 4.5);
  });
  assert.deepEqual(low, [], 'every text is at least 4.5:1 on its own ground');
};

const HOME = 'https://www.nusratbegum.dev/'; // the address without www only redirects here
const site = async () => { // what search engines, link previews and the CV button need, and nothing fetched from anyone else
  const page = await open(1280, 800, { hash: '#stocksense' }); assert.deepEqual(page.strangers, [], 'every file comes from this site'); assert.deepEqual(page.errors, []);
  const head = await page.evaluate(() => ({ title: document.title, about: document.querySelector('meta[name=description]')?.content ?? '', canonical: document.querySelector('link[rel=canonical]')?.href, person: JSON.parse(document.querySelector('script[type="application/ld+json"]')?.textContent ?? '{}').name, cv: document.querySelector('header a[download]')?.getAttribute('href') }));
  assert.match(head.title, /^Nusrat Begum \|/); assert(head.about.length > 50); assert.equal(head.canonical, HOME); assert.equal(head.person, 'Nusrat Begum');
  assert(head.cv && existsSync(new URL('.' + head.cv, dist)), `the CV is part of the build ${head.cv}`);
  const files = ['index.html', 'sitemap.xml', 'robots.txt'].map((f) => readFileSync(new URL(f, dist), 'utf8')).join('\n'); assert.deepEqual(files.match(/https:\/\/nusratbegum\.dev[^"<\s]*/g) ?? [], [], 'no address that redirects');
  const share = await page.evaluate(async () => { const meta = (q) => document.querySelector(`meta[property="${q}"], meta[name="${q}"]`)?.content ?? '', url = meta('og:image'), i = new Image(); i.src = new URL(url).pathname; await i.decode(); return { url, alt: meta('og:image:alt'), card: meta('twitter:card'), size: [i.width, i.height], said: [+meta('og:image:width'), +meta('og:image:height')], bar: meta('theme-color'), sky: getComputedStyle(document.documentElement).getPropertyValue('--sky').trim(), touch: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href') ?? '' }; });
  assert(share.url.startsWith(HOME) && share.alt.length > 30 && share.card === 'summary_large_image', 'a shared link shows a picture'); assert.deepEqual(share.size, [1200, 630]); assert.deepEqual(share.said, share.size); const kb = readFileSync(new URL('.' + new URL(share.url).pathname, dist)).length / 1024; assert(kb < 300, `light enough for every app, ${kb.toFixed(0)} kB`);
  assert.equal(share.bar, share.sky, 'the phone bar above the page is the colour of the sky'); assert(existsSync(new URL(share.touch, dist)) && share.touch, 'an icon for iPhones');
};

const access = async () => { // axe, WCAG 2 A and AA, on the map, on an open card and on the plain page
  for (const [name, how] of [['map', {}], ['card', { hash: '#eadd' }], ['plain page', { flat: true }]]) {
    const { violations } = await new AxeBuilder({ page: await open(1280, 800, how) }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes[0].target}`), [], `${name}: accessible`);
  }
};

const jobs = { facts, 'horizon desktop': () => horizon(1440, 900), 'horizon phone': () => horizon(390, 844), 'horizon small phone': () => horizon(375, 667), 'horizon phone on its side': () => horizon(844, 390), site, access, copy, contrast, deep, light, models, slow, moves, smooth, press, flight, travel, stories, intro, 'map desktop': () => map(1440, 900), 'map laptop': () => map(1280, 640), 'map phone': () => map(390, 844), 'map small phone': () => map(375, 667), 'map tablet': () => map(768, 1024), 'map phone on its side': () => map(844, 390), 'sheets desktop': () => sheets(1440, 900), 'sheets phone': () => sheets(390, 844), 'sheets phone on its side': () => sheets(844, 390), 'no 3D': () => flat(1200, 800), 'no 3D phone': () => flat(375, 667) };
const names = process.argv[2] ? [process.argv[2]] : Object.keys(jobs); // name one part to run it alone
let bad = 0;
const run = async () => { for (let n; (n = names.shift());) { const pages = [], t = Date.now(); await mine.run(pages, jobs[n]).then(() => console.log('ok  ', n, process.env.TIMES ? `${((Date.now() - t) / 1000).toFixed(0)} s` : ''), (e) => { bad++; console.log('FAIL', n, e.message.split('\n')[0]); }); await Promise.all(pages.map((p) => p.context().close())); } };
await Promise.all([run(), run(), run(), run()]); // four at a time: each one draws the whole lagoon without a graphics chip
await browser.close();
process.exit(bad ? 1 : 0);
