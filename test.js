// OpenHealth seam tests. `node test.js` (offline) or `node test.js --live` (also checks the deployed site).
// Fails if a card breaks the care guardrails, goes stale, loses a source, drops a hall,
// if the page stops loading or rendering the cards, or if STATUS drifts from the shipped pack.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const C = require('./cards.js');

let failed = 0, passed = 0;
function ok(cond, name) { if (cond) passed++; else { failed++; console.error('FAIL ' + name); } }
const NOW = new Date();

// --- rules on fixtures (prove the guards bite) ---------------------------------
const good = JSON.parse(JSON.stringify(C.CARDS[0]));
ok(C.cardProblems(good, NOW).length === 0, 'fixture: a good card passes');
const mut = (f) => { const c = JSON.parse(JSON.stringify(good)); f(c); return C.cardProblems(c, NOW); };
ok(mut(c => { c.sources = []; }).length > 0, 'unsourced card is rejected');
ok(mut(c => { c.sources[0].url = 'https://some-blog.example/fever'; }).length > 0, 'non-authority source is rejected');
ok(mut(c => { c.sources[0].url = 'http://www.nhs.uk/x'; }).length > 0, 'non-https source is rejected');
ok(mut(c => { c.sources[0].url = 'https://nhs.uk.evil.example/x'; }).length > 0, 'look-alike host is rejected');
ok(mut(c => { c.checked = '2020-01-01'; }).some(p => /stale/.test(p)), 'stale card (older than review cadence) is rejected');
ok(mut(c => { c.hall = 'misc'; }).length > 0, 'card outside the four halls is rejected');
ok(mut(c => { c.en.flags = []; }).length > 0, 'card without red flags is rejected');
ok(mut(c => { c.zh.ask = []; }).length > 0, 'card without questions is rejected');
ok(mut(c => { delete c.zh; }).length > 0, 'card missing 繁中 is rejected');
ok(mut(c => { c.en.know.push('Give 250 mg every 4 hours'); c.zh.know.push('x'); }).some(p => /dosing/.test(p)), 'dosing (mg) is rejected');
ok(mut(c => { c.zh.flags.pop(); }).some(p => /same number/.test(p)), 'EN / 繁中 drift is rejected');
ok(C.isAuthority('https://www.who.int/x') && C.isAuthority('https://www.healthbureau.gov.hk/x') && !C.isAuthority('https://who.int.example/x'), 'authority host match');

// --- the shipped pack ------------------------------------------------------------
ok(C.CARDS.length === 8, 'seed pack has 8 cards (STATUS says 8): ' + C.CARDS.length);
C.CARDS.forEach(c => ok(C.cardProblems(c, NOW).length === 0, 'card ' + c.id + ' valid: ' + C.cardProblems(c, NOW).join('; ')));
const ids = C.CARDS.map(c => c.id);
ok(new Set(ids).size === ids.length, 'card ids unique');
C.HALLS.forEach(h => ok(C.CARDS.filter(c => c.hall === h.id).length >= 2, 'hall ' + h.zh + ' has at least 2 cards'));
const pal = C.CARDS.find(c => c.id === 'palliative-care');
ok(/56\.8 million/.test(pal.en.know.join(' ')) && /14%/.test(pal.en.know.join(' ')), 'palliative card carries the current WHO figures (56.8M / 14%)');
ok(/31 July 2026/.test(C.CARDS.find(c => c.id === 'advance-directive-hk').en.know.join(' ')), 'HK AMD card carries the commencement date');

// --- rendering ---------------------------------------------------------------------
['en', 'zh'].forEach(l => {
  const html = C.renderHTML(l, NOW);
  ok((html.match(/<article class="card hc"/g) || []).length === 8, l + ': all 8 cards render');
  C.HALLS.forEach(h => ok(html.includes('id="hall-' + h.id + '"'), l + ': hall anchor ' + h.id));
  ids.forEach(id => ok(html.includes('id="card-' + id + '"'), l + ': deep-link anchor card-' + id));
  ok((html.match(/class="flags"/g) || []).length === 8, l + ': every card shows red flags');
  ok((html.match(/999/g) || []).length === 8 && (html.match(/911/g) || []).length === 8, l + ': every card shows HK 999 and Canada 911');
  ok(!/<script/i.test(html), l + ': rendered cards contain no script');
});
const stale = JSON.parse(JSON.stringify(C.CARDS[0])); stale.checked = '2019-01-01';
C.CARDS.push(stale); stale.id = 'stale-fixture';
ok(!C.renderHTML('en', NOW).includes('card-stale-fixture'), 'a stale card is never rendered');
C.CARDS.pop();

// --- page wiring + STATUS ------------------------------------------------------------
const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
ok(/<script src="\/cards\.js"><\/script>/.test(page), 'page loads cards.js');
ok(/OpenHealthCards\.renderHTML\(l/.test(page), 'page renders the cards on language switch');
ok(/id="halls"/.test(page) && /href="#hall-sheng"/.test(page) && /href="#hall-si"/.test(page), 'page has the cards container and hall links');
ok(/searchParams\.get\("lang"\)|URLSearchParams\(location\.search\)\.get\("lang"\)/.test(page), 'URL = state: ?lang= is read');
ok(/history\.replaceState/.test(page), 'URL = state: language is written to the URL');
const iMatch = /const I=(\{.*?\});\n/s.exec(page);
ok(!!iMatch, 'i18n block found');
const I = iMatch ? JSON.parse(iMatch[1]) : { en: {}, zh: {} };
ok(Object.keys(I.en).sort().join() === Object.keys(I.zh).sort().join(), 'EN / 繁中 i18n keys match');
ok(/8 sourced starter cards/.test(I.en.status) && /8 張/.test(I.zh.status), 'STATUS pill matches the shipped pack (8 cards)');
ok(/Space live/.test(I.en.status) && /Space 已上線/.test(I.zh.status), 'STATUS pill says the Space is live');
ok(/Step 2 \(2026-12-07\)/.test(I.en.statusBody) && /第 2 步（2026-12-07）/.test(I.zh.statusBody), 'STATUS body records step 2');
ok(/Grilling is next/.test(I.en.status) && /No clinician has reviewed/.test(I.en.statusBody), 'STATUS names grilling next and admits no clinician review');
ok(!/No content cards are published yet/.test(page) && !/暫時未有內容卡出版/.test(page), 'STATUS no longer claims no cards are published');
ok(/done 2026-12-06/.test(I.en.road[0]) && /完成/.test(I.zh.road[0]), 'ROADMAP marks step 1 done');
ok(/done 2026-12-07/.test(I.en.road[1]) && /2026-12-07 完成/.test(I.zh.road[1]), 'ROADMAP marks step 2 done');
ok(!/done|完成/.test(I.en.road[2] + I.zh.road[2]), 'ROADMAP does not claim step 3');
ok(/property="og:image" content="https:\/\/openhealth\.dawnstudio\.app\/og\.png"/.test(page) && fs.existsSync(path.join(__dirname, 'og.png')), 'media card (og.png) linked and present');
ok(/rel="canonical"/.test(page), 'canonical link present');


// --- the shared Dawn Space module: load the exact pinned bytes, or fail loudly ---------------
// Storage rules come from https://dawnstudio.app/lib/dawn-space/v1/dawn-space.js (repo dawn-studio). This pin
// turns red the moment the shared copy changes, so every change there is re-read here before it is called fine.
// DAWN_SPACE_FILE=<path> tests against a local checkout; DAWN_SPACE_URL=<url> against a preview.
const SHARED_URL = 'https://dawnstudio.app/lib/dawn-space/v1/dawn-space.js';
const SHARED_MD5 = '49692b9e6639cc562293aa41bde9fea5';
function loadShared() {
  let src;
  if (process.env.DAWN_SPACE_FILE) src = fs.readFileSync(process.env.DAWN_SPACE_FILE);
  else src = require('child_process').execFileSync(process.execPath, ['-e',
    'fetch(process.argv[1],{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.arrayBuffer()}).then(b=>process.stdout.write(Buffer.from(b))).catch(e=>{console.error(e.message);process.exit(1)})',
    (process.env.DAWN_SPACE_URL || SHARED_URL) + '?v=' + Date.now()]);
  const md5 = require('crypto').createHash('md5').update(src).digest('hex');
  ok(md5 === SHARED_MD5, 'shared Dawn Space md5 ' + md5 + ' == pinned ' + SHARED_MD5);
  const m = { exports: {} };
  new Function('module', 'window', src.toString('utf8'))(m, undefined);
  return m.exports;
}
global.DawnSpace = loadShared();

// --- the Space (space.js) -----------------------------------------------------------
const S = require('./space.js');
const spaceSrc = fs.readFileSync(path.join(__dirname, 'space.js'), 'utf8');
const PUB = C.published(NOW);
ok(PUB.length === 8 && PUB.every(c => C.cardProblems(c, NOW).length === 0), 'published() = the 8 valid cards');
// one source: space.js holds no card text and no card id
C.CARDS.forEach(c => {
  ok(!spaceSrc.includes("'" + c.id + "'") && !spaceSrc.includes(c.en.title) && !spaceSrc.includes(c.zh.title), 'space.js holds no copy of card ' + c.id);
  c.en.ask.concat(c.zh.ask).forEach(q => ok(!spaceSrc.includes(q), 'space.js holds no copy of a question of ' + c.id));
});
// private: no network, no analytics
ok(!/fetch\(|sendBeacon|XMLHttpRequest|WebSocket|DA\.track|posthog|import\(/i.test(spaceSrc), 'space.js makes no network call and has no analytics');
// state transitions
let st = S.empty();
S.toggleCard(st, PUB[0]); S.togglePick(st, PUB[0].id, 1); S.togglePick(st, PUB[0].id, 0); S.setNote(st, PUB[0].id, '<b>x</b>');
ok(JSON.stringify(st.cards[PUB[0].id]) === JSON.stringify({ saved: PUB[0].checked, pick: [0, 1], note: '<b>x</b>' }), 'save card, tick two questions, note');
ok(JSON.stringify(S.parse(JSON.stringify(st))) === JSON.stringify(st), 'sheet round-trips through storage');
S.togglePick(st, PUB[0].id, 1); ok(st.cards[PUB[0].id].pick.join() === '0', 'untick a question');
S.setNote(st, PUB[0].id, 'x'.repeat(S.NOTE_MAX + 50)); ok(st.cards[PUB[0].id].note.length === S.NOTE_MAX, 'note is capped');
S.setNote(st, PUB[0].id, '<b>x</b>');
['en', 'zh'].forEach(l => {
  const h = S.renderHTML(st, PUB, l);
  ok(h.includes('&lt;b&gt;x&lt;/b&gt;') && !h.includes('<b>x</b>'), l + ': note is escaped');
  ok(h.includes('href="#card-' + PUB[0].id + '"'), l + ': saved card links to its card');
  ok(h.includes(PUB[0][l].ask[0]) && (h.match(/data-sp-pick=/g) || []).length === PUB[0][l].ask.length, l + ': questions come from cards.js');
  ok(!/<script/i.test(h), l + ': sheet contains no script');
  S.BRIDGES.forEach(b => ok(h.includes(b.url), l + ': bridge ' + b.id + ' shown'));
});
const toggled = S.toggleCard(JSON.parse(JSON.stringify(st)), PUB[0]);
ok(!toggled.cards[PUB[0].id], 'remove a saved card');
ok(/is empty/.test(S.renderHTML(S.empty(), PUB, 'en')) && /data-sp-print disabled/.test(S.renderHTML(S.empty(), PUB, 'en')), 'empty sheet says so and print is disabled');
// a card updated after it was saved is flagged
const st2 = JSON.parse(JSON.stringify(st)); st2.cards[PUB[0].id].saved = '2026-01-01';
ok(S.view(st2, PUB).rows[0].updated && /updated since you saved/.test(S.renderHTML(st2, PUB, 'en')), 'card updated since saved is flagged');
ok(!S.view(st, PUB).rows[0].updated, 'unchanged card is not flagged');
// orphans kept and counted
const st3 = JSON.parse(JSON.stringify(st)); st3.cards['gone-card'] = { saved: '2026-12-06', pick: [0], note: '' };
ok(S.view(st3, PUB).orphans.join() === 'gone-card' && /no longer published/.test(S.renderHTML(st3, PUB, 'en')) && !!st3.cards['gone-card'], 'orphan kept and counted');
// out-of-range ticks are ignored, not rendered
const st4 = JSON.parse(JSON.stringify(st)); st4.cards[PUB[0].id].pick = [0, 99];
ok(S.view(st4, PUB).rows[0].pick.join() === '0', 'out-of-range tick ignored');
// malformed storage refused whole
['{', '[]', '{"v":2,"cards":{}}', '{"v":1}', '{"v":1,"cards":[]}', '{"v":1,"cards":{"Bad Id":{"saved":"2026-12-06","pick":[],"note":""}}}',
 '{"v":1,"cards":{"x":{"saved":"yesterday","pick":[],"note":""}}}', '{"v":1,"cards":{"x":{"saved":"2026-12-06","pick":[-1],"note":""}}}',
 '{"v":1,"cards":{"x":{"saved":"2026-12-06","pick":[1.5],"note":""}}}', '{"v":1,"cards":{"x":{"saved":"2026-12-06","pick":[],"note":5}}}',
 '{"v":1,"cards":{"x":{"saved":"2026-12-06","pick":[],"note":"' + 'a'.repeat(S.NOTE_MAX + 1) + '"}}}'
].forEach((t, i) => { let threw = false; try { S.parse(t); } catch (e) { threw = true; } ok(threw, 'malformed sheet #' + i + ' refused'); });
ok(JSON.stringify(S.parse(null)) === JSON.stringify(S.empty()) && JSON.stringify(S.parse('')) === JSON.stringify(S.empty()), 'no stored sheet = empty sheet');
ok(Object.keys(S.UI.en).sort().join() === Object.keys(S.UI.zh).sort().join(), 'space EN / 繁中 strings match');
// mount in a fake DOM: blocked storage is detected and warned, bad storage is not overwritten
function fakeEnv(storage) {
  const body = { innerHTML: '' };
  const doc = { getElementById: id => id === 'space-body' ? body : null, querySelectorAll: () => [], querySelector: () => null, addEventListener() {} };
  return { doc, body, win: { localStorage: storage, print() {}, confirm: () => true } };
}
const blocked = { setItem() { throw new Error('blocked'); }, getItem() { throw new Error('blocked'); }, removeItem() {} };
const e1 = fakeEnv(blocked); S.mount(e1.doc, e1.win, () => 'en', () => PUB).draw();
ok(/blocking storage/.test(e1.body.innerHTML), 'blocked storage is detected and the reader warned');
const mem = { d: { [S.KEY]: '{broken' }, setItem(k, v) { this.d[k] = v; }, getItem(k) { return k in this.d ? this.d[k] : null; }, removeItem(k) { delete this.d[k]; } };
const e2 = fakeEnv(mem); S.mount(e2.doc, e2.win, () => 'zh', () => PUB).draw();
ok(/讀唔到/.test(e2.body.innerHTML) && mem.d[S.KEY] === '{broken', 'unreadable sheet is reported and left untouched');
ok(/data-sp-forget>/.test(e2.body.innerHTML), 'unreadable sheet: clear (the stated recovery) stays enabled');
ok(/data-sp-forget disabled/.test(S.renderHTML(S.empty(), PUB, 'en')), 'empty, readable sheet: nothing to clear');
// page wiring
ok(/<script src="\/space\.js"><\/script>/.test(page) && page.indexOf('/cards.js') < page.indexOf('/space.js'), 'page loads space.js after cards.js');
ok(page.includes('<script src="' + SHARED_URL + '"></script>') && page.indexOf(SHARED_URL) < page.indexOf('src="/space.js"'), 'page loads the one shared Dawn Space module (by URL, never a copy) before space.js');
ok(S.KEY === 'openhealth-space-v1', 'storage key unchanged since step 2: no reader loses their sheet');
ok(/DS\.openStore\(/.test(spaceSrc) && !/getItem\(KEY\)|setItem\(KEY/.test(spaceSrc), 'storage rules come from the shared module, not a private copy');
ok(/getElementById\('space-body'\)/.test(spaceSrc) && /could not load/.test(spaceSrc), 'if the shared module fails to load, the sheet says so');
ok(/id="space"/.test(page) && /id="space-body"/.test(page) && /href="#space"/.test(page), 'page has the #space section and a link to it');
ok(/OpenHealthSpace\.mount\(/.test(page) && /OpenHealthCards\.published\(/.test(page) && /SPACE\.draw\(\)/.test(page), 'page mounts the Space on published cards and redraws on language switch');
ok(/@media print/.test(page), 'sheet has a print layout');
['en', 'zh'].forEach(l => ok((C.renderHTML(l, NOW).match(/class="src review"/g) || []).length === 8, l + ': every card states it is not yet clinician-reviewed'));

// --- live --------------------------------------------------------------------------------
async function live() {
  const md5 = b => crypto.createHash('md5').update(b).digest('hex');
  const base = process.env.OPENHEALTH_BASE || 'https://openhealth.dawnstudio.app/';
  for (const f of ['index.html', 'cards.js', 'space.js']) {
    const r = await fetch(base + (f === 'index.html' ? '' : f) + '?v=' + Date.now(), { cache: 'no-store' });
    const body = Buffer.from(await r.arrayBuffer());
    ok(r.status === 200, 'live ' + f + ' 200: ' + r.status);
    const local = md5(fs.readFileSync(path.join(__dirname, f)));
    ok(md5(body) === local, 'live ' + f + ' md5 ' + md5(body) + ' == repo ' + local);
  }
  { const r = await fetch(SHARED_URL + '?v=' + Date.now(), { cache: 'no-store' }); const b = Buffer.from(await r.arrayBuffer());
    ok(r.status === 200 && md5(b) === SHARED_MD5, 'live shared Dawn Space ' + r.status + ' md5 ' + md5(b) + ' == pinned ' + SHARED_MD5); }
  // bridges: each sibling page still has the anchor we link to
  for (const b of S.BRIDGES) {
    const u = new URL(b.url), anchor = u.hash.slice(1);
    const r = await fetch(u.origin + u.pathname + u.search, { cache: 'no-store' });
    const t = await r.text();
    ok(r.status === 200 && t.includes('id="' + anchor + '"'), 'bridge ' + b.id + ' live with #' + anchor);
  }
}

(process.argv.includes('--live') ? live() : Promise.resolve()).catch(e => ok(false, 'live: ' + e.message)).then(() => {
  console.log(passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
});
