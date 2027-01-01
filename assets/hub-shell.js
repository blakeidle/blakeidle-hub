/* hub-shell.js — adds the timeline-draft shell (left Data visualizers drawer, right
   full-height timeline rail with Accept/Defer/Offer check-ins) to hub.blakeidle.com pages.
   Branch draft: hub-shell-redesign. Data: the 9 recorded entries from the timeline draft's
   entries.json and concept-map figures from its concepts.json. Nothing is invented. */
(function () {
  "use strict";
  if (window.__hubShell) return;
  window.__hubShell = true;

  var E = [
    { date: "On or before October 21, 2026", title: "Cycle–Link, Plate 07", desc: "Public Amendment plate. The version registry marks it superseded by APRT v0.1, and says not to combine its figures with v0.1 results. The page itself does not show that notice yet.", href: "https://juniper-brave-fern-river.grok.me/", link: "juniper-brave-fern-river.grok.me", highlight: false },
    { date: "October 28, 2026", title: "APRT v0.1 blueprint", desc: "ChatGPT share of the blueprint, labeled “Version 0.1 · October 28, 2026.” This is the pre-freeze blueprint.", href: "https://chatgpt.com/s/t_6aed173ded5c8191872abe1ebc5a6cec", link: "Cycle Link Method Analysis", highlight: false },
    { date: "November 5, 2026", title: "APRT v0.1 frozen", desc: "Authentic Pattern Recognition Theory v0.1 is frozen. The public explorer is the page to send people to.", href: "https://aprt-v0-1-interactive-explorer-and-3-udvc.pages.grok.bot/", link: "APRT (bi)", highlight: true },
    { date: "November 9, 2026", title: "G2b becomes the primary bot", desc: "Blake made G2b his primary bot. The other bots report to G2b, in groups. This is an internal org date, not a public page.", href: null, link: null, highlight: false },
    { date: "November 14, 2026", title: "Expanded Amendment plate", desc: "Public plate plus APRT v0.1 and the CALE-LENS scoring dashboard.", href: "https://quartz-heart-island-reef.grok.me/", link: "quartz-heart-island-reef.grok.me", highlight: false },
    { date: "November 5–14, 2026", title: "Bot team lineage", desc: "Public page on where active work clusters started and how they moved between bots.", href: "https://bot-team-lineage-nov-5-14-2026-dohq.pages.grok.bot/", link: "Lineage", highlight: false },
    { date: "December 1, 2026", title: "Worlds Hub: all bot Pages", desc: "Public index of Library Pages, cataloged December 1, 2026, 7:46 PM ET. Best single link for someone looking for the set.", href: "https://worlds-hub-all-bot-pages-rc7k.pages.grok.bot/", link: "Worlds Hub", highlight: false },
    { date: "December 1, 2026", title: "Amendment Impact spec", desc: "Public draft, v0.1. Last updated December 1, 2026.", href: "https://amendment-impact-spec-and-scoring-model-kxut.pages.grok.bot/", link: "Impact", highlight: false },
    { date: "December 3, 2026", title: "TechJelly homepage docs section", desc: "A draft section listing the explorer, public Pages, and AI-help links. Built today and not published. It is a catalog, not a timeline.", href: null, link: null, highlight: false }
  ];
  var C = {"counts": {"concepts": 62, "confirmedConcepts": 44, "assumedConcepts": 18, "links": 77, "confirmedLinks": 42, "assumedLinks": 35, "displayOnly": 8, "structural": 69, "dataWithStrength": 5, "dataBasis": 5, "clusters": 5, "singletons": 9, "orphans": 8, "crossBotBridges": 19}, "owners": [{"name": "Actions", "n": 19}, {"name": "Sparks", "n": 12}, {"name": "Connections", "n": 11}, {"name": "213", "n": 7}, {"name": "Purée", "n": 5}, {"name": "Boots", "n": 3}, {"name": "Correlations", "n": 3}, {"name": "Tigerish", "n": 2}], "hubs": [{"id": "actions.spark-pre-v0.1", "name": "Spark (pre-v0.1)", "owner": "Actions", "deg": 13}, {"id": "connections.period", "name": "PERIOD", "owner": "Connections", "deg": 8}, {"id": "boots.aprt-v0.1", "name": "APRT v0.1", "owner": "Boots", "deg": 8}, {"id": "actions.trends-weather-example", "name": "Trends–weather comparison (example, not proof of Spark)", "owner": "Actions", "deg": 7}, {"id": "sparks.landscape-pattern-theory", "name": "Landscape-Pattern Theory (LPT)", "owner": "Sparks", "deg": 6}, {"id": "connections.connection-strength", "name": "Connection Strength S", "owner": "Connections", "deg": 4}, {"id": "213.parallel-compare", "name": "Parallel compare / bi-fork", "owner": "213", "deg": 4}, {"id": "sparks.reactions-model", "name": "Reactions model", "owner": "Sparks", "deg": 4}, {"id": "puree.state-array-fork-timeline", "name": "State-array and known-vs-assumed fork timeline", "owner": "Purée", "deg": 3}], "corr": [{"from": "NASA POWER metro-weighted temperature", "to": "Open-Meteo metro-weighted temperature", "r": 0.989, "n": 133}, {"from": "Hourly 'dallas weather' search interest", "to": "Dallas Open-Meteo temperature", "r": -0.682, "n": 168}, {"from": "Hourly 'weather' search interest", "to": "NASA POWER metro-weighted temperature", "r": -0.656, "n": 133}, {"from": "Hourly 'weather' search interest", "to": "Open-Meteo metro-weighted temperature", "r": -0.553, "n": 168}, {"from": "NASA POWER metro-weighted precipitation", "to": "Open-Meteo metro-weighted precipitation", "r": 0.44, "n": 133}]};

  var KEY = "hub-shell-rail-checkin";
  var status = {};
  try { status = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { status = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(status)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function monthOf(e) { var d = e.date; if (/October/.test(d) && !/November/.test(d)) return "oct"; if (/November/.test(d)) return "nov"; if (/December/.test(d)) return "dec"; return ""; }
  function el(tag, attrs, html) { var n = document.createElement(tag); for (var k in attrs || {}) n.setAttribute(k, attrs[k]); if (html != null) n.innerHTML = html; return n; }

  var BADGE = {
    accept: '<svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.4 L4.8 9 L10 3.2" fill="none" stroke="#3F6FA3" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    defer: '<svg width="20" height="18" viewBox="0 0 20 18" aria-hidden="true"><path d="M10 1.4 L19 16.6 L1 16.6 Z" fill="#facc15" stroke="#7a5c00" stroke-width="1.3" stroke-linejoin="round"/><path d="M10 6.2 V10.6" stroke="#1f1f1f" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="13.4" r="1" fill="#1f1f1f"/></svg>',
    offer: '<svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 L9 3 M4.6 3 H9 V7.4" fill="none" stroke="#1d5fbf" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  var STLABEL = { accept: "Accepted · read & accepted", defer: "Deferred · needs review / redaction", offer: "Offered" };
  var ACTS = [
    ["accept", "Accept", "read &amp; accepted", "Accept: read and accepted"],
    ["defer", "Defer", "review / redaction", "Defer: still needs review or pass on for further redaction"],
    ["offer", "Offer", "offer", "Offer: mark as offered"]
  ];

  var drop = null, full = null, active = null;

  function buildDom() {
    var b = document.body;
    b.classList.add("hub-shell");
    b.appendChild(el("button", { id: "hsVizTab", type: "button", "class": "hs-tab", "aria-controls": "hsViz", "aria-expanded": "false" }, "Data visualizers"));
    b.appendChild(el("aside", { id: "hsViz", "aria-label": "Data visualizers", "aria-hidden": "true" },
      '<div class="hs-head"><h2>Data visualizers</h2><button type="button" class="hs-btn" id="hsVizClose" aria-label="Close data visualizers">Close</button></div><div id="hsVizBody"></div>'));
    b.appendChild(el("button", { id: "hsRailTab", type: "button", "class": "hs-tab", "aria-controls": "hsRail", "aria-expanded": "false" }, "Timeline"));
    b.appendChild(el("nav", { id: "hsRail", "aria-label": "Timeline entries", "aria-hidden": "true" },
      '<div class="hs-title"><span>Timeline</span><button type="button" class="hs-hide" id="hsRailHide" aria-label="Hide timeline">Hide</button></div>' +
      '<div class="hs-railhead"><div class="l">Artifacts &amp; dates</div><div>Data point</div></div><ol id="hsRailList"></ol>'));
  }

  function renderRail() {
    var list = document.getElementById("hsRailList");
    list.innerHTML = E.map(function (e, i) {
      var st = status[i] || "";
      var h = '<li data-i="' + i + '"><button type="button" class="hs-row ' + (e.highlight ? "hl " : "") + '" data-rail="' + i + '"' + (st ? ' data-status="' + st + '"' : "") +
        ' aria-expanded="' + (drop === i ? "true" : "false") + '" aria-label="Check-in options for ' + esc(e.title) + (st ? ". Status: " + STLABEL[st] : "") + '">' +
        '<span class="hs-l"><span class="hs-d">' + esc(e.date) + '</span><span class="hs-t">' + esc(e.title) + '</span></span>' +
        '<span class="hs-r"><span class="hs-card"><span class="hs-txt">' + esc(e.desc) + "</span></span></span>" +
        (st ? '<span class="hs-badge b-' + st + '">' + BADGE[st] + "</span>" : "") + "</button>";
      if (drop === i) {
        h += '<div class="hs-drop"><table aria-label="Check-in for ' + esc(e.title) + '"><tr><td class="st">Status: <b>' + (st ? esc(STLABEL[st]) : "Not checked in") +
          '</b><button type="button" class="fd" data-full="' + i + '" aria-expanded="' + (full === i ? "true" : "false") + '">Full details</button></td></tr><tr><td><div class="hs-acts">' +
          ACTS.map(function (a) { return '<button type="button" data-set="' + a[0] + '" data-i="' + i + '" aria-pressed="' + (st === a[0] ? "true" : "false") + '" title="' + a[3] + '">' + a[1] + "<small>" + a[2] + "</small></button>"; }).join("") +
          "</div></td></tr></table></div>";
        if (full === i) {
          h += '<div class="hs-full"><div class="hs-lbl">Entry ' + (i + 1) + " of " + E.length + " · " + esc(e.date) + '</div><div class="hs-lbl">Recorded (as written)</div><p>' + esc(e.desc) +
            '</p><div class="hs-lbl">Link</div><p>' + (e.href ? '<a href="' + esc(e.href) + '">' + esc(e.link) + "</a>" : '<span>No public link recorded.</span>') + "</p></div>";
        }
      }
      return h + "</li>";
    }).join("");
    applyHighlight();
  }

  function bar(label, n, max, attrs, alt, title) {
    return '<button type="button" class="hs-vrow" ' + attrs + ' title="' + esc(title || label) + '"><span class="vn">' + esc(label) + '</span><span class="vb"><svg width="100%" height="9" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="vf' + (alt ? " alt" : "") + '" x="0" y="0" height="9" width="' + (max ? (n / max) * 100 : 0).toFixed(1) + '%"></rect></svg></span><span class="vc">' + n + "</span></button>";
  }
  function buildViz() {
    var M = [["oct", "October 2026"], ["nov", "November 2026"], ["dec", "December 2026"]];
    var mc = M.map(function (m) { return E.filter(function (e) { return monthOf(e) === m[0]; }).length; });
    var mx = Math.max.apply(null, mc);
    var h = '<div class="hs-viz"><div class="hs-lbl">Timeline cadence</div><h3>Entries by month</h3><div class="hs-src">Source: timeline entries.json · ' + E.length + " entries. Click a month to highlight its entries in the timeline.</div>" +
      M.map(function (m, k) { return bar(m[1], mc[k], mx, 'data-viz-month="' + m[0] + '" data-key="m-' + m[0] + '"', false, "Highlight " + m[1] + " entries"); }).join("") + "</div>";
    var wl = E.filter(function (e) { return e.href; }).length;
    h += '<div class="hs-viz"><div class="hs-lbl">Entry links</div><h3>Public link recorded</h3><div class="hs-src">Source: timeline entries.json · href present or null. Click to highlight.</div>' +
      bar("With a public link", wl, E.length, 'data-viz-link="1" data-key="l-1"') + bar("Without a public link", E.length - wl, E.length, 'data-viz-link="0" data-key="l-0"', true) + "</div>";
    var mo = Math.max.apply(null, C.owners.map(function (o) { return o.n; }));
    h += '<div class="hs-viz"><div class="hs-lbl">Concept map</div><h3>Concepts by owner bot</h3><div class="hs-src">Source: concepts.json · ' + C.counts.concepts + " concepts (" + C.counts.confirmedConcepts + " confirmed, " + C.counts.assumedConcepts + " assumed), " + C.counts.links + ' links. <a href="/beta/#map">Open the connection map</a>.</div>' +
      C.owners.map(function (o) { return bar(o.name, o.n, mo, 'data-viz-map="1"'); }).join("") + "</div>";
    var md = Math.max.apply(null, C.hubs.map(function (x) { return x.deg; }));
    h += '<div class="hs-viz"><div class="hs-lbl">Concept map hubs</div><h3>Top hubs by structural degree</h3><div class="hs-src">Source: concepts.json · hubs. <a href="/beta/#map">Open the connection map</a>.</div>' +
      C.hubs.map(function (x) { return bar(x.name, x.deg, md, 'data-viz-map="1"'); }).join("") + "</div>";
    h += '<div class="hs-viz"><div class="hs-lbl">Data-backed links</div><h3>Pearson correlations (r)</h3><div class="hs-src">Source: concepts.json · dataCorrelations, ' + C.corr.length + " links. Solid = positive r, dashed = negative r.</div>" +
      C.corr.map(function (d) {
        var w = Math.abs(d.r) * 50, pos = d.r >= 0;
        return '<div class="hs-corr"><div class="cl">' + esc(d.from) + " ↔ " + esc(d.to) + '</div><div class="cb"><svg class="cs" width="100%" height="9" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="cf' + (pos ? "" : " neg") + '" x="' + (pos ? 50 : 50 - w).toFixed(1) + '%" y="0" height="9" width="' + w.toFixed(1) + '%"></rect></svg></div><div class="cr">r = ' + d.r + " · n = " + d.n + "</div></div>";
      }).join("") + "</div>";
    document.getElementById("hsVizBody").innerHTML = h;
  }

  function applyHighlight() {
    var lis = document.querySelectorAll("#hsRailList li");
    Array.prototype.forEach.call(lis, function (li) {
      var i = +li.getAttribute("data-i");
      li.classList.remove("hs-hit", "hs-dim");
      if (active) li.classList.add(active.pred(E[i]) ? "hs-hit" : "hs-dim");
    });
    Array.prototype.forEach.call(document.querySelectorAll("#hsVizBody .hs-vrow"), function (b) { b.classList.toggle("on", !!active && b.getAttribute("data-key") === active.key); });
  }

  var desk = window.matchMedia("(min-width:1180px)");
  function setRail(o) {
    var r = document.getElementById("hsRail");
    r.classList.toggle("open", o);
    r.setAttribute("aria-hidden", o ? "false" : "true");
    document.body.classList.toggle("hs-right-open", o);
    document.getElementById("hsRailTab").setAttribute("aria-expanded", o ? "true" : "false");
    if (o && !desk.matches) setViz(false);
  }
  function setViz(o) {
    var d = document.getElementById("hsViz");
    d.classList.toggle("open", o);
    d.setAttribute("aria-hidden", o ? "false" : "true");
    document.body.classList.toggle("hs-left-open", o);
    document.getElementById("hsVizTab").setAttribute("aria-expanded", o ? "true" : "false");
    if (o && !desk.matches) setRail(false);
  }

  function init() {
    if (document.getElementById("hsRail")) return;
    buildDom();
    renderRail();
    buildViz();
    setRail(desk.matches);
    setViz(false);

    document.getElementById("hsRailTab").addEventListener("click", function () { setRail(!document.getElementById("hsRail").classList.contains("open")); });
    document.getElementById("hsRailHide").addEventListener("click", function () { setRail(false); document.getElementById("hsRailTab").focus(); });
    document.getElementById("hsVizTab").addEventListener("click", function () { setViz(!document.getElementById("hsViz").classList.contains("open")); });
    document.getElementById("hsVizClose").addEventListener("click", function () { setViz(false); document.getElementById("hsVizTab").focus(); });
    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Escape") return;
      if (document.getElementById("hsViz").classList.contains("open")) { setViz(false); document.getElementById("hsVizTab").focus(); }
      else if (!desk.matches && document.getElementById("hsRail").classList.contains("open")) { setRail(false); document.getElementById("hsRailTab").focus(); }
    });
    if (desk.addEventListener) desk.addEventListener("change", function () { setRail(desk.matches); });

    document.addEventListener("click", function (ev) {
      var t = ev.target;
      if (!t.closest) return;
      var rb = t.closest("#hsRail [data-rail]");
      if (rb) { var bi = +rb.getAttribute("data-rail"); if (drop === bi) { drop = null; full = null; } else { drop = bi; full = null; } renderRail(); return; }
      var sb = t.closest("#hsRail [data-set]");
      if (sb) { var si = sb.getAttribute("data-i"), sv = sb.getAttribute("data-set"); if (status[si] === sv) delete status[si]; else status[si] = sv; save(); renderRail(); return; }
      var fb = t.closest("#hsRail [data-full]");
      if (fb) { var fi = +fb.getAttribute("data-full"); full = full === fi ? null : fi; renderRail(); return; }
      var vb = t.closest("#hsVizBody .hs-vrow");
      if (vb) {
        var m = vb.getAttribute("data-viz-month"), l = vb.getAttribute("data-viz-link");
        if (m) { var km = "m-" + m; active = active && active.key === km ? null : { key: km, pred: function (e) { return monthOf(e) === m; } }; }
        else if (l) { var kl = "l-" + l; active = active && active.key === kl ? null : { key: kl, pred: function (e) { return (e.href ? 1 : 0) === +l; } }; }
        else if (vb.hasAttribute("data-viz-map")) { window.location.href = "/beta/#map"; return; }
        applyHighlight();
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
