/* OpenHealth — the Space (roadmap step 2).
 *
 * "My appointment sheet": a private, device-only home where a reader keeps the cards that matter
 * to them, ticks the questions they want to bring to a clinician, adds a note, and prints the sheet.
 *
 * Rules (test.js fails if any breaks):
 *  - One source: cards and questions are read from OpenHealthCards (cards.js). This file stores only
 *    card ids, question indexes, the card's `checked` date at save time, and the reader's own note.
 *    It holds no card text.
 *  - Private: stored only in this browser's localStorage under KEY. No network call, no analytics.
 *  - A card updated after it was saved is flagged ("updated since you saved") so ticks are re-read.
 *  - A saved card that no longer exists is kept and counted (orphan), never silently dropped.
 *  - Bad stored data is refused whole; the reader is told and nothing is overwritten.
 * Storage rules come from the one shared Dawn Space module (https://dawnstudio.app/lib/dawn-space/v1/dawn-space.js,
 * repo dawn-studio, owned by lib/dawn-space/v1/dawn-space.test.js): device-local store under KEY, blocked
 * storage detected, unreadable data never overwritten, orphans counted, escaping. This file keeps only what is
 * OpenHealth's own: the appointment-sheet entry (card, ticked questions, saved date, note), its strings, bridges
 * and print. test.js pins the shared module's MD5.
 * Plain script, no build, no dependencies. Exposes window.OpenHealthSpace and module.exports.
 */
(function (root) {
  'use strict';
  var DS = (root && root.DawnSpace) || (typeof globalThis !== 'undefined' && globalThis.DawnSpace);
  if (!DS) { // the shared module did not load: say so where the sheet would be, never fail silently
    var el = root && root.document && root.document.getElementById('space-body');
    if (el) el.innerHTML = '<p class="sp-warn" role="status">The appointment sheet could not load (dawnstudio.app unreachable). Nothing on this device was changed — reload to try again. ／ 覆診紙載入唔到（連唔到 dawnstudio.app）。呢部裝置上嘅資料冇改過——重新載入再試。</p>';
    return;
  }

  var KEY = 'openhealth-space-v1';
  var NOTE_MAX = 2000;

  // Sibling Dawn spaces this one hands off to (live-checked by `node test.js --live`).
  var BRIDGES = [
    { id: 'openlaw-will', hall: 'si', url: 'https://openlaw.dawnstudio.app/?place=hk#hk-will',
      en: 'OpenLaw — making a will (Hong Kong)', zh: 'OpenLaw — 訂立遺囑（香港）' },
    { id: 'openinsurance-space', hall: 'si', url: 'https://openinsurance.dawnstudio.app/#space',
      en: 'OpenInsurance — your family’s cover notebook', zh: 'OpenInsurance — 家庭保障筆記' }
  ];

  var UI = {
    en: {
      empty: 'Your sheet is empty. On any card above, choose “Add to my sheet”.',
      add: 'Add to my sheet', added: 'On my sheet', remove: 'Remove',
      pick: 'Questions to bring', note: 'My note (symptoms, dates, medicines I take)',
      updated: 'This card was updated since you saved it — re-read your ticks.',
      orphan: function (n) { return n === 1 ? '1 saved card is no longer published. It is kept here until you clear the sheet.' : n + ' saved cards are no longer published. They are kept here until you clear the sheet.'; },
      print: 'Print my sheet', forget: 'Clear my sheet on this device',
      confirm: 'Clear your appointment sheet on this device? This cannot be undone.',
      noStore: 'This browser is blocking storage, so your sheet will not be kept after you close the page.',
      bad: 'Your saved sheet could not be read, so it was left untouched. Clearing the sheet starts a fresh one.',
      count: function (c, q) { return c + (c === 1 ? ' card' : ' cards') + ' · ' + q + (q === 1 ? ' question' : ' questions') + ' ticked'; },
      privacy: 'Private to this device. Not a medical record, not advice for you personally.',
      bridgesH: 'Related Dawn spaces', open: 'Open card'
    },
    zh: {
      empty: '覆診紙仲係空嘅。喺上面任何一張卡揀「加入覆診紙」。',
      add: '加入覆診紙', added: '已加入', remove: '移除',
      pick: '想問嘅問題', note: '我嘅備註（徵狀、日期、正在食嘅藥）',
      updated: '呢張卡喺你儲存之後更新過——請再睇一次你剔咗嘅問題。',
      orphan: function (n) { return '有 ' + n + ' 張已儲存嘅卡已經冇再出版。會保留喺度，直至你清除覆診紙。'; },
      print: '列印覆診紙', forget: '清除呢部裝置上嘅覆診紙',
      confirm: '確定清除呢部裝置上嘅覆診紙？清除後無法復原。',
      noStore: '呢個瀏覽器封鎖咗儲存，關閉頁面之後覆診紙唔會保留。',
      bad: '讀唔到你儲存咗嘅覆診紙，所以冇改動佢。清除覆診紙就可以重新開始。',
      count: function (c, q) { return c + ' 張卡 · 剔咗 ' + q + ' 條問題'; },
      privacy: '只存喺呢部裝置。唔係病歷，亦唔係針對你個人嘅醫療建議。',
      bridgesH: '相關 Dawn 空間', open: '打開卡'
    }
  };

  var esc = DS.esc;
  function empty() { return { v: 1, cards: {} }; }
  function isDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }

  // Parse stored text into a state. Throws on anything malformed (refused whole, never half-loaded).
  function parse(text) {
    if (text == null || text === '') return empty();
    var s = JSON.parse(text);
    if (!s || typeof s !== 'object' || s.v !== 1 || !s.cards || typeof s.cards !== 'object' || Array.isArray(s.cards)) throw new Error('not a v1 sheet');
    Object.keys(s.cards).forEach(function (id) {
      var e = s.cards[id];
      if (!/^[a-z0-9-]+$/.test(id)) throw new Error('bad card id');
      if (!e || typeof e !== 'object') throw new Error('bad entry ' + id);
      if (!isDate(e.saved)) throw new Error('bad saved date ' + id);
      if (!Array.isArray(e.pick) || !e.pick.every(function (i) { return i === (i | 0) && i >= 0; })) throw new Error('bad pick ' + id);
      if (typeof e.note !== 'string' || e.note.length > NOTE_MAX) throw new Error('bad note ' + id);
    });
    return s;
  }

  function byId(cards, id) { for (var i = 0; i < cards.length; i++) if (cards[i].id === id) return cards[i]; return null; }

  function toggleCard(s, card) {
    if (s.cards[card.id]) delete s.cards[card.id];
    else s.cards[card.id] = { saved: card.checked, pick: [], note: '' };
    return s;
  }
  function togglePick(s, id, i) {
    var e = s.cards[id]; if (!e) return s;
    var k = e.pick.indexOf(i);
    if (k >= 0) e.pick.splice(k, 1); else { e.pick.push(i); e.pick.sort(function (a, b) { return a - b; }); }
    return s;
  }
  function setNote(s, id, text) { if (s.cards[id]) s.cards[id].note = String(text).slice(0, NOTE_MAX); return s; }

  // What the sheet shows: rows in pack order, plus orphans (saved ids no longer published).
  function view(s, cards) {
    var rows = [], orphans = [];
    cards.forEach(function (c) {
      var e = s.cards[c.id]; if (!e) return;
      rows.push({ card: c, pick: e.pick.filter(function (i) { return i < c.en.ask.length; }), note: e.note, updated: e.saved !== c.checked });
    });
    var ids = cards.map(function (c) { return c.id; });
    Object.keys(s.cards).forEach(function (id) { if (ids.indexOf(id) < 0) orphans.push(id); });
    var q = rows.reduce(function (n, r) { return n + r.pick.length; }, 0);
    return { rows: rows, orphans: orphans, questions: q };
  }

  // The Space section body. `cards` = the published cards (OpenHealthCards.published(now)).
  function renderHTML(s, cards, l, flags) {
    l = l === 'zh' ? 'zh' : 'en';
    var u = UI[l], v = view(s, cards), out = '';
    flags = flags || {};
    if (flags.noStore) out += '<p class="sp-warn" role="status">' + esc(u.noStore) + '</p>';
    if (flags.bad) out += '<p class="sp-warn" role="status">' + esc(u.bad) + '</p>';
    out += '<p class="sp-count" aria-live="polite">' + esc(u.count(v.rows.length, v.questions)) + '</p>';
    if (!v.rows.length) out += '<p class="sp-empty">' + esc(u.empty) + '</p>';
    v.rows.forEach(function (r) {
      var c = r.card, t = c[l];
      out += '<article class="sp-row" data-sp-row="' + esc(c.id) + '">' +
        '<div class="sp-top"><h3><a href="#card-' + esc(c.id) + '">' + esc(t.title) + '</a></h3>' +
        '<button type="button" class="sp-btn sp-quiet" data-sp-toggle="' + esc(c.id) + '">' + esc(u.remove) + '</button></div>' +
        (r.updated ? '<p class="sp-warn">' + esc(u.updated) + '</p>' : '') +
        '<fieldset><legend>' + esc(u.pick) + '</legend>' +
        t.ask.map(function (q, i) {
          var on = r.pick.indexOf(i) >= 0;
          return '<label class="sp-q' + (on ? ' on' : '') + '"><input type="checkbox" data-sp-pick="' + esc(c.id) + '" data-i="' + i + '"' + (on ? ' checked' : '') + '> <span>' + esc(q) + '</span></label>';
        }).join('') + '</fieldset>' +
        '<label class="sp-note"><span>' + esc(u.note) + '</span><textarea rows="3" maxlength="' + NOTE_MAX + '" data-sp-note="' + esc(c.id) + '">' + esc(r.note) + '</textarea></label>' +
        '</article>';
    });
    if (v.orphans.length) out += '<p class="sp-warn">' + esc(u.orphan(v.orphans.length)) + '</p>';
    out += '<div class="sp-actions"><button type="button" class="sp-btn" data-sp-print' + (v.rows.length ? '' : ' disabled') + '>' + esc(u.print) + '</button>' +
      '<button type="button" class="sp-btn sp-quiet" data-sp-forget' + (Object.keys(s.cards).length || flags.bad ? '' : ' disabled') + '>' + esc(u.forget) + '</button></div>' +
      '<p class="sp-privacy">' + esc(u.privacy) + '</p>' +
      '<h3 class="sp-bridges-h">' + esc(u.bridgesH) + '</h3><ul class="sp-bridges">' +
      BRIDGES.map(function (b) { return '<li><a href="' + esc(b.url) + '" rel="noopener">' + esc(b[l]) + '</a></li>'; }).join('') + '</ul>';
    return out;
  }

  // ---- browser wiring -------------------------------------------------------------------------
  function mount(doc, win, getLang, getCards) {
    var ls; try { ls = win.localStorage; } catch (e) { ls = null; }
    if (!ls) ls = { getItem: function () { throw new Error('blocked'); }, setItem: function () { throw new Error('blocked'); }, removeItem: function () {} };
    var store = DS.openStore(ls, KEY, function (t) { try { return { state: parse(t) }; } catch (e) { return { error: e.message }; } }, empty);
    var state = store.load(), bad = store.bad, noStore = !store.persistent;

    function save() { if (!bad && !noStore && !store.save(state)) noStore = true; }
    function decorate() {
      var l = getLang(), u = UI[l];
      Array.prototype.forEach.call(doc.querySelectorAll('article.hc[data-card]'), function (a) {
        var id = a.getAttribute('data-card'), on = !!state.cards[id];
        var b = a.querySelector('[data-sp-toggle]');
        if (!b) { b = doc.createElement('button'); b.type = 'button'; b.className = 'sp-btn sp-add'; b.setAttribute('data-sp-toggle', id); a.appendChild(b); }
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.textContent = on ? u.added : u.add;
      });
    }
    function draw() {
      var el = doc.getElementById('space-body'); if (!el) return;
      el.innerHTML = renderHTML(state, getCards(), getLang(), { bad: bad, noStore: noStore });
      decorate();
    }
    doc.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-sp-toggle],[data-sp-print],[data-sp-forget]') : null;
      if (!t) return;
      if (t.hasAttribute('data-sp-toggle')) {
        var c = byId(getCards(), t.getAttribute('data-sp-toggle'));
        if (c) toggleCard(state, c); else delete state.cards[t.getAttribute('data-sp-toggle')];
        save(); draw();
      } else if (t.hasAttribute('data-sp-print')) {
        win.print();
      } else if (t.hasAttribute('data-sp-forget')) {
        if (!win.confirm(UI[getLang()].confirm)) return;
        state = empty(); bad = false;
        store.clear();
        draw();
      }
    });
    doc.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t && t.hasAttribute && t.hasAttribute('data-sp-pick')) {
        togglePick(state, t.getAttribute('data-sp-pick'), +t.getAttribute('data-i'));
        save();
        var lab = t.closest('label'); if (lab) lab.classList.toggle('on', t.checked);
        var cnt = doc.querySelector('.sp-count'), v = view(state, getCards());
        if (cnt) cnt.textContent = UI[getLang()].count(v.rows.length, v.questions);
      }
    });
    doc.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t && t.hasAttribute && t.hasAttribute('data-sp-note')) { setNote(state, t.getAttribute('data-sp-note'), t.value); save(); }
    });
    return { draw: draw, state: function () { return state; } };
  }

  var api = { KEY: KEY, NOTE_MAX: NOTE_MAX, BRIDGES: BRIDGES, UI: UI, empty: empty, parse: parse,
    toggleCard: toggleCard, togglePick: togglePick, setNote: setNote, view: view, renderHTML: renderHTML, mount: mount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpenHealthSpace = api;
})(this);
