/* God's Kingdom: Universal Bible & Visual Learning
   One static app. Data: data/*.json (canonical) or js/data.js (embedded copy, used when opened as a local file). */
(function () {
  'use strict';
  var TILE_WORD = { creation: 'Origin', neighbor: 'Fellow', golden: 'Golden', mercy: 'Pardon', charity: 'Giving', humility: 'Humble', peace: 'Accord', prayer: 'Prayer', justice: 'Equity', light: 'Beacon' }; /* one-word, 6-letter tile labels; full names kept in aria-label/title */

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var DATA = null, TRAD = {}, THEME = {}, BYTHEME = {};
  var TABS = ['learn', 'map', 'read', 'add'];
  var state = {
    tab: 'learn',
    lesson: null, step: 0, learnBible: 'web',
    readTheme: 'creation', readBible: 'both', hidden: {},
    focusTrad: null
  };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };

  /* ---------- data ---------- */
  function loadData() {
    var proto = location.protocol;
    if (proto === 'http:' || proto === 'https:') {
      return Promise.all(['traditions', 'themes', 'passages'].map(function (n) {
        return fetch('data/' + n + '.json').then(function (r) { if (!r.ok) throw new Error(n); return r.json(); });
      })).then(function (a) { return { traditions: a[0].traditions, themes: a[1].themes, passages: a[2].passages }; })
        .catch(function () { return window.UB_DATA; });
    }
    return Promise.resolve(window.UB_DATA);
  }
  function index(d) {
    DATA = d;
    d.traditions.forEach(function (t) { TRAD[t.id] = t; });
    d.themes.forEach(function (t) { THEME[t.id] = t; BYTHEME[t.id] = {}; });
    d.passages.forEach(function (p) { (BYTHEME[p.theme][p.tradition] = BYTHEME[p.theme][p.tradition] || []).push(p); });
  }
  function trName(trad, id) { var t = TRAD[trad].translations.filter(function (x) { return x.id === id; })[0]; return t || { name: id }; }
  function fillNote(theme, trad) {
    var n = THEME[theme].toFill && THEME[theme].toFill[trad];
    return n || 'To fill. No clear parallel has been chosen from this tradition yet.';
  }
  function versionsFor(p, mode) {
    if (p.tradition !== 'bible' || mode === 'both') return p.versions;
    return p.versions.filter(function (v) { return v.translation === mode; });
  }

  /* ---------- tooltips ---------- */
  /* one delegated tooltip handler for every [data-bs-toggle="tooltip"]; survives re-rendering */
  function clearTips() { $$('.tooltip').forEach(function (n) { n.remove(); }); }
  function initTips() {
    if (!window.bootstrap || !window.bootstrap.Tooltip) return;
    new window.bootstrap.Tooltip(document.body, { selector: '[data-bs-toggle="tooltip"]', trigger: 'hover focus', container: 'body' });
  }
  function tip(text) { return 'data-bs-toggle="tooltip" data-bs-title="' + esc(text) + '"'; }

  /* ---------- read aloud ---------- */
  var synth = window.speechSynthesis, speakingBtn = null;
  function stopSpeaking() {
    if (synth) synth.cancel();
    if (speakingBtn) { speakingBtn.setAttribute('aria-pressed', 'false'); setSpeakLabel(speakingBtn, false); }
    speakingBtn = null;
  }
  function setSpeakLabel(btn, on) {
    btn.innerHTML = on ? '<i class="fa-solid fa-stop" aria-hidden="true"></i> Stop' : '<i class="fa-solid fa-volume-high" aria-hidden="true"></i> Read aloud';
  }
  function speak(btn) {
    if (!synth) return;
    if (speakingBtn === btn) { stopSpeaking(); return; }
    stopSpeaking();
    var u = new SpeechSynthesisUtterance(btn.getAttribute('data-say'));
    u.lang = 'en-US'; u.rate = 0.85;
    var done = function () { if (speakingBtn === btn) { speakingBtn = null; btn.setAttribute('aria-pressed', 'false'); setSpeakLabel(btn, false); } };
    u.onend = done; u.onerror = done;
    speakingBtn = btn; btn.setAttribute('aria-pressed', 'true'); setSpeakLabel(btn, true);
    synth.speak(u);
  }
  function speakBtn(text, label) {
    var say = String(text).replace(/\s+/g, ' ');
    if (!synth) return '<button type="button" class="btn-speak" disabled aria-label="Read aloud is not available in this browser" ' + tip('Read aloud is not available in this browser') + '><i class="fa-solid fa-volume-xmark" aria-hidden="true"></i> Read aloud</button>';
    return '<button type="button" class="btn-speak" data-act="speak" aria-pressed="false" data-say="' + esc(say) + '" aria-label="Read aloud: ' + esc(label || 'this passage') + '"><i class="fa-solid fa-volume-high" aria-hidden="true"></i> Read aloud</button>';
  }

  /* ---------- shared pieces ---------- */
  function tradBadge(t, cls) {
    return '<span class="' + (cls || 'trad-badge') + '" style="color:' + t.color + '"><i class="fa-solid ' + t.icon + '" aria-hidden="true"></i></span>';
  }
  function bibleSwitch(mode, name, allowBoth) {
    var opts = [['kjv', 'KJV'], ['web', 'WEB']].concat(allowBoth ? [['both', 'Both']] : []);
    return '<div class="seg" role="group" aria-label="Bible translation">' + opts.map(function (o) {
      return '<button type="button" data-act="' + name + '" data-val="' + o[0] + '" aria-pressed="' + (mode === o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function passageHtml(p, mode, size) {
    var vs = versionsFor(p, mode);
    var out = '<div class="passage"><div class="d-flex flex-wrap align-items-baseline gap-2 mb-1"><span class="ref">' + esc(p.ref) + '</span></div>';
    vs.forEach(function (v) {
      var tr = trName(p.tradition, v.translation);
      out += '<div class="mb-3"><div class="tr-name mb-1">' + esc(tr.name) + '</div>' +
        '<blockquote class="quote ' + (size || '') + '" lang="en">' + esc(v.text) + '</blockquote>' +
        '<div class="d-flex flex-wrap gap-2 align-items-center mt-2">' +
        speakBtn(p.ref + '. ' + v.text, p.ref + ', ' + tr.name) +
        '<a class="btn-plain" href="' + esc(v.url) + '" target="_blank" rel="noopener" ' + tip('Open the source for ' + p.ref) + '><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Source<span class="visually-hidden"> for ' + esc(p.ref) + ' (' + esc(tr.name) + '), opens in a new tab</span></a>' +
        '</div></div>';
    });
    out += '<button type="button" class="btn-plain" data-act="verse" data-id="' + p.id + '" ' + tip('See this passage with its exact reference, translation and source') + '><i class="fa-solid fa-magnifying-glass-plus" aria-hidden="true"></i> Verse view<span class="visually-hidden">: ' + esc(p.ref) + '</span></button>';
    if (p.note) out += '<p class="small text-body-secondary mt-2 mb-0"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> ' + esc(p.note) + '</p>';
    return out + '</div>';
  }
  function fillHtml(theme, trad) {
    return '<p class="mb-0"><span class="badge-fill"><i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> to fill</span></p>' +
      '<p class="mt-2 mb-0 text-body-secondary">' + esc(fillNote(theme, trad)) + '</p>';
  }

  /* ---------- LEARN ---------- */
  function renderLearn() {
    var el = $('#panel-learn');
    if (!state.lesson) {
      el.innerHTML =
        '<h2 class="page-title" tabindex="-1"><i class="fa-solid fa-eye" aria-hidden="true"></i> Learn by seeing</h2>' +
        '<p class="lead-s fs-5">Pick a lesson. Each one is a big picture, a few plain words, and then the real words from each tradition, one at a time. Go at your own pace. There is no wrong place to start.</p>' +
        '<div class="lesson-grid" role="list">' + DATA.themes.map(function (t, i) {
          return '<div role="listitem"><button type="button" class="lesson-tile w-100" data-act="lesson" data-id="' + t.id + '" aria-label="' + esc(t.title) + '" title="' + esc(t.title) + '"><span class="num">Lesson ' + (i + 1) + '</span><i class="fa-solid ' + t.icon + '" aria-hidden="true"></i><span>' + esc(TILE_WORD[t.id] || t.title) + '</span></button></div>';
        }).join('') + '</div>' +
        '<p class="mt-4 small text-body-secondary"><i class="fa-solid fa-volume-high" aria-hidden="true"></i> Every lesson has a Read aloud button that speaks the words for you.</p>';
      return;
    }
    var t = THEME[state.lesson], tradIds = DATA.traditions.map(function (x) { return x.id; });
    var total = tradIds.length + 1, s = state.step, idx = DATA.themes.indexOf(t);
    var body = '';
    if (s === 0) {
      body =
        '<div class="row g-4 align-items-center">' +
        '<div class="col-12 col-md-5"><div class="picture-card" role="img" aria-label="Picture for ' + esc(t.title) + '">' + t.picture.map(function (c) { return '<i class="fa-solid ' + c + '" aria-hidden="true"></i>'; }).join('') + '</div></div>' +
        '<div class="col-12 col-md-7"><div class="big-icon mb-2"><i class="fa-solid ' + t.icon + '" aria-hidden="true"></i></div>' +
        '<h3 class="page-title mb-2">' + esc(t.title) + '</h3>' +
        '<p class="org-label mb-1"><i class="fa-solid fa-sitemap" aria-hidden="true"></i> Plain words, organized by Concepts</p>' +
        '<p class="plain-words">' + esc(t.plain) + '</p>' +
        speakBtn(t.title + '. ' + t.plain, 'the lesson summary') + '</div></div>' +
        '<p class="mt-4 mb-0 fs-5"><i class="fa-solid fa-arrow-right" aria-hidden="true"></i> Next, read what each tradition says in its own words.</p>';
    } else {
      var tid = tradIds[s - 1], tr = TRAD[tid], ps = (BYTHEME[t.id][tid] || []);
      body =
        '<div class="d-flex align-items-center gap-3 mb-3">' + tradBadge(tr) +
        '<div><h3 class="page-title mb-0">' + esc(tr.name) + '</h3><p class="mb-0 text-body-secondary">' + esc(tr.blurb) + '</p></div></div>';
      if (tid === 'bible' && ps.length) body += '<div class="mb-3"><span class="me-2 fw-bold">Translation:</span>' + bibleSwitch(state.learnBible, 'learn-bible', false) + '</div>';
      body += ps.length ? ps.map(function (p) { return passageHtml(p, state.learnBible); }).join('') : fillHtml(t.id, tid);
    }
    el.innerHTML =
      '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">' +
      '<button type="button" class="btn-big secondary" data-act="lessons-home"><i class="fa-solid fa-grip" aria-hidden="true"></i> All lessons</button>' +
      '<div class="text-end"><p class="mb-1 fw-bold" id="step-count">Lesson ' + (idx + 1) + ': ' + esc(t.title) + '. Step ' + (s + 1) + ' of ' + total + '</p>' +
      '<ol class="progress-dots justify-content-end" aria-hidden="true">' + Array.apply(null, Array(total)).map(function (_, i) { return '<li class="' + (i < s ? 'done' : i === s ? 'now' : '') + '"></li>'; }).join('') + '</ol></div></div>' +
      '<div class="step-card" id="step-card" tabindex="-1" aria-live="polite">' + body + '</div>' +
      '<div class="step-nav"><button type="button" class="btn-big secondary" data-act="back" ' + (s === 0 ? 'disabled' : '') + '><i class="fa-solid fa-chevron-left" aria-hidden="true"></i> Back</button>' +
      (s < total - 1
        ? '<button type="button" class="btn-big" data-act="next">Next <i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>'
        : '<button type="button" class="btn-big" data-act="finish"><i class="fa-solid fa-flag-checkered" aria-hidden="true"></i> ' + (idx < DATA.themes.length - 1 ? 'Next lesson' : 'All lessons') + '</button>') + '</div>';
  }

  /* ---------- MAP ---------- */
  function renderMap() {
    var el = $('#panel-map');
    var head = DATA.traditions.map(function (t) {
      return '<th scope="col" style="color:' + t.color + '"><i class="fa-solid ' + t.icon + '" aria-hidden="true"></i><span style="color:var(--ub-text)">' + esc(t.short) + '</span></th>';
    }).join('');
    var rows = DATA.themes.map(function (th) {
      var cells = DATA.traditions.map(function (t) {
        var ps = BYTHEME[th.id][t.id] || [];
        if (ps.length) return '<td><button type="button" class="map-cell" data-act="map-go" data-theme="' + th.id + '" data-trad="' + t.id + '" ' + tip(th.title + ' in ' + t.short + ': ' + ps.map(function (p) { return p.ref; }).join('; ')) + ' aria-label="' + esc(th.title + ', ' + t.short + ': a parallel is here, ' + ps.length + (ps.length === 1 ? ' passage' : ' passages') + '. Open to read.') + '"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> ' + ps.length + '</button></td>';
        return '<td><button type="button" class="map-cell fill" data-act="map-go" data-theme="' + th.id + '" data-trad="' + t.id + '" ' + tip(fillNote(th.id, t.id)) + ' aria-label="' + esc(th.title + ', ' + t.short + ': to fill. Open to read why.') + '"><i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> to fill</button></td>';
      }).join('');
      return '<tr><th scope="row"><button type="button" class="btn-plain border-0 p-0 bg-transparent text-start" data-act="lesson" data-id="' + th.id + '" ' + tip('Open the lesson: ' + th.title) + '><i class="fa-solid ' + th.icon + '" aria-hidden="true" style="color:var(--ub-accent)"></i> ' + esc(th.title) + '</button></th>' + cells + '</tr>';
    }).join('');
    el.innerHTML =
      '<h2 class="page-title"><i class="fa-solid fa-table-cells" aria-hidden="true"></i> Common threads</h2>' +
      '<p class="lead-s fs-5">Each row is a theme. Each column is a tradition. A check mark means a passage is here to read next to the others. "To fill" means we have not yet found a clear match, so we leave it empty instead of guessing. Themes are organized by Concepts.</p>' +
      '<p class="legend"><span><i class="fa-solid fa-circle-check" style="color:var(--ub-ok)" aria-hidden="true"></i> number of passages</span><span><i class="fa-solid fa-hourglass-half" style="color:var(--ub-fill)" aria-hidden="true"></i> to fill</span></p>' +
      '<div class="table-responsive"><table class="map-table"><caption class="visually-hidden">Themes by tradition. Each cell opens the passages or the reason it is still to fill.</caption><thead><tr><th scope="col">Theme</th>' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  /* ---------- READ ---------- */
  function renderRead() {
    var el = $('#panel-read'), t = THEME[state.readTheme];
    var pills = DATA.themes.map(function (th) {
      return '<button type="button" class="btn-chip" data-act="read-theme" data-id="' + th.id + '" aria-pressed="' + (th.id === state.readTheme) + '"><i class="fa-solid ' + th.icon + '" aria-hidden="true"></i> ' + esc(th.title) + '</button>';
    }).join('');
    var chips = DATA.traditions.map(function (tr) {
      var on = !state.hidden[tr.id];
      return '<button type="button" class="btn-chip trad" data-act="read-trad" data-id="' + tr.id + '" aria-pressed="' + on + '" ' + tip((on ? 'Hide ' : 'Show ') + tr.name + ' (' + tr.translations.map(function (x) { return x.name; }).join(', ') + ')') + '><i class="fa-solid ' + tr.icon + '" aria-hidden="true"></i> ' + esc(tr.short) + '</button>';
    }).join('');
    var cols = DATA.traditions.filter(function (tr) { return !state.hidden[tr.id]; }).map(function (tr) {
      var ps = BYTHEME[t.id][tr.id] || [];
      return '<div class="col-12 col-md-6 col-xl-4"><article class="ub-card col-card ' + (ps.length ? '' : 'is-fill') + (state.focusTrad === tr.id ? ' focus-hit' : '') + '" aria-labelledby="h-' + tr.id + '">' +
        '<header><span style="color:' + tr.color + '"><i class="fa-solid ' + tr.icon + '" aria-hidden="true"></i></span><div><h3 class="h5 mb-0" id="h-' + tr.id + '">' + esc(tr.name) + '</h3><span class="tr-name">' + esc(tr.translations.map(function (x) { return x.name; }).join(' and ')) + '</span></div></header>' +
        (ps.length ? ps.map(function (p) { return passageHtml(p, state.readBible, 'sm'); }).join('') : fillHtml(t.id, tr.id)) +
        '</article></div>';
    }).join('');
    var trInfo = DATA.traditions.map(function (tr) {
      return '<li class="mb-3"><strong><i class="fa-solid ' + tr.icon + '" aria-hidden="true"></i> ' + esc(tr.name) + '</strong><ul>' + tr.translations.map(function (x) {
        return '<li><strong>' + esc(x.name) + '</strong> (' + esc(x.year) + '): <span class="badge-pd"><i class="fa-solid fa-unlock" aria-hidden="true"></i> ' + esc(x.status) + '</span> ' + esc(x.statusNote) + ' Source: <a href="' + esc(x.sourceUrl) + '" target="_blank" rel="noopener">' + esc(x.sourceName) + '</a>.</li>';
      }).join('') + '</ul></li>';
    }).join('');
    el.innerHTML =
      '<h2 class="page-title"><i class="fa-solid fa-book-open" aria-hidden="true"></i> Read: the universal text</h2>' +
      '<p class="lead-s">Choose a theme, then read the traditions side by side. Turn traditions on or off, and switch the Bible between KJV and WEB.</p>' +
      '<h3 class="h6 fw-bold" id="lbl-theme">Theme <span class="org-label ms-2">grouped by Concepts</span></h3>' +
      '<div class="pill-row mb-3" role="group" aria-labelledby="lbl-theme">' + pills + '</div>' +
      '<div class="row g-3 mb-3"><div class="col-12 col-lg-8"><h3 class="h6 fw-bold" id="lbl-trad">Traditions</h3><div class="pill-row" role="group" aria-labelledby="lbl-trad">' + chips + '</div></div>' +
      '<div class="col-12 col-lg-4"><h3 class="h6 fw-bold" id="lbl-bible">Bible translation</h3>' + bibleSwitch(state.readBible, 'read-bible', true) + '</div></div>' +
      '<div class="d-flex align-items-center gap-3 mb-3"><span class="big-icon" style="font-size:2.6rem"><i class="fa-solid ' + t.icon + '" aria-hidden="true"></i></span><div><h3 class="page-title mb-0" id="read-theme-title">' + esc(t.title) + '</h3><p class="mb-0 text-body-secondary">' + esc(t.plain) + ' <span class="org-label">organized by Concepts</span></p></div></div>' +
      '<div class="row g-3" aria-labelledby="read-theme-title">' + (cols || '<p>Turn on at least one tradition above.</p>') + '</div>' +
      '<details class="tr-info mt-4"><summary>Translations used, with public-domain status and sources</summary><ul class="list-unstyled mt-3 mb-0">' + trInfo + '</ul></details>';
  }

  /* ---------- ADD A TEXT ---------- */
  function wishList() { try { return JSON.parse(store.get('ub-wishlist') || '[]'); } catch (e) { return []; } }
  function renderAdd() {
    var el = $('#panel-add'), list = wishList();
    el.innerHTML =
      '<h2 class="page-title"><i class="fa-solid fa-circle-plus" aria-hidden="true"></i> Add a text</h2>' +
      '<p class="lead-s fs-5">This is a place saved for the other texts Blake reads. He has not named them yet, so nothing is filled in. When he does, each one will be added the same careful way: exact words, a public-domain or permitted translation, a reference and a source link.</p>' +
      '<div class="row g-3 mb-4">' + [1, 2, 3].map(function (n) {
        return '<div class="col-12 col-md-4"><div class="slot"><i class="fa-solid fa-book-medical" aria-hidden="true"></i><strong>Open slot ' + n + '</strong><span class="badge-fill"><i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> to fill</span><span class="text-body-secondary">Text, translation and source are not chosen yet.</span></div></div>';
      }).join('') + '</div>' +
      '<div class="ub-card"><h3 class="h5">Write down a text to add later</h3>' +
      '<form id="wish-form" class="row g-3 align-items-end" novalidate>' +
      '<div class="col-12 col-md-6"><label class="form-label" for="wish-name">Name of the text</label><input class="form-control" id="wish-name" type="text" maxlength="120" autocomplete="off" placeholder="For example: a book, a sutra, a psalm collection"></div>' +
      '<div class="col-12 col-md-4"><label class="form-label" for="wish-note">Translation or where to find it (optional)</label><input class="form-control" id="wish-note" type="text" maxlength="160" autocomplete="off"></div>' +
      '<div class="col-12 col-md-2"><button type="submit" class="btn-big w-100 justify-content-center"><i class="fa-solid fa-plus" aria-hidden="true"></i> Save</button></div></form>' +
      '<p class="small text-body-secondary mt-2 mb-0" id="wish-help">This list stays in this browser only. It does not add any scripture text.</p>' +
      '<h4 class="h6 mt-3" id="wish-h">Saved for later</h4><ul class="list-group" aria-labelledby="wish-h" id="wish-list">' +
      (list.length ? list.map(function (w, i) { return '<li class="list-group-item d-flex justify-content-between align-items-center gap-2"><span><i class="fa-solid fa-book" aria-hidden="true"></i> <strong>' + esc(w.name) + '</strong>' + (w.note ? ' <span class="text-body-secondary">(' + esc(w.note) + ')</span>' : '') + '</span><button type="button" class="btn-plain" data-act="wish-del" data-i="' + i + '" aria-label="Remove ' + esc(w.name) + '"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button></li>'; }).join('') : '<li class="list-group-item text-body-secondary">Nothing saved yet.</li>') +
      '</ul></div>';
  }

  /* ---------- verse dialog ---------- */
  function openVerse(id) {
    var p = DATA.passages.filter(function (x) { return x.id === id; })[0], tr = TRAD[p.tradition], th = THEME[p.theme];
    var dlg = $('#verse');
    dlg.innerHTML = '<div class="dlg-body">' +
      '<div class="d-flex justify-content-between align-items-start gap-3"><div class="d-flex align-items-center gap-3">' + tradBadge(tr) +
      '<div><p class="mb-0 text-body-secondary">' + esc(tr.name) + ' &middot; theme: ' + esc(th.title) + ' <span class="org-label">(organized by Concepts)</span></p><h2 class="h3 mb-0" id="verse-title">' + esc(p.ref) + '</h2></div></div>' +
      '<button type="button" class="btn-plain" data-act="close-verse" aria-label="Close verse view"><i class="fa-solid fa-xmark" aria-hidden="true"></i> Close</button></div><hr>' +
      p.versions.map(function (v) {
        var t = trName(p.tradition, v.translation);
        return '<section class="mb-4" aria-label="' + esc(t.name) + '"><p class="mb-1"><strong>' + esc(t.name) + '</strong> <span class="badge-pd"><i class="fa-solid fa-unlock" aria-hidden="true"></i> ' + esc(t.status) + '</span></p>' +
          '<blockquote class="quote" lang="en">' + esc(v.text) + '</blockquote>' +
          '<div class="d-flex flex-wrap gap-2 mt-2">' + speakBtn(p.ref + '. ' + v.text, p.ref) +
          '<a class="btn-plain" href="' + esc(v.url) + '" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Source<span class="visually-hidden"> (opens in a new tab)</span></a></div>' +
          '<p class="small mt-2 mb-0 text-body-secondary">' + esc(t.statusNote) + '</p></section>';
      }).join('') + (p.note ? '<p class="small mb-0"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> ' + esc(p.note) + '</p>' : '') + '</div>';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var c = $('[data-act="close-verse"]', dlg); if (c) c.focus();
  }
  function closeVerse() { stopSpeaking(); var d = $('#verse'); if (d.close) d.close(); else d.removeAttribute('open'); }

  /* ---------- routing ---------- */
  function setHash() {
    var h = '#' + state.tab;
    if (state.tab === 'learn' && state.lesson) h += '/' + state.lesson + '/' + state.step;
    if (state.tab === 'read') h += '/' + state.readTheme;
    try { history.replaceState(null, '', h); } catch (e) { /* file:// quirks */ }
  }
  function parseHash() {
    var parts = location.hash.replace(/^#/, '').split('/');
    if (TABS.indexOf(parts[0]) === -1) return;
    state.tab = parts[0];
    if (parts[0] === 'learn' && THEME[parts[1]]) {
      state.lesson = parts[1]; var n = parseInt(parts[2], 10);
      state.step = isNaN(n) ? 0 : Math.max(0, Math.min(DATA.traditions.length, n));
    }
    if (parts[0] === 'read' && THEME[parts[1]]) state.readTheme = parts[1];
  }
  function render(opts) {
    opts = opts || {};
    stopSpeaking(); clearTips();
    TABS.forEach(function (t) {
      var sel = t === state.tab;
      var b = $('#tab-' + t); b.setAttribute('aria-selected', sel); b.tabIndex = sel ? 0 : -1;
      $('#panel-' + t).hidden = !sel;
    });
    ({ learn: renderLearn, map: renderMap, read: renderRead, add: renderAdd })[state.tab]();
    setHash();
    if (opts.focus) { var f = $(opts.focus); if (f) f.focus({ preventScroll: false }); }
  }

  /* ---------- events ---------- */
  function gotoLesson(id, step) { state.tab = 'learn'; state.lesson = id; state.step = step || 0; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.getAttribute('data-act');
    switch (act) {
      case 'speak': speak(b); return;
      case 'lesson': gotoLesson(b.getAttribute('data-id')); render({ focus: '#step-card' }); window.scrollTo(0, 0); return;
      case 'lessons-home': state.lesson = null; render({ focus: '#panel-learn h2' }); return;
      case 'next': state.step++; render({ focus: '#step-card' }); return;
      case 'back': state.step = Math.max(0, state.step - 1); render({ focus: '#step-card' }); return;
      case 'finish':
        var i = DATA.themes.indexOf(THEME[state.lesson]);
        if (i < DATA.themes.length - 1) { gotoLesson(DATA.themes[i + 1].id); render({ focus: '#step-card' }); }
        else { state.lesson = null; render({ focus: '#panel-learn h2' }); }
        window.scrollTo(0, 0); return;
      case 'learn-bible': state.learnBible = b.getAttribute('data-val'); render({ focus: '[data-act="learn-bible"][aria-pressed="true"]' }); return;
      case 'read-bible': state.readBible = b.getAttribute('data-val'); render({ focus: '[data-act="read-bible"][aria-pressed="true"]' }); return;
      case 'read-theme': state.readTheme = b.getAttribute('data-id'); state.focusTrad = null; render({ focus: '[data-act="read-theme"][aria-pressed="true"]' }); return;
      case 'read-trad': var tid = b.getAttribute('data-id'); state.hidden[tid] = !state.hidden[tid]; render({ focus: '[data-act="read-trad"][data-id="' + tid + '"]' }); return;
      case 'map-go':
        state.tab = 'read'; state.readTheme = b.getAttribute('data-theme'); state.focusTrad = b.getAttribute('data-trad'); state.hidden[state.focusTrad] = false;
        render({ focus: '#h-' + state.focusTrad }); return;
      case 'verse': openVerse(b.getAttribute('data-id')); return;
      case 'close-verse': closeVerse(); return;
      case 'wish-del':
        var l = wishList(); l.splice(parseInt(b.getAttribute('data-i'), 10), 1); store.set('ub-wishlist', JSON.stringify(l)); render({ focus: '#wish-name' }); return;
    }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'wish-form') return;
    e.preventDefault();
    var n = $('#wish-name').value.trim(), note = $('#wish-note').value.trim();
    if (!n) { $('#wish-name').focus(); return; }
    var l = wishList(); l.push({ name: n, note: note }); store.set('ub-wishlist', JSON.stringify(l)); render({ focus: '#wish-name' });
  });
  var dlg = $('#verse');
  dlg.addEventListener('close', stopSpeaking);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeVerse(); });

  var tabbar = $('#tablist');
  tabbar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (!b) return;
    state.tab = b.getAttribute('data-tab'); render();
  });
  tabbar.addEventListener('keydown', function (e) {
    var i = TABS.indexOf(state.tab), n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') n = (i + TABS.length - 1) % TABS.length;
    else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = TABS.length - 1;
    if (n === null) return;
    e.preventDefault(); state.tab = TABS[n]; render({ focus: '#tab-' + TABS[n] });
  });
  window.addEventListener('hashchange', function () { if (!DATA) return; parseHash(); render(); });

  /* settings: large text + high contrast */
  function applySetting(key, attr, btn, on) {
    if (on) document.documentElement.setAttribute(attr, '1'); else document.documentElement.removeAttribute(attr);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false'); store.set(key, on ? '1' : '0');
    if (attr === 'data-contrast') document.documentElement.setAttribute('data-bs-theme', on ? 'dark' : 'light');
  }
  var bl = $('#btn-large'), bc = $('#btn-contrast');
  bl.addEventListener('click', function () { applySetting('ub-large', 'data-large', bl, bl.getAttribute('aria-pressed') !== 'true'); });
  bc.addEventListener('click', function () { applySetting('ub-contrast', 'data-contrast', bc, bc.getAttribute('aria-pressed') !== 'true'); });
  if (store.get('ub-large') === '1') applySetting('ub-large', 'data-large', bl, true);
  if (store.get('ub-contrast') === '1') applySetting('ub-contrast', 'data-contrast', bc, true);
  initTips();

  /* go */
  loadData().then(function (d) {
    if (!d) { $('#panel-learn').innerHTML = '<p class="alert alert-danger">The lesson data could not be loaded.</p>'; return; }
    index(d); parseHash(); render();
  });
})();
