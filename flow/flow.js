(function () {
  "use strict";
  var KEY = "hub-artifact-ledger";
  var SVG = "http://www.w3.org/2000/svg";
  var seenTerms = {};
  var graph = { nodes: [], edges: [] };
  var termList = "";

  var ledgerEl = document.getElementById("ledger");
  var mini = document.getElementById("ledger-mini");
  var mapEl = document.getElementById("map");
  var log = document.getElementById("chat-log");
  var input = document.getElementById("chat-input");
  var form = document.getElementById("chat-form");
  var toggle = document.getElementById("chat-toggle");
  var chat = document.getElementById("chat");
  var pendingFocus = null;

  function readLedger() {
    try {
      var raw = localStorage.getItem(KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (err) {
      return [];
    }
  }

  function writeLedger(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, 80)));
      return true;
    } catch (err) {
      return false;
    }
  }

  function stamp(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
  }

  function renderLedger(list) {
    ledgerEl.textContent = "";
    if (!list.length) {
      var empty = document.createElement("p");
      empty.className = "note";
      empty.textContent = "No lines yet.";
      ledgerEl.appendChild(empty);
    } else {
      var ul = document.createElement("ol");
      ul.className = "ledger";
      list.forEach(function (row) {
        var li = document.createElement("li");
        var time = document.createElement("time");
        time.dateTime = row.t || "";
        time.textContent = stamp(row.t) + " ";
        var span = document.createElement("span");
        span.textContent = row.line || "";
        li.appendChild(time);
        li.appendChild(span);
        ul.appendChild(li);
      });
      ledgerEl.appendChild(ul);
    }
    if (mini) mini.textContent = list.length + (list.length === 1 ? " line" : " lines");
  }

  function addLine(text, focusId) {
    var list = readLedger();
    list.unshift({ t: new Date().toISOString(), line: text });
    var kept = writeLedger(list);
    renderLedger(readLedger());
    draw(focusId);
    if (!kept) {
      var warn = document.createElement("p");
      warn.className = "note";
      warn.textContent = "This browser did not keep the ledger.";
      ledgerEl.insertBefore(warn, ledgerEl.firstChild);
    }
  }

  window.hubTermOpened = function (item) {
    if (!item || !item.id || seenTerms[item.id]) return;
    seenTerms[item.id] = true;
    addLine("Term: " + item.term);
  };

  function say(kind, text) {
    var p = document.createElement("p");
    p.className = kind === "you" ? "shell-chat-you" : "shell-chat-reply";
    var b = document.createElement("b");
    b.textContent = kind === "you" ? "You" : "Here";
    p.appendChild(b);
    p.appendChild(document.createTextNode(": " + text));
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
  }

  function reply(text) {
    var low = text.toLowerCase().replace(/\s+/g, " ").trim();
    if (low === "help") return "This chat stays in this browser. Each line is written to the ledger on this device. Nothing is sent. Try ledger, map, or terms.";
    if (low === "ledger") return "The ledger is the list on the right. Newest line first. It is kept in this browser only.";
    if (low === "map" || low === "chart") return "Solid lines are links already on the site. A gold dashed line means one ledger line names both pages.";
    if (low === "terms") return termList || "Definitions are still loading.";
    return "Saved on this device. Nothing was sent.";
  }

  function onSend(event) {
    event.preventDefault();
    var text = input.value.replace(/\s+/g, " ").trim();
    if (!text) return;
    input.value = "";
    say("you", text);
    addLine("Chat: " + text.slice(0, 160));
    say("here", reply(text));
  }

  function setShut(shut) {
    chat.classList.toggle("is-shut", shut);
    document.body.classList.toggle("chat-shut", shut);
    toggle.setAttribute("aria-expanded", shut ? "false" : "true");
    toggle.textContent = shut ? "Chat" : "Hide";
  }

  function svg(name, attrs) {
    var node = document.createElementNS(SVG, name);
    Object.keys(attrs || {}).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    return node;
  }

  function diamond(x, y, s) {
    return [x, y - s, x + s, y, x, y + s, x - s, y].join(" ");
  }

  function triangle(x, y, s) {
    return [x, y - s, x + s, y + s * 0.85, x - s, y + s * 0.85].join(" ");
  }

  function nodeById(id) {
    for (var i = 0; i < graph.nodes.length; i++) {
      if (graph.nodes[i].id === id) return graph.nodes[i];
    }
    return null;
  }

  function mentions(line, label) {
    var hay = (line || "").toLowerCase();
    var needle = (label || "").toLowerCase();
    if (!needle) return false;
    if (needle.indexOf(" ") !== -1 || needle.indexOf("-") !== -1) return hay.indexOf(needle) !== -1;
    return new RegExp("\\b" + needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(line || "");
  }

  function ledgerEdges(list) {
    var extra = [];
    var nodes = graph.nodes;
    list.forEach(function (row) {
      var hit = [];
      nodes.forEach(function (node) {
        if (mentions(row.line, node.label)) hit.push(node.id);
      });
      for (var a = 0; a < hit.length; a++) {
        for (var b = a + 1; b < hit.length; b++) {
          extra.push({ from: hit[a], to: hit[b], note: "Named together in the ledger" });
        }
      }
    });
    return extra;
  }

  function layout() {
    var hub = nodeById("hub") || graph.nodes[0];
    var rest = graph.nodes.filter(function (node) { return node !== hub; });
    var cx = 320;
    var cy = 210;
    if (hub) { hub.x = cx; hub.y = cy; }
    rest.forEach(function (node, i) {
      var angle = (-Math.PI / 2) + (i * 2 * Math.PI / rest.length);
      node.x = cx + Math.cos(angle) * 250;
      node.y = cy + Math.sin(angle) * 155;
    });
  }

  function addShape(parent, node) {
    var shape;
    if (node.shape === "diamond") {
      shape = svg("polygon", { points: diamond(node.x, node.y, 11), fill: node.color });
    } else if (node.shape === "triangle") {
      shape = svg("polygon", { points: triangle(node.x, node.y, 12), fill: node.color });
    } else {
      shape = svg("circle", { cx: node.x, cy: node.y, r: 10, fill: node.color });
    }
    shape.setAttribute("aria-hidden", "true");
    parent.appendChild(shape);
  }

  function draw(focusId) {
    if (!graph.nodes.length) return;
    layout();
    var list = readLedger();
    var root = svg("svg", {
      viewBox: "0 0 640 430",
      role: "group",
      "aria-label": "Hub pages and the links between them"
    });
    var title = svg("title", {});
    title.textContent = "Hub pages and the links between them";
    root.appendChild(title);

    function line(edge, dashed) {
      var a = nodeById(edge.from);
      var b = nodeById(edge.to);
      if (!a || !b) return;
      var stroke = svg("line", {
        x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        stroke: dashed ? "#E69F00" : "#3e5168",
        "stroke-width": dashed ? "2" : "1.5",
        "stroke-dasharray": dashed ? "5 4" : "0",
        fill: "none"
      });
      stroke.setAttribute("aria-hidden", "true");
      root.appendChild(stroke);
    }

    graph.edges.forEach(function (edge) { line(edge, false); });
    ledgerEdges(list).forEach(function (edge) { line(edge, true); });

    graph.nodes.forEach(function (node) {
      var g = svg("g", { tabindex: "0", role: "button" });
      g.setAttribute("data-node", node.id);
      g.setAttribute("aria-label", node.label + ". " + (node.note || ""));
      addShape(g, node);
      var text = svg("text", {
        x: node.x,
        y: node.y + 26,
        "text-anchor": "middle",
        fill: "#1c2836",
        "font-size": "13",
        "font-family": "ONE, sans-serif",
        "font-weight": node.id === "hub" ? "700" : "600"
      });
      text.textContent = node.label;
      text.setAttribute("aria-hidden", "true");
      if (node.id === "hub") {
        var plate = svg("rect", {
          x: node.x - 24,
          y: node.y + 14,
          width: 48,
          height: 16,
          fill: "#e8eef6"
        });
        plate.setAttribute("aria-hidden", "true");
        g.appendChild(plate);
      }
      g.appendChild(text);
      var hit = svg("circle", { cx: node.x, cy: node.y, r: 22, fill: "transparent" });
      hit.setAttribute("aria-hidden", "true");
      g.appendChild(hit);
      function openNode(fromKey) {
        addLine("Node: " + node.label + (node.path ? " " + node.path : ""), fromKey ? node.id : null);
        if (fromKey) return;
        var again = mapEl.querySelector('[data-node="' + node.id + '"]');
        if (again) again.focus();
      }
      g.addEventListener("click", function () { openNode(false); });
      g.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (e.repeat) return;
        openNode(true);
      });
      root.appendChild(g);
    });

    mapEl.textContent = "";
    mapEl.appendChild(root);
    if (focusId) pendingFocus = focusId;
  }

  function focusLeftTheDiagram() {
    var active = document.activeElement;
    if (!active || active === document.body || active === document.documentElement) return false;
    return !mapEl.contains(active);
  }

  document.addEventListener("pointerdown", function () {
    pendingFocus = null;
  });

  document.addEventListener("keyup", function (e) {
    if (!pendingFocus) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    var id = pendingFocus;
    pendingFocus = null;
    if (focusLeftTheDiagram()) return;
    var again = mapEl.querySelector('[data-node="' + id + '"]');
    if (again) again.focus();
  });

  form.addEventListener("submit", onSend);
  toggle.addEventListener("click", function () {
    var shut = !chat.classList.contains("is-shut");
    setShut(shut);
    addLine(shut ? "Chat closed" : "Chat opened");
  });

  if (window.matchMedia("(max-height: 640px)").matches) setShut(true);

  renderLedger(readLedger());
  addLine("Opened this page");

  fetch("/flow/graph.json", { credentials: "same-origin" })
    .then(function (res) {
      if (!res.ok) throw new Error("graph");
      return res.json();
    })
    .then(function (data) {
      graph = data || graph;
      draw();
    })
    .catch(function () {
      mapEl.textContent = "The diagram file did not load.";
    });

  if (window.hubGlossary && window.hubGlossary.then) {
    window.hubGlossary.then(function (list) {
      termList = (list || []).map(function (item) { return item.term; }).join(", ");
    });
  }

  function fitHubNav() {
    var nav = document.querySelector(".hubnav");
    if (!nav) return;
    document.body.style.paddingTop = nav.offsetHeight + "px";
  }
  fitHubNav();
  window.addEventListener("resize", fitHubNav);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHubNav);
  if (window.ResizeObserver) {
    var hubNav = document.querySelector(".hubnav");
    if (hubNav) new ResizeObserver(fitHubNav).observe(hubNav);
  }
})();
