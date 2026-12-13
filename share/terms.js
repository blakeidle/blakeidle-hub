(function () {
  "use strict";
  var pop = document.createElement("div");
  pop.className = "def-pop";
  pop.setAttribute("role", "tooltip");
  pop.hidden = true;
  document.body.appendChild(pop);

  var by = {};
  var anchor = null;
  var pinned = false;

  function place() {
    if (!anchor || pop.hidden) return;
    var r = anchor.getBoundingClientRect();
    var w = pop.offsetWidth;
    var h = pop.offsetHeight;
    var x = r.left;
    if (x + w > window.innerWidth - 8) x = window.innerWidth - w - 8;
    if (x < 8) x = 8;
    var y = r.bottom + 6;
    if (y + h > window.innerHeight - 8) y = Math.max(8, r.top - h - 6);
    pop.style.left = x + "px";
    pop.style.top = y + "px";
  }

  function show(el, pin) {
    var id = el.getAttribute("data-term");
    var item = by[id];
    if (!item) return;
    pop.textContent = "";
    var title = document.createElement("b");
    title.textContent = item.term;
    var body = document.createElement("p");
    body.textContent = item.definition;
    pop.appendChild(title);
    pop.appendChild(body);
    pop.hidden = false;
    anchor = el;
    if (pin) pinned = true;
    place();
    if (typeof window.hubTermOpened === "function") window.hubTermOpened(item);
  }

  function hide() {
    pop.hidden = true;
    anchor = null;
    pinned = false;
  }

  function bind(el) {
    if (el.getAttribute("data-term-bound") === "1") return;
    el.setAttribute("data-term-bound", "1");
    el.classList.add("term");
    if (el.tagName === "BUTTON" && !el.hasAttribute("type")) el.type = "button";
    el.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "touch" || pinned) return;
      show(el, false);
    });
    el.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "touch" || pinned) return;
      hide();
    });
    el.addEventListener("focus", function () { if (!pinned) show(el, false); });
    el.addEventListener("blur", function () { if (!pinned) hide(); });
    el.addEventListener("click", function (e) {
      e.preventDefault();
      if (!pop.hidden && anchor === el && pinned) hide();
      else show(el, true);
    });
  }

  function bindAll() {
    document.querySelectorAll("[data-term]").forEach(bind);
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") hide();
  });
  document.addEventListener("pointerdown", function (e) {
    if (pop.hidden) return;
    if (e.target === pop || pop.contains(e.target)) return;
    if (e.target.closest && e.target.closest("[data-term]")) return;
    hide();
  });
  function wordVisible(el) {
    if (!el || !el.isConnected) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return false;
    var node = el.parentElement;
    while (node && node !== document.documentElement) {
      var style = window.getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden") return false;
      var clip = /auto|scroll|hidden|clip/.test(style.overflow + style.overflowX + style.overflowY);
      if (clip) {
        var box = node.getBoundingClientRect();
        var seen = r.bottom > box.top && r.top < box.bottom && r.right > box.left && r.left < box.right;
        if (!seen) return false;
      }
      node = node.parentElement;
    }
    return true;
  }

  window.addEventListener("resize", hide);
  window.addEventListener("scroll", function () {
    if (pop.hidden || !anchor) return;
    if (!pinned || !wordVisible(anchor)) hide();
    else place();
  }, true);

  window.hubGlossary = fetch("/glossary/glossary.json", { credentials: "same-origin" })
    .then(function (res) {
      if (!res.ok) throw new Error("glossary");
      return res.json();
    })
    .then(function (list) {
      if (!Array.isArray(list)) throw new Error("glossary");
      list.forEach(function (item) {
        if (item && item.id) by[item.id] = item;
      });
      bindAll();
      return list;
    })
    .catch(function () {
      return [];
    });
})();
