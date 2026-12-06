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
ok(!/No content cards are published yet/.test(page) && !/暫時未有內容卡出版/.test(page), 'STATUS no longer claims no cards are published');
ok(/done 2026-12-06/.test(I.en.road[0]) && /完成/.test(I.zh.road[0]), 'ROADMAP marks step 1 done');
ok(/property="og:image" content="https:\/\/openhealth\.dawnstudio\.app\/og\.png"/.test(page) && fs.existsSync(path.join(__dirname, 'og.png')), 'media card (og.png) linked and present');
ok(/rel="canonical"/.test(page), 'canonical link present');

// --- live --------------------------------------------------------------------------------
async function live() {
  const md5 = b => crypto.createHash('md5').update(b).digest('hex');
  const base = 'https://openhealth.dawnstudio.app/';
  for (const f of ['index.html', 'cards.js']) {
    const r = await fetch(base + (f === 'index.html' ? '' : f) + '?v=' + Date.now(), { cache: 'no-store' });
    const body = Buffer.from(await r.arrayBuffer());
    ok(r.status === 200, 'live ' + f + ' 200: ' + r.status);
    const local = md5(fs.readFileSync(path.join(__dirname, f)));
    ok(md5(body) === local, 'live ' + f + ' md5 ' + md5(body) + ' == repo ' + local);
  }
}

(process.argv.includes('--live') ? live() : Promise.resolve()).catch(e => ok(false, 'live: ' + e.message)).then(() => {
  console.log(passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
});
