/* Folio — script of every theme (folio_site build 40), copied as assets/js/base.js.
   The pages work without it: it adds
   1. the selection: pieces kept in this browser (localStorage), sent in one message;
   2. the phone menu: a button opening a panel over the page;
   3. the sliding home tiles on a phone (settings "home_stack"): each tile covers the previous one.
   Nothing is sent anywhere by this script: the visitor sends the message from WhatsApp or Telegram.
   The texts come from the page (data-* attributes written by folio_site from the settings form). */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, body = doc.body;
  root.classList.add("js");

  /* 1. Selection -------------------------------------------------------------- */
  var KEY = "folio-selection:" + (body.getAttribute("data-site") || "site");

  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
  }
  function storable() {
    try { localStorage.setItem(KEY + ":t", "1"); localStorage.removeItem(KEY + ":t"); return true; }
    catch (e) { return false; }
  }
  function fill(tpl, values) {
    return String(tpl || "").replace(/\{(\w+)\}/g, function (m, k) { return values[k] != null ? values[k] : m; });
  }
  /* 1234.5 -> "1,234.50"; 58 -> "58" (same rules as money in folio_site) */
  function amount(v) {
    var a = v.toFixed(2);
    if (a.slice(-3) === ".00") a = a.slice(0, -3);
    var dot = a.indexOf("."), ip = dot < 0 ? a : a.slice(0, dot), rest = dot < 0 ? "" : a.slice(dot);
    return ip.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + rest;
  }
  function count() { return load().length; }
  function showCount() {
    var n = count();
    doc.querySelectorAll(".selection-link, .menu-selection").forEach(function (e) { e.hidden = n === 0; });
    doc.querySelectorAll(".selection-count").forEach(function (e) { e.textContent = n ? String(n) : ""; });
  }

  /* product page: "Add to my selection" */
  var add = doc.querySelector(".selection-add");
  if (add && storable()) {
    add.parentNode.hidden = false;
    var status = doc.querySelector(".selection-added-text"), see = doc.querySelector(".selection-see");
    add.addEventListener("click", function () {
      var sizes = doc.querySelector(".product-sizes"), size = "";
      if (sizes) {
        var c = sizes.querySelector("input:checked");
        if (!c) {
          status.textContent = add.getAttribute("data-choose");
          var first = sizes.querySelector("input");
          if (first) first.focus();
          return;
        }
        size = c.value;
      }
      var d = add.dataset, list = load(), id = d.id + "|" + size;
      var item = { key: id, id: d.id, name: d.name, designation: d.designation, colour: d.colour,
        size: size, price: d.price, amount: d.amount, img: d.img, url: d.url };
      var found = false;
      list.forEach(function (x, i) { if (x.key === id) { list[i] = item; found = true; } });
      if (!found) list.push(item);
      save(list);
      var piece = d.name + (d.colour ? ", " + d.colour : "") + (size ? ", " + fill(d.sizeLabel, { size: size }) : "");
      status.textContent = fill(d.added, { piece: piece, n: list.length });
      if (see) see.hidden = false;
      showCount();
    });
  }

  /* page of the selection */
  var sel = doc.querySelector(".selection");
  if (sel) {
    var ul = sel.querySelector(".selection-list"), empty = sel.querySelector(".selection-empty"),
        total = sel.querySelector(".selection-total"), copied = sel.querySelector(".selection-copied"),
        actions = sel.querySelector(".selection-actions"), sd = sel.dataset;
    var line = function (x) {
      return "- " + x.name + (x.designation ? " (" + x.designation + ")" : "") + (x.colour ? ", " + x.colour : "") +
        " [" + x.id + "]" + (x.size ? ", " + fill(sd.sizeLabel, { size: x.size }) : "") + (x.price ? ", " + x.price : "");
    };
    var message = function (list) {
      return sd.message + "\n" + list.map(line).join("\n");
    };
    var draw = function () {
      var list = load();
      ul.textContent = "";
      list.forEach(function (x) {
        var li = doc.createElement("li"); li.className = "selection-item" + (x.img ? "" : " selection-item-no-photo");
        if (x.img) {
          var im = doc.createElement("img"); im.src = x.img; im.alt = ""; im.loading = "lazy"; im.width = 84; im.height = 112;
          li.appendChild(im);
        }
        var txt = doc.createElement("div"); txt.className = "selection-item-text";
        var a = doc.createElement("a"); a.href = x.url; a.className = "selection-item-name"; a.textContent = x.name;
        txt.appendChild(a);
        var det = doc.createElement("p"); det.className = "selection-item-details";
        det.textContent = [x.designation, x.colour, x.size ? fill(sd.sizeLabel, { size: x.size }) : "", x.id].filter(Boolean).join(" · ");
        txt.appendChild(det);
        if (x.price) { var pr = doc.createElement("p"); pr.className = "selection-item-price"; pr.textContent = x.price; txt.appendChild(pr); }
        var rm = doc.createElement("button"); rm.type = "button"; rm.className = "selection-remove";
        rm.textContent = sd.remove; rm.setAttribute("aria-label", sd.remove + ": " + x.name + (x.size ? " " + x.size : ""));
        rm.addEventListener("click", function () {
          save(load().filter(function (y) { return y.key !== x.key; }));
          draw(); showCount();
          var h = doc.querySelector(".selection-page h1"); if (h) { h.tabIndex = -1; h.focus(); }
        });
        txt.appendChild(rm);
        li.appendChild(txt);
        ul.appendChild(li);
      });
      empty.hidden = list.length > 0;
      actions.hidden = list.length === 0;
      var sum = 0, all = list.length > 0;
      list.forEach(function (x) { var v = parseFloat(x.amount); if (isNaN(v)) all = false; else sum += v; });
      total.hidden = list.length === 0;
      total.textContent = fill(list.length === 1 ? sd.piece : sd.pieces, { n: list.length }) +
        (all ? " · " + fill(sd.cur, { n: amount(sum) }) : "");
      var msg = encodeURIComponent(message(list));
      sel.querySelectorAll(".selection-send").forEach(function (b) { b.href = b.getAttribute("data-base") + msg; });
    };
    draw();
    var copy = sel.querySelector(".selection-copy");
    if (copy) copy.addEventListener("click", function () {
      var text = message(load());
      var done = function () { copied.textContent = sd.copied; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
      else {
        var t = doc.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
        body.appendChild(t); t.select(); try { doc.execCommand("copy"); done(); } catch (e) {} body.removeChild(t);
      }
    });
  }
  showCount();
  window.addEventListener("storage", function (e) { if (e.key === KEY) showCount(); });

  /* 2. Phone menu ------------------------------------------------------------ */
  var toggle = doc.querySelector(".menu-toggle"), panel = doc.getElementById("menu-panel");
  if (toggle && panel) {
    toggle.hidden = false;
    var closeBtn = panel.querySelector(".menu-close"), main = doc.getElementById("main");
    var open = function () {
      panel.hidden = false; toggle.setAttribute("aria-expanded", "true");
      root.classList.add("menu-open");
      if (main) main.setAttribute("inert", "");
      closeBtn.focus();
    };
    var close = function (back) {
      panel.hidden = true; toggle.setAttribute("aria-expanded", "false");
      root.classList.remove("menu-open");
      if (main) main.removeAttribute("inert");
      panel.querySelectorAll(".menu-sub").forEach(function (s) { s.hidden = true; });
      panel.querySelectorAll(".menu-more").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      panel.classList.remove("menu-in-sub");
      if (back !== false) toggle.focus();
    };
    toggle.addEventListener("click", function () { if (panel.hidden) open(); else close(); });
    closeBtn.addEventListener("click", function () { close(); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) close(); });
    panel.querySelectorAll(".menu-more").forEach(function (b) {
      var sub = b.nextElementSibling;
      b.addEventListener("click", function () {
        sub.hidden = false; b.setAttribute("aria-expanded", "true"); panel.classList.add("menu-in-sub");
        var first = sub.querySelector(".menu-back"); if (first) first.focus();
      });
      sub.querySelector(".menu-back").addEventListener("click", function () {
        sub.hidden = true; b.setAttribute("aria-expanded", "false"); panel.classList.remove("menu-in-sub"); b.focus();
      });
    });
    /* the panel is for phones: back to a computer width, it closes */
    var wide = window.matchMedia("(min-width: 48rem)");
    var onWide = function () { if (wide.matches && !panel.hidden) close(false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide); else if (wide.addListener) wide.addListener(onWide);
    /* a link of the panel to the page itself (#anchor): close first */
    panel.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) close(false); });
  }

  /* 3. Sliding home tiles on a phone ------------------------------------------ */
  /* each tile stays stuck while the next one slides over it; a tile taller than the screen
     is stuck by its bottom, so that all of it is read first */
  if (body.classList.contains("home-stack")) {
    var tiles = doc.querySelectorAll(".home-stack .page > .cover, .home-stack .page-body > .section");
    var place = function () {
      var h = window.innerHeight;
      tiles.forEach(function (t) { t.style.setProperty("--stick", Math.min(0, h - t.offsetHeight) + "px"); });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("load", place);
  }
})();
