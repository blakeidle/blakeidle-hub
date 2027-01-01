(function () {
  "use strict";

  var STORE_KEY = "free-square-conversations";
  var INK = "#1a1612";
  var CINNABAR = "#e34234";
  var PAPER = "#f3ead8";
  var GRID = 16;

  var LEXICON = [
    { id: "free-square", label: "free square", phrases: ["free squares", "free square"] },
    { id: "round-trip", label: "round trip", phrases: ["round-trip", "round trip"] },
    { id: "element-83", label: "element 83", phrases: ["element 83"] },
    { id: "landscape-pattern", label: "landscape pattern", phrases: ["landscape-pattern", "landscape pattern"] },
    { id: "bismuth", label: "bismuth", phrases: ["bismuth"] },
    { id: "diamagnetic", label: "diamagnetic", phrases: ["diamagnetic"] },
    { id: "storage", label: "storage", phrases: ["storage"] },
    { id: "layered", label: "layered", phrases: ["layered"] },
    { id: "porous", label: "porous", phrases: ["porous"] },
    { id: "thrust", label: "thrust", phrases: ["thrust"] },
    { id: "stabilization", label: "stabilization", phrases: ["stabilization"] },
    { id: "signal", label: "signal", phrases: ["signals", "signal"] },
    { id: "potential", label: "potential", phrases: ["potential"] },
    { id: "kinetic", label: "kinetic", phrases: ["kinetic"] },
    { id: "herd", label: "herd", phrases: ["herd"] },
    { id: "interstitial", label: "interstitial", phrases: ["interstitial"] },
    { id: "pe", label: "PE", phrases: ["PE"] }
  ];

  var STOP = {
    the: 1, and: 1, for: 1, that: 1, this: 1, with: 1, from: 1, into: 1,
    are: 1, was: 1, were: 1, been: 1, have: 1, has: 1, had: 1, not: 1,
    but: 1, you: 1, we: 1, our: 1, they: 1, them: 1, their: 1, then: 1,
    than: 1, also: 1, only: 1, such: 1, each: 1, more: 1, most: 1, some: 1,
    any: 1, all: 1, can: 1, may: 1, its: 1, his: 1, her: 1, she: 1, him: 1,
    who: 1, what: 1, when: 1, where: 1, which: 1, while: 1, about: 1,
    after: 1, before: 1, over: 1, under: 1, again: 1, still: 1, just: 1,
    like: 1, onto: 1, upon: 1, via: 1, per: 1, out: 1, off: 1
  };

  var SEED = [
    "Blake: This seed is an illustrative conversation, not a finding. We are sketching speculative threads.",
    "",
    "We: Magnetic propulsion, as a thought. Bismuth is element 83, the most diamagnetic element. Stored in layered or porous structures, could storage offer thrust or stabilization.",
    "",
    "Blake: Free squares in AI music generation. Ambiguous prompts sample collective patterns, the herd, occupied space. The aim is to find unoccupied interstitial spaces, free squares.",
    "",
    "We: Signals as round-trip records. A signal goes out, meets a reflector, and returns as a record of the path.",
    "",
    "Blake: PE pages. Potential stored, then kinetic. Potential-to-kinetic energy pages, labeled as a course of thought.",
    "",
    "We: Landscape pattern. What looks random may be leftover of one pattern bent by local conditions. The hub already holds LPT notes.",
    "",
    "Blake: So the drawing sheet holds five views. Spiral of terms, free square field, bismuth layers, signal round trip, and PE.",
    "",
    "We: Credit is equal. Drawn by we. These lines stay speculative."
  ].join("\n");

  var state = {
    concepts: [],
    activeConcept: null,
    view: "spiral",
    density: 52,
    occupied: [],
    freeHighlight: {},
    exploded: false,
    peRelease: 35
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hashString(text) {
    var h = 2166136261;
    var i;
    for (i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6d2b79f5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isWordChar(ch) {
    return /[A-Za-z0-9]/.test(ch);
  }

  function findPhrase(text, phrase, caseSensitive) {
    var hits = [];
    var hay = caseSensitive ? text : text.toLowerCase();
    var needle = caseSensitive ? phrase : phrase.toLowerCase();
    var from = 0;
    var idx;
    var before;
    var after;
    while (from <= hay.length - needle.length) {
      idx = hay.indexOf(needle, from);
      if (idx < 0) {
        break;
      }
      before = idx === 0 ? "" : text.charAt(idx - 1);
      after = idx + needle.length >= text.length ? "" : text.charAt(idx + needle.length);
      if (!isWordChar(before) && !isWordChar(after)) {
        hits.push({ start: idx, end: idx + needle.length });
      }
      from = idx + 1;
    }
    return hits;
  }

  function overlaps(a, b) {
    return a.start < b.end && b.start < a.end;
  }

  function extractConcepts(text) {
    var taken = [];
    var concepts = [];
    var i;
    var j;
    var hits;
    var phrase;
    var first;
    var extraMap = {};
    var wordRe = /[A-Za-z][A-Za-z0-9'-]*/g;
    var match;
    var raw;
    var key;
    var extras;

    for (i = 0; i < LEXICON.length; i += 1) {
      hits = [];
      for (j = 0; j < LEXICON[i].phrases.length; j += 1) {
        phrase = LEXICON[i].phrases[j];
        hits = hits.concat(findPhrase(text, phrase, LEXICON[i].id === "pe"));
      }
      hits.sort(function (a, b) {
        return a.start - b.start;
      });
      hits = hits.filter(function (hit) {
        var k;
        for (k = 0; k < taken.length; k += 1) {
          if (overlaps(hit, taken[k])) {
            return false;
          }
        }
        return true;
      });
      if (!hits.length) {
        continue;
      }
      for (j = 0; j < hits.length; j += 1) {
        taken.push(hits[j]);
      }
      first = hits[0].start;
      concepts.push({
        id: LEXICON[i].id,
        label: LEXICON[i].label,
        count: hits.length,
        first: first,
        hits: hits,
        kind: "lexicon"
      });
    }

    while ((match = wordRe.exec(text))) {
      raw = match[0];
      key = raw.toLowerCase();
      if (STOP[key] || key.length < 3) {
        continue;
      }
      if (LEXICON.some(function (item) {
        return item.phrases.some(function (p) {
          return p.toLowerCase() === key;
        });
      })) {
        continue;
      }
      if (!extraMap[key]) {
        extraMap[key] = {
          id: "term-" + key,
          label: raw,
          count: 0,
          first: match.index,
          hits: [],
          cap: false,
          kind: "term"
        };
      }
      extraMap[key].count += 1;
      extraMap[key].hits.push({ start: match.index, end: match.index + raw.length });
      if (/^[A-Z]/.test(raw)) {
        extraMap[key].cap = true;
        extraMap[key].label = raw;
      }
    }

    extras = Object.keys(extraMap)
      .map(function (k) {
        return extraMap[k];
      })
      .filter(function (item) {
        return item.cap || item.count >= 2;
      })
      .sort(function (a, b) {
        if (b.count !== a.count) {
          return b.count - a.count;
        }
        return a.first - b.first;
      })
      .slice(0, 6);

    concepts.sort(function (a, b) {
      return a.first - b.first;
    });
    extras.forEach(function (item) {
      concepts.push(item);
    });
    concepts.forEach(function (item, idx) {
      item.n = idx + 1;
    });
    return concepts;
  }

  function renderMarked(text, concepts, activeId) {
    var marks = [];
    concepts.forEach(function (concept) {
      concept.hits.forEach(function (hit) {
        marks.push({
          start: hit.start,
          end: hit.end,
          id: concept.id
        });
      });
    });
    marks.sort(function (a, b) {
      return a.start - b.start || b.end - a.end;
    });
    var html = "";
    var cursor = 0;
    marks.forEach(function (mark) {
      var cls;
      if (mark.start < cursor) {
        return;
      }
      html += escapeHtml(text.slice(cursor, mark.start));
      cls = mark.id === activeId ? "on" : "";
      html +=
        '<mark class="' +
        cls +
        '" data-concept="' +
        escapeHtml(mark.id) +
        '">' +
        escapeHtml(text.slice(mark.start, mark.end)) +
        "</mark>";
      cursor = mark.end;
    });
    html += escapeHtml(text.slice(cursor));
    $("marked").innerHTML = html;
  }

  function renderCallouts(concepts, activeId) {
    var list = $("callouts");
    if (!concepts.length) {
      list.innerHTML = "<li class='note'>No concepts yet. Extract after a transcript is on the desk.</li>";
      return;
    }
    list.innerHTML = concepts
      .map(function (concept) {
        var on = concept.id === activeId ? " on" : "";
        return (
          "<li><button type='button' class='" +
          on.trim() +
          "' data-concept='" +
          escapeHtml(concept.id) +
          "'><span class='num'>" +
          concept.n +
          "</span><span>" +
          escapeHtml(concept.label) +
          "</span><span class='tiny'>" +
          concept.count +
          "</span></button></li>"
        );
      })
      .join("");
  }

  function currentText() {
    return $("transcript").value;
  }

  function runExtract(keepActive) {
    var text = currentText();
    state.concepts = extractConcepts(text);
    if (!keepActive) {
      state.activeConcept = null;
    }
    renderMarked(text, state.concepts, state.activeConcept);
    renderCallouts(state.concepts, state.activeConcept);
    rebuildField(false);
    drawAll();
  }

  function highlightConcept(id) {
    state.activeConcept = id;
    renderMarked(currentText(), state.concepts, id);
    renderCallouts(state.concepts, id);
    var first = $("marked").querySelector("mark.on");
    if (first && first.scrollIntoView) {
      first.scrollIntoView({ block: "nearest" });
    }
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function saveStore(items) {
    localStorage.setItem(STORE_KEY, JSON.stringify(items));
  }

  function renderSaved() {
    var items = loadStore();
    var list = $("saved-list");
    $("saved-empty").classList.toggle("hidden", items.length > 0);
    list.innerHTML = items
      .map(function (item, idx) {
        return (
          "<li><button type='button' data-load='" +
          idx +
          "'>" +
          escapeHtml(item.title) +
          "</button></li>"
        );
      })
      .join("");
  }

  function titleFrom(text) {
    var line = text.split("\n").map(function (s) {
      return s.trim();
    }).filter(Boolean)[0] || "Untitled conversation";
    return line.slice(0, 72);
  }

  function saveCurrent() {
    var text = currentText().trim();
    var items;
    if (!text) {
      $("save-note").textContent = "Nothing to save. Paste or type a transcript first.";
      return;
    }
    items = loadStore();
    items.unshift({
      title: titleFrom(text),
      text: text,
      savedAt: "local"
    });
    saveStore(items.slice(0, 24));
    renderSaved();
    $("save-note").textContent = "Saved in this browser. Nothing is sent.";
  }

  function svgEl(name, attrs) {
    var el = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.keys(attrs || {}).forEach(function (key) {
      el.setAttribute(key, attrs[key]);
    });
    return el;
  }

  function clearSvg(svg) {
    while (svg.firstChild) {
      svg.removeChild(svg.firstChild);
    }
  }

  function addText(svg, x, y, text, size, fill) {
    var t = svgEl("text", {
      x: String(x),
      y: String(y),
      fill: fill || INK,
      "font-size": String(size || 12),
      "font-family": "ui-monospace, Menlo, Consolas, monospace"
    });
    t.textContent = text;
    svg.appendChild(t);
    return t;
  }

  function addCallout(svg, x, y, n, active) {
    svg.appendChild(
      svgEl("circle", {
        cx: String(x),
        cy: String(y),
        r: "11",
        fill: active ? CINNABAR : PAPER,
        stroke: active ? CINNABAR : INK,
        "stroke-width": "1"
      })
    );
    var label = addText(svg, x, y + 4, String(n), 11, active ? "#fff" : INK);
    label.setAttribute("text-anchor", "middle");
  }

  function drawSpiral() {
    var svg = $("svg-spiral");
    var concepts = state.concepts;
    var cx = 250;
    var cy = 270;
    var a = 18;
    var b = 11;
    var i;
    var theta;
    var r;
    var x;
    var y;
    var path = "";
    var steps = 280;
    clearSvg(svg);
    svg.appendChild(svgEl("rect", { x: "8", y: "8", width: "704", height: "624", fill: "none", stroke: INK, "stroke-width": "1" }));
    addText(svg, 24, 32, "PLATE A  ARCHIMEDEAN SPIRAL  r = a + bθ", 12);
    addText(svg, 24, 50, "ORDER OF FIRST APPEARANCE  ·  NTS", 10, "#3d342c");
    for (i = 0; i <= steps; i += 1) {
      theta = (i / steps) * Math.PI * 6.2;
      r = a + b * theta;
      x = cx + r * Math.cos(theta);
      y = cy + r * Math.sin(theta);
      path += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
    }
    svg.appendChild(svgEl("path", { d: path, fill: "none", stroke: INK, "stroke-width": "1" }));
    svg.appendChild(svgEl("circle", { cx: String(cx), cy: String(cy), r: "3", fill: INK }));
    concepts.forEach(function (concept, idx) {
      theta = 0.55 + idx * 0.72;
      r = a + b * theta;
      x = cx + r * Math.cos(theta);
      y = cy + r * Math.sin(theta);
      addCallout(svg, x, y, concept.n, concept.id === state.activeConcept);
      addText(svg, 500, 78 + idx * 20, concept.n + "  " + concept.label, 12, concept.id === state.activeConcept ? CINNABAR : INK);
    });
    if (!concepts.length) {
      addText(svg, 500, 90, "No concepts extracted", 12);
    }
  }

  function fieldSeed() {
    var labels = state.concepts.map(function (c) {
      return c.label;
    }).join("|");
    return hashString(labels + "|" + currentText().length);
  }

  function rebuildField(keepToggles) {
    var rand = mulberry32(fieldSeed());
    var next = [];
    var i;
    var p = state.density / 100;
    if (keepToggles && state.occupied.length === GRID * GRID) {
      return;
    }
    for (i = 0; i < GRID * GRID; i += 1) {
      next.push(rand() < p);
    }
    state.occupied = next;
    state.freeHighlight = {};
  }

  function applyDensity() {
    rebuildField(false);
    drawField();
  }

  function neighbors(idx) {
    var x = idx % GRID;
    var y = Math.floor(idx / GRID);
    var out = [];
    if (x > 0) out.push(idx - 1);
    if (x < GRID - 1) out.push(idx + 1);
    if (y > 0) out.push(idx - GRID);
    if (y < GRID - 1) out.push(idx + GRID);
    return out;
  }

  function findFreeSquares() {
    var seen = {};
    var regions = [];
    var i;
    var stack;
    var region;
    var cur;
    var n;
    for (i = 0; i < state.occupied.length; i += 1) {
      if (state.occupied[i] || seen[i]) {
        continue;
      }
      stack = [i];
      seen[i] = 1;
      region = [];
      while (stack.length) {
        cur = stack.pop();
        region.push(cur);
        neighbors(cur).forEach(function (nb) {
          if (!seen[nb] && !state.occupied[nb]) {
            seen[nb] = 1;
            stack.push(nb);
          }
        });
      }
      regions.push(region);
    }
    regions.sort(function (a, b) {
      return b.length - a.length;
    });
    state.freeHighlight = {};
    regions.slice(0, 3).forEach(function (regionCells) {
      regionCells.forEach(function (idx) {
        state.freeHighlight[idx] = 1;
      });
    });
    drawField();
  }

  function drawField() {
    var svg = $("svg-field");
    var originX = 70;
    var originY = 70;
    var size = 24;
    var i;
    var x;
    var y;
    var herd = 0;
    var free = 0;
    var rect;
    clearSvg(svg);
    svg.appendChild(svgEl("rect", { x: "8", y: "8", width: "704", height: "504", fill: "none", stroke: INK, "stroke-width": "1" }));
    addText(svg, 24, 32, "PLATE B  FREE SQUARE FIELD", 12);
    addText(svg, 24, 50, "INK = HERD    OPEN = FREE SQUARE    CINNABAR = LARGEST OPEN REGIONS", 10, "#3d342c");
    for (i = 0; i < GRID * GRID; i += 1) {
      x = originX + (i % GRID) * size;
      y = originY + Math.floor(i / GRID) * size;
      if (state.occupied[i]) {
        herd += 1;
      } else {
        free += 1;
      }
      rect = svgEl("rect", {
        x: String(x),
        y: String(y),
        width: String(size - 2),
        height: String(size - 2),
        fill: state.occupied[i] ? INK : PAPER,
        stroke: state.freeHighlight[i] ? CINNABAR : INK,
        "stroke-width": state.freeHighlight[i] ? "2" : "0.8",
        "data-cell": String(i),
        cursor: "pointer"
      });
      svg.appendChild(rect);
    }
    addText(svg, 480, 90, "HERD  " + herd, 13);
    addText(svg, 480, 112, "FREE  " + free, 13, CINNABAR);
    addText(svg, 480, 150, "DENSITY  " + state.density, 12);
    addCallout(svg, 500, 200, 1, false);
    addText(svg, 518, 204, "occupied herd", 12);
    addCallout(svg, 500, 230, 2, true);
    addText(svg, 518, 234, "free square", 12);
    $("field-counts").textContent = "Herd " + herd + " · Free " + free;
  }

  function layerRects(exploded) {
    var layers = [];
    var i;
    var gap = exploded ? 28 : 10;
    var top = exploded ? 96 : 150;
    for (i = 0; i < 5; i += 1) {
      layers.push({
        n: i + 1,
        x: 70,
        y: top + i * gap,
        w: 220,
        h: exploded ? 16 : 12
      });
    }
    return layers;
  }

  function drawFieldLines(svg, cx, cy, rx, ry) {
    var i;
    var y;
    var d;
    for (i = 0; i < 7; i += 1) {
      y = cy - 78 + i * 26;
      d =
        "M " +
        (cx - 150) +
        " " +
        y +
        " C " +
        (cx - 70) +
        " " +
        y +
        ", " +
        (cx - rx - 8) +
        " " +
        (y + (y < cy ? -18 : 18)) +
        ", " +
        cx +
        " " +
        (y + (y < cy ? -ry - 10 : ry + 10)) +
        " C " +
        (cx + rx + 8) +
        " " +
        (y + (y < cy ? -18 : 18)) +
        ", " +
        (cx + 70) +
        " " +
        y +
        ", " +
        (cx + 150) +
        " " +
        y;
      svg.appendChild(svgEl("path", { d: d, fill: "none", stroke: INK, "stroke-width": "0.8" }));
    }
  }

  function drawBismuth() {
    var svg = $("svg-bismuth");
    var exploded = state.exploded;
    var layers = layerRects(exploded);
    var i;
    var p;
    clearSvg(svg);
    svg.appendChild(svgEl("rect", { x: "8", y: "8", width: "704", height: "504", fill: "none", stroke: INK, "stroke-width": "1" }));
    addText(svg, 24, 32, exploded ? "PLATE C  BISMUTH  EXPLODED LAYERS" : "PLATE C  BISMUTH  ORTHOGRAPHIC", 12);
    addText(svg, 24, 50, "ILLUSTRATIVE DIAMAGNETIC SLAB  ·  FIELD LINES BEND AROUND THE BODY", 10, "#3d342c");

    addText(svg, 70, 78, "FRONT", 11);
    layers.forEach(function (layer) {
      svg.appendChild(svgEl("rect", {
        x: String(layer.x),
        y: String(layer.y),
        width: String(layer.w),
        height: String(layer.h),
        fill: PAPER,
        stroke: INK,
        "stroke-width": "1"
      }));
      for (p = 0; p < 6; p += 1) {
        svg.appendChild(svgEl("circle", {
          cx: String(layer.x + 24 + p * 32),
          cy: String(layer.y + layer.h / 2),
          r: "3",
          fill: "none",
          stroke: INK,
          "stroke-width": "0.8"
        }));
      }
      if (exploded) {
        addCallout(svg, layer.x + layer.w + 18, layer.y + layer.h / 2, layer.n, false);
      }
    });
    if (!exploded) {
      drawFieldLines(svg, 180, 186, 110, 42);
    }

    addText(svg, 400, 78, "TOP", 11);
    svg.appendChild(svgEl("rect", { x: "400", y: "92", width: "240", height: "120", fill: PAPER, stroke: INK, "stroke-width": "1" }));
    for (i = 0; i < 5; i += 1) {
      for (p = 0; p < 8; p += 1) {
        svg.appendChild(svgEl("circle", {
          cx: String(418 + p * 28),
          cy: String(110 + i * 20),
          r: "4",
          fill: "none",
          stroke: INK,
          "stroke-width": "0.8"
        }));
      }
    }

    addText(svg, 400, 250, "SIDE", 11);
    svg.appendChild(svgEl("rect", { x: "400", y: "264", width: "70", height: "150", fill: PAPER, stroke: INK, "stroke-width": "1" }));
    for (i = 0; i < 5; i += 1) {
      svg.appendChild(svgEl("line", {
        x1: "400",
        y1: String(264 + (i + 1) * 25),
        x2: "470",
        y2: String(264 + (i + 1) * 25),
        stroke: INK,
        "stroke-width": "0.8"
      }));
    }
    addText(svg, 490, 300, "layered stack", 12);
    addText(svg, 490, 322, "porous cells", 12);
    addText(svg, 490, 344, "element 83", 12);
    addCallout(svg, 500, 380, 1, false);
    addText(svg, 518, 384, "bismuth body", 12);
    addCallout(svg, 500, 410, 2, true);
    addText(svg, 518, 414, "bent field line", 12);
    addText(svg, 70, 470, "Thrust and stabilization stay speculative. No measurement is claimed.", 11, "#3d342c");
  }

  function drawSignal() {
    var svg = $("svg-signal");
    clearSvg(svg);
    svg.appendChild(svgEl("rect", { x: "8", y: "8", width: "704", height: "504", fill: "none", stroke: INK, "stroke-width": "1" }));
    addText(svg, 24, 32, "PLATE D  SIGNAL ROUND TRIP", 12);
    addText(svg, 24, 50, "SENDER TO REFLECTOR TO RECEIVER  ·  ILLUSTRATIVE LOG", 10, "#3d342c");

    function node(x, y, label, n) {
      svg.appendChild(svgEl("rect", { x: String(x), y: String(y), width: "120", height: "54", fill: PAPER, stroke: INK, "stroke-width": "1" }));
      addCallout(svg, x + 16, y + 16, n, false);
      addText(svg, x + 34, y + 32, label, 12);
    }

    node(60, 120, "SENDER", 1);
    node(300, 120, "REFLECTOR", 2);
    node(540, 120, "RECEIVER", 3);

    svg.appendChild(svgEl("line", { x1: "180", y1: "136", x2: "300", y2: "136", stroke: INK, "stroke-width": "1" }));
    svg.appendChild(svgEl("polygon", { points: "292,131 300,136 292,141", fill: INK }));
    svg.appendChild(svgEl("line", { x1: "420", y1: "158", x2: "540", y2: "158", stroke: CINNABAR, "stroke-width": "1.2" }));
    svg.appendChild(svgEl("polygon", { points: "532,153 540,158 532,163", fill: CINNABAR }));
    addText(svg, 210, 124, "OUT", 11);
    addText(svg, 450, 178, "BACK", 11, CINNABAR);

    svg.appendChild(svgEl("rect", { x: "60", y: "230", width: "600", height: "230", fill: PAPER, stroke: INK, "stroke-width": "1" }));
    addText(svg, 76, 256, "ROUND TRIP RECORD", 12);
    addText(svg, 76, 286, "01  t0   sender emits the outgoing mark", 12);
    addText(svg, 76, 312, "02  t1   reflector returns the same mark", 12);
    addText(svg, 76, 338, "03  t2   receiver writes the back path", 12);
    addText(svg, 76, 364, "04  t3   record closes as one round trip", 12);
    addText(svg, 76, 400, "Times are drawing labels, not measured delays.", 11, "#3d342c");
    addText(svg, 76, 424, "A closed record means the out and back marks match.", 11, "#3d342c");
  }

  function drawPe() {
    var svg = $("svg-pe");
    var t = state.peRelease / 100;
    var pe = 1 - t;
    var ke = t;
    var i;
    var x;
    var yPe;
    var yKe;
    var pathPe = "";
    var pathKe = "";
    clearSvg(svg);
    svg.appendChild(svgEl("rect", { x: "8", y: "8", width: "704", height: "504", fill: "none", stroke: INK, "stroke-width": "1" }));
    addText(svg, 24, 32, "PLATE E  PE  POTENTIAL TO KINETIC", 12);
    addText(svg, 24, 50, "ILLUSTRATIVE CURVE  ·  NOT A LAB TRACE", 10, "#3d342c");

    svg.appendChild(svgEl("line", { x1: "70", y1: "400", x2: "500", y2: "400", stroke: INK, "stroke-width": "1" }));
    svg.appendChild(svgEl("line", { x1: "70", y1: "400", x2: "70", y2: "90", stroke: INK, "stroke-width": "1" }));
    addText(svg, 40, 96, "E", 11);
    addText(svg, 490, 418, "release", 11);

    for (i = 0; i <= 40; i += 1) {
      x = 70 + (i / 40) * 420;
      yPe = 400 - (1 - i / 40) * 260;
      yKe = 400 - (i / 40) * 260;
      pathPe += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + yPe.toFixed(1);
      pathKe += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + yKe.toFixed(1);
    }
    svg.appendChild(svgEl("path", { d: pathPe, fill: "none", stroke: INK, "stroke-width": "1.4" }));
    svg.appendChild(svgEl("path", { d: pathKe, fill: "none", stroke: CINNABAR, "stroke-width": "1.4" }));

    x = 70 + t * 420;
    svg.appendChild(svgEl("line", { x1: String(x), y1: "90", x2: String(x), y2: "400", stroke: INK, "stroke-width": "0.7", "stroke-dasharray": "3 3" }));

    svg.appendChild(svgEl("rect", { x: "540", y: "120", width: "50", height: "240", fill: PAPER, stroke: INK, "stroke-width": "1" }));
    svg.appendChild(svgEl("rect", { x: "540", y: String(360 - pe * 240), width: "50", height: String(pe * 240), fill: INK }));
    addText(svg, 536, 380, "PE", 12);

    svg.appendChild(svgEl("rect", { x: "620", y: "120", width: "50", height: "240", fill: PAPER, stroke: INK, "stroke-width": "1" }));
    svg.appendChild(svgEl("rect", { x: "620", y: String(360 - ke * 240), width: "50", height: String(ke * 240), fill: CINNABAR }));
    addText(svg, 616, 380, "KE", 12);

    addText(svg, 540, 420, "PE " + Math.round(pe * 100), 12);
    addText(svg, 540, 442, "KE " + Math.round(ke * 100), 12, CINNABAR);
    addText(svg, 70, 450, "Ink curve is potential. Cinnabar curve is kinetic. Units are sketch marks.", 11, "#3d342c");
    addText(svg, 70, 472, "See /pe/ for the hub potential energy course.", 11, "#3d342c");
  }

  function drawAll() {
    drawSpiral();
    drawField();
    drawBismuth();
    drawSignal();
    drawPe();
  }

  var SHEETS = {
    spiral: { no: "03", title: "Archimedean spiral" },
    field: { no: "04", title: "Free square field" },
    bismuth: { no: "05", title: "Bismuth storage" },
    signal: { no: "06", title: "Signal round trip" },
    pe: { no: "07", title: "PE potential to kinetic" }
  };

  function setView(view) {
    state.view = view;
    ["spiral", "field", "bismuth", "signal", "pe"].forEach(function (name) {
      var tab = $("tab-" + name);
      var panel = $("view-" + name);
      var on = name === view;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      panel.classList.toggle("hidden", !on);
    });
    $("sheet-no").textContent = SHEETS[view].no;
    $("sheet-no-2").textContent = SHEETS[view].no;
    $("sheet-title").textContent = SHEETS[view].title;
  }

  function bindNav() {
    var toggle = document.querySelector(".navbar-toggler");
    var menu = $("navmenu");
    if (!toggle || !menu) {
      return;
    }
    toggle.addEventListener("click", function () {
      var open = menu.classList.toggle("show");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function bind() {
    $("save-btn").addEventListener("click", saveCurrent);
    $("seed-btn").addEventListener("click", function () {
      $("transcript").value = SEED;
      runExtract(false);
    });
    $("extract-btn").addEventListener("click", function () {
      runExtract(false);
    });
    $("transcript").addEventListener("input", function () {
      runExtract(true);
    });
    $("saved-list").addEventListener("click", function (ev) {
      var btn = ev.target.closest("button[data-load]");
      var items;
      if (!btn) {
        return;
      }
      items = loadStore();
      if (items[Number(btn.getAttribute("data-load"))]) {
        $("transcript").value = items[Number(btn.getAttribute("data-load"))].text;
        runExtract(false);
      }
    });
    $("callouts").addEventListener("click", function (ev) {
      var btn = ev.target.closest("button[data-concept]");
      if (btn) {
        highlightConcept(btn.getAttribute("data-concept"));
        drawSpiral();
      }
    });
    ["spiral", "field", "bismuth", "signal", "pe"].forEach(function (name) {
      $("tab-" + name).addEventListener("click", function () {
        setView(name);
      });
    });
    $("density").addEventListener("input", function () {
      state.density = Number($("density").value);
      applyDensity();
    });
    $("find-free").addEventListener("click", findFreeSquares);
    $("reset-field").addEventListener("click", function () {
      rebuildField(false);
      drawField();
    });
    $("svg-field").addEventListener("click", function (ev) {
      var cell = ev.target.getAttribute("data-cell");
      var idx;
      if (cell == null) {
        return;
      }
      idx = Number(cell);
      state.occupied[idx] = !state.occupied[idx];
      state.freeHighlight = {};
      drawField();
    });
    $("explode-btn").addEventListener("click", function () {
      state.exploded = !state.exploded;
      $("explode-btn").setAttribute("aria-pressed", state.exploded ? "true" : "false");
      $("explode-btn").textContent = state.exploded ? "Orthographic views" : "Exploded view";
      drawBismuth();
    });
    $("pe-release").addEventListener("input", function () {
      state.peRelease = Number($("pe-release").value);
      drawPe();
    });
    bindNav();
  }

  function init() {
    $("transcript").value = SEED;
    renderSaved();
    bind();
    runExtract(false);
    setView("spiral");
    $("sheet-no").textContent = "01";
    $("sheet-no-2").textContent = "01";
    $("sheet-title").textContent = "Transcript desk";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
