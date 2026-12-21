(function () {
  "use strict";

  function mean(a) {
    return a.reduce(function (s, v) { return s + v; }, 0) / a.length;
  }
  function harmonic(a, eps) {
    return a.length / a.reduce(function (s, v) { return s + 1 / (Math.max(v, 0) + eps); }, 0);
  }
  function gini(a) {
    var n = a.length, m = mean(a);
    if (m === 0) return 0;
    var t = 0;
    a.forEach(function (x) { a.forEach(function (y) { t += Math.abs(x - y); }); });
    return t / (2 * n * n * m);
  }
  function score(x, o) {
    var n = x.length, U = mean(x), H = harmonic(x, o.eps), sum = x.reduce(function (s, v) { return s + v; }, 0);
    var L = 1;
    x.forEach(function (v, i) { if (o.inLink[i]) L *= (v + o.eps); });
    var e = sum === 0 ? 0 : Math.min(1, n * Math.min.apply(null, x) / sum);
    var G = gini(x);
    var Hp = n / x.reduce(function (s, v) { return s + 1 / Math.max(v, 0.001); }, 0);
    var aAuto = U === 0 ? 0 : Math.min(1, Math.max(0, 0.85 * (1 - G) * (Hp / U)));
    var a = o.alphaAuto ? aAuto : o.alphaManual;
    var S = a * U + (1 - a) * (e * L + (1 - e) * H);
    var fails = [];
    x.forEach(function (v, i) { if (o.hard[i] && v < o.lambda) fails.push(i); });
    return {
      U: U, H: H, L: L, e: e, G: G, Hp: Hp, alpha: a, S: S, fails: fails,
      baseline: U >= o.tau, amended: fails.length === 0 && S >= o.tau
    };
  }
  function drift(conc, meth) { return ((1 - conc) + (1 - meth)) / 2; }
  function coverage(claims) {
    var k = claims.filter(function (c) { return c.ok; }).length;
    return claims.length ? k / claims.length : 0;
  }

  var CRIT = [
    { id: "reach", name: "Reach", desc: "Helps most of the people it is meant for." },
    { id: "speed", name: "Speed to a first result", desc: "Delivers something usable quickly." },
    { id: "cost", name: "Low cost to start", desc: "Needs little money or capital up front." },
    { id: "evidence", name: "Evidence behind it", desc: "Named sources stand behind each step." },
    { id: "current", name: "Currency of sources", desc: "Sources describe things as they are now." },
    { id: "fair", name: "No group left worse off", desc: "Release rule: do not ship a result that wipes a party out." }
  ];
  var PRESETS = [
    { id: "hidden", name: "Strong average, one group wiped out", v: [0.92, 0.84, 0.80, 0.88, 0.90, 0.06] },
    { id: "even", name: "Even plan", v: [0.90, 0.88, 0.90, 0.88, 0.90, 0.89] },
    { id: "weak", name: "Weak evidence and stale sources", v: [0.84, 0.80, 0.70, 0.12, 0.18, 0.75] }
  ];
  var state = {
    scores: PRESETS[0].v.slice(),
    hard: [false, false, false, false, false, true],
    inLink: [true, true, true, true, true, true],
    preset: "hidden",
    tau: 0.70, lambda: 0.15, eps: 0.05, alphaAuto: true, alphaManual: 0.5,
    conc: 0.82, meth: 0.73, cap: 0.35, floor: 0.80,
    claims: [
      { t: "A procedure that skips the review after use goes stale.", ok: true, n: "The skill text asserts this." },
      { t: "Trigger accuracy has a stated bar of at least 90%.", ok: true, n: "It is a target in the success table, not a measured rate." },
      { t: "Evals are required before a skill counts as improvable.", ok: true, n: "The skill states this as a rule for itself." },
      { t: "Designs are scored with the hybrid, not the sum alone.", ok: true, n: "The engineer skill states the formula as a rule. It reports no trial result." },
      { t: "Alignment figures are readings of wording.", ok: true, n: "The deviation skill says so directly." },
      { t: "This scoring method improves cooperation between people and AI tools.", ok: false, n: "Example added by this guide. Nothing in the working notes shows it." }
    ]
  };

  function $(id) { return document.getElementById(id); }
  function f2(v) { return v.toFixed(2); }
  function opts() {
    return {
      eps: state.eps, tau: state.tau, lambda: state.lambda,
      hard: state.hard, inLink: state.inLink,
      alphaAuto: state.alphaAuto, alphaManual: state.alphaManual
    };
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function buildProblem() {
    var def = {
      eps: 0.05, tau: 0.70, lambda: 0.15,
      hard: [false, false, false, false, false, true],
      inLink: [true, true, true, true, true, true],
      alphaAuto: true, alphaManual: 0.5
    };
    [["A", [0.8, 0.8, 0.8, 0.8, 0.8, 0.8]], ["B", [0.95, 0.95, 0.95, 0.95, 0.95, 0.05]]].forEach(function (p) {
      var r = score(p[1], def);
      $("mb" + p[0]).innerHTML = p[1].map(function (v) {
        return '<i class="' + (v < def.lambda ? "lo" : "") + '" style="height:' + Math.max(3, v * 100) + '%"></i>';
      }).join("");
      var verdict = r.amended ? '<span class="badge ok">Accept</span>' : '<span class="badge bad">Refuse</span>';
      $("kv" + p[0]).innerHTML =
        "<dt>Average</dt><dd>" + f2(r.U) + "</dd>" +
        "<dt>Harsh average</dt><dd>" + f2(r.H) + "</dd>" +
        "<dt>Final score</dt><dd>" + f2(r.S) + "</dd>" +
        "<dt>Hard floor</dt><dd>" + (r.fails.length ? '<span class="badge bad">Broken</span>' : '<span class="badge ok">Held</span>') + "</dd>" +
        "<dt>Verdict</dt><dd>" + verdict + "</dd>";
    });
  }

  function buildControls() {
    $("presets").innerHTML = PRESETS.map(function (p) {
      return '<button type="button" class="chip" data-p="' + p.id + '" aria-pressed="false">' + p.name + "</button>";
    }).join("");
    $("controls").innerHTML = CRIT.map(function (c, i) {
      return '<div class="crit"><div class="crit-head"><label for="s' + i + '">' + c.name + '</label><output id="o' + i + '"></output></div>' +
        '<p class="desc">' + c.desc + "</p>" +
        '<input type="range" id="s' + i + '" min="0" max="1" step="0.01">' +
        '<div class="flags"><label><input type="checkbox" id="h' + i + '"> Hard floor</label>' +
        '<label><input type="checkbox" id="k' + i + '"> In the product</label></div></div>';
    }).join("");
  }

  function syncControls() {
    CRIT.forEach(function (c, i) {
      $("s" + i).value = state.scores[i];
      $("o" + i).textContent = f2(state.scores[i]);
      $("h" + i).checked = state.hard[i];
      $("k" + i).checked = state.inLink[i];
    });
    [["tau", "tau"], ["lam", "lambda"], ["eps", "eps"], ["aval", "alphaManual"], ["conc", "conc"], ["meth", "meth"], ["cap", "cap"], ["floor", "floor"]].forEach(function (p) {
      $(p[0]).value = state[p[1]];
      $(p[0] + "O").textContent = f2(state[p[1]]);
    });
    $("aman").checked = !state.alphaAuto;
    $("aval").disabled = state.alphaAuto;
    document.querySelectorAll("#presets .chip").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.p === state.preset));
    });
  }

  function renderScorer() {
    var r = score(state.scores, opts());
    var rungs = [
      ["Average", r.U, "Forgiving: one strength offsets one weakness."],
      ["Harsh average", r.H, "Pulled down hard by the lowest scores."],
      ["Product", r.L, "Multiplies the scores in the product."],
      ["Final score S", r.S, "The mix, after the hard floor is checked."]
    ];
    var cls = r.amended ? "ok" : "bad";
    $("ladder").innerHTML = rungs.map(function (g, i) {
      var fin = i === 3;
      return '<div class="rung"><div class="rl"><span>' + g[0] + "</span><b>" + f2(g[1]) + "</b></div>" +
        '<div class="track" title="' + g[2] + '"><div class="fill' + (fin ? " fin " + cls : "") + '" style="width:' + Math.min(100, g[1] * 100) + '%"></div>' +
        '<div class="tau" style="left:' + state.tau * 100 + '%"></div></div></div>';
    }).join("");
    $("tiles").innerHTML =
      '<div class="tile"><small>Fairness gap (Gini)</small><b>' + f2(r.G) + "</b></div>" +
      '<div class="tile"><small>Evenness e</small><b>' + f2(r.e) + "</b></div>" +
      '<div class="tile"><small>Weight α on the average</small><b>' + f2(r.alpha) + "</b></div>";
    var reasons = [];
    CRIT.forEach(function (c, i) {
      if (state.hard[i]) {
        var bad = r.fails.indexOf(i) >= 0;
        reasons.push('<li class="' + (bad ? "fail" : "pass") + '">Hard floor on "' + c.name + '": ' + f2(state.scores[i]) + (bad ? " is under " : " clears ") + f2(state.lambda) + ".</li>");
      }
    });
    reasons.push('<li class="' + (r.S >= state.tau ? "pass" : "fail") + '">Final score ' + f2(r.S) + (r.S >= state.tau ? " reaches " : " is under ") + "the bar " + f2(state.tau) + ".</li>");
    function bd(ok) { return ok ? '<span class="badge ok">Accept</span>' : '<span class="badge bad">Refuse</span>'; }
    var flip = r.baseline !== r.amended;
    $("verdict").innerHTML =
      '<div class="row"><span>Old method (average ≥ bar ' + f2(state.tau) + ")</span>" + bd(r.baseline) + "</div>" +
      '<div class="row"><span>Weakest-link method</span>' + bd(r.amended) + "</div>" +
      (flip ? '<div class="row"><span>The new method changes the verdict</span><span class="badge warn">Flip</span></div>' : "") +
      "<ul>" + reasons.join("") + "</ul>";
    var lo = state.scores.indexOf(Math.min.apply(null, state.scores));
    var msg;
    if (r.baseline && !r.amended) {
      msg = "The average (" + f2(r.U) + ') clears the bar, so the old method accepts. The lowest score is "' + CRIT[lo].name + '" at ' + f2(state.scores[lo]) + ", and the weakest-link method refuses.";
    } else if (!r.baseline && r.amended) {
      msg = "The average is under the bar but the weakest-link score is not. Try raising τ or ε to see why that can happen.";
    } else if (!r.baseline && !r.amended) {
      msg = "Both methods refuse. The average alone is already under the bar, so the extra rules change nothing here.";
    } else {
      msg = "Both methods accept. No score is low enough to trigger the extra rules.";
    }
    if (!state.inLink.some(Boolean)) msg += " No score is in the product, so the product is 1 and cannot veto anything.";
    $("reading").textContent = msg;
  }

  function renderClaims() {
    $("claimList").innerHTML = state.claims.map(function (c, i) {
      return '<div class="claim"><input type="checkbox" id="c' + i + '" data-i="' + i + '"' + (c.ok ? " checked" : "") + ' aria-label="A source states this claim">' +
        '<div><div class="ct">' + esc(c.t) + '<span class="st ' + (c.ok ? "ok" : "warn") + '">' + (c.ok ? "Source states it" : "Not checked") + "</span></div>" +
        '<div class="cn">' + esc(c.n) + "</div></div>" +
        '<button class="btn btn-outline-teal" type="button" data-rm="' + i + '" aria-label="Remove claim">Remove</button></div>';
    }).join("") || '<p class="legend">No claims yet. Coverage is 0 until you add some.</p>';
    var C = coverage(state.claims), D = drift(state.conc, state.meth), k = state.claims.filter(function (c) { return c.ok; }).length;
    var dOk = D <= state.cap, cOk = C >= state.floor;
    $("ctiles").innerHTML =
      '<div class="tile"><small>Wording drift D</small><b>' + f2(D) + "</b></div>" +
      '<div class="tile"><small>Coverage C</small><b>' + k + "/" + state.claims.length + "</b></div>" +
      '<div class="tile"><small>Coverage as a fraction</small><b>' + f2(C) + "</b></div>";
    $("cverdict").innerHTML =
      '<div class="row"><span>Trial status</span>' + ((dOk && cOk) ? '<span class="badge ok">Valid</span>' : '<span class="badge bad">Invalid</span>') + "</div>" +
      "<ul>" +
      '<li class="' + (dOk ? "pass" : "fail") + '">Drift ' + f2(D) + (dOk ? " is within " : " exceeds ") + "the cap " + f2(state.cap) + ".</li>" +
      '<li class="' + (cOk ? "pass" : "fail") + '">Coverage ' + f2(C) + (cOk ? " meets " : " is under ") + "the floor " + f2(state.floor) + ".</li>" +
      "</ul>" +
      '<p class="legend mb-0">An invalid trial means the experiment is no longer about the question it opened with, so its score is not consulted.</p>';
  }

  function syncChips() {
    document.querySelectorAll("#presets .chip").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.p === state.preset));
    });
  }

  function wire() {
    $("controls").addEventListener("input", function (e) {
      var id = e.target.id, i = +id.slice(1);
      if (id[0] === "s") { state.scores[i] = +e.target.value; $("o" + i).textContent = f2(state.scores[i]); state.preset = ""; }
      else if (id[0] === "h") state.hard[i] = e.target.checked;
      else if (id[0] === "k") state.inLink[i] = e.target.checked;
      else return;
      syncChips();
      renderScorer();
    });
    $("presets").addEventListener("click", function (e) {
      var b = e.target.closest(".chip");
      if (!b) return;
      var p = PRESETS.filter(function (x) { return x.id === b.dataset.p; })[0];
      state.scores = p.v.slice();
      state.preset = p.id;
      syncControls();
      renderScorer();
    });
    [["tau", "tau"], ["lam", "lambda"], ["eps", "eps"], ["aval", "alphaManual"], ["conc", "conc"], ["meth", "meth"], ["cap", "cap"], ["floor", "floor"]].forEach(function (p) {
      $(p[0]).addEventListener("input", function (e) {
        state[p[1]] = +e.target.value;
        $(p[0] + "O").textContent = f2(state[p[1]]);
        renderScorer();
        renderClaims();
      });
    });
    $("aman").addEventListener("input", function (e) {
      state.alphaAuto = !e.target.checked;
      $("aval").disabled = state.alphaAuto;
      renderScorer();
    });
    $("claimList").addEventListener("click", function (e) {
      var rm = e.target.closest("[data-rm]");
      if (!rm) return;
      var removed = +rm.dataset.rm;
      state.claims.splice(removed, 1);
      renderClaims();
      var next = $("c" + Math.min(removed, state.claims.length - 1));
      if (next) next.focus();
      else $("newClaim").focus();
    });
    $("claimList").addEventListener("change", function (e) {
      if (e.target.dataset.i === undefined) return;
      var i = +e.target.dataset.i;
      state.claims[i].ok = e.target.checked;
      renderClaims();
      var box = $("c" + i);
      if (box) box.focus();
    });
    function add() {
      var v = $("newClaim").value.trim();
      if (!v) return;
      state.claims.push({ t: v, ok: false, n: "Added by you. Tick it once you find a source that states it." });
      $("newClaim").value = "";
      renderClaims();
    }
    $("addClaim").addEventListener("click", add);
    $("newClaim").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); add(); }
    });
  }

  function start() {
    buildProblem();
    buildControls();
    syncControls();
    wire();
    renderScorer();
    renderClaims();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
