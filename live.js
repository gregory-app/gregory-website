/* What moves under the scroll, and the live cards. Without it, for less motion and in a very low window, the page is the
   same page: its screens follow one another and every card stands finished. */
(function () {
  "use strict";
  var root = document.documentElement;
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, e) { return (e || document).querySelector(s); };
  var $$ = function (s, e) { return Array.prototype.slice.call((e || document).querySelectorAll(s)); };
  var cl = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, v)); };
  var mix = function (a, b, p) { return a + (b - a) * p; };
  var io = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  var smooth = function (p) { return p * p * (3 - 2 * p); };
  var usd = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };
  var num = function (n) { return Math.round(n).toLocaleString("en-US"); };
  var NS = "http://www.w3.org/2000/svg";
  function svg(name, at, into) { var e = document.createElementNS(NS, name); for (var k in at) e.setAttribute(k, at[k]); if (into) into.append(e); return e; }
  function kids(list) { list.forEach(function (e, k) { e.style.setProperty("--k", k); }); return list; }
  // a run of so many milliseconds; at once for less motion
  function run(ms, step, done) {
    if (calm) { step(1); if (done) done(); return; }
    var t0 = 0;
    requestAnimationFrame(function f(n) { t0 = t0 || n; var p = cl((n - t0) / ms); step(p); if (p < 1) requestAnimationFrame(f); else if (done) done(); });
  }
  function later(ms, f) { return setTimeout(f, calm ? 0 : ms); }
  if (!calm) root.classList.add("lively");

  /* ---- the cards. Each is finished in the page itself; begin() winds it back, go() plays it once it is reached */
  var live = {
    // the days run down to what is left
    stock: function (el) {
      var rows = $$("li", el).map(function (li) { var n = $(".n", li), bar = $(".meter > i", li); return { li: li, n: n, bar: bar, days: +n.textContent, to: +bar.style.getPropertyValue("--to") }; });
      function at(p) { rows.forEach(function (r) { r.n.textContent = Math.round(mix(40, r.days, p)); r.bar.style.setProperty("--to", mix(1, r.to, p)); r.li.classList.toggle("full", mix(40, r.days, p) > 26); }); }
      return { begin: function () { at(0); }, go: function () { run(1900, function (p) { at(io(p)); }); } };
    },
    // a month of boxes, then the bill beside them
    bill: function (el) {
      var days = $(".days", el), foot = $(".foot", el), said = foot.innerHTML, n = $$(".n", el);
      for (var d = 1; d <= 30; d++) { var i = document.createElement("i"), v = d <= 10 ? 242 : 241; i.style.setProperty("--h", v / 242 * 92 + 8 * (d <= 10)); i.style.setProperty("--k", d); i.dataset.say = d + " November: " + v + " boxes shipped"; days.append(i); }
      days.addEventListener("pointerover", function (e) { if (e.target.dataset.say) foot.textContent = e.target.dataset.say; });
      days.addEventListener("pointerleave", function () { foot.innerHTML = said; });
      function at(p) { n[0].textContent = num(8440 * p); n[1].textContent = num(7240 * p); }
      return { begin: function () { at(0); }, go: function () { run(1300, function (p) { at(io(p)); }); } };
    },
    // drag, and the coats go out
    locked: function (el) {
      var r = $("input", el), free = $(".slide > i", el), wait = $(".hatch > i", el), w = $(".w", el), k = $(".k", el), sum = $(".sum", el), foot = $(".foot", el), touched = false;
      function at(v) {
        var p = v / 180; r.value = v; free.style.width = p * 100 + "%"; wait.style.clipPath = "inset(0 " + p * 100 + "% 0 0)";
        w.textContent = k.textContent = num(180 - v); sum.textContent = usd((180 - v) * 68);
        foot.textContent = v < 1 ? "Drag to free them." : v > 179 ? "All 180 coats can go to Seattle." : num(v) + " coats can go to Seattle.";
      }
      ["pointerdown", "keydown"].forEach(function (n) { r.addEventListener(n, function () { touched = true; }); });
      r.addEventListener("input", function () { at(+r.value); });
      return { go: function () { later(900, function () { run(2200, function (p) { if (!touched && !calm) at(Math.sin(Math.PI * smooth(p)) * 118); }); }); } };
    },
    // press a line and it opens
    week: function (el) {
      var all = $$("button", el), touched = false;
      kids($$("ul > li", el).filter(function (li) { return li.parentElement.parentElement === el; }));
      function open(b, on) { all.forEach(function (o) { o.setAttribute("aria-expanded", String(o === b && on)); }); }
      all.forEach(function (b) { b.addEventListener("click", function () { touched = true; open(b, b.getAttribute("aria-expanded") !== "true"); }); });
      return { go: function () { later(1100, function () { if (!touched) open(all[1], true); }); } };
    },
    // a question typed, thought about, answered
    ask: function (el) {
      var chat = $(".chat", el), field = $(".type span", el), text = $(".q", el).textContent;
      function phase(k) { chat.classList.toggle("ph-0", k === 0); chat.classList.toggle("ph-1", k === 1); }
      return { begin: function () { phase(0); }, go: function () {
        later(500, function () {
          run(text.length * 46, function (p) { field.textContent = p < 1 ? text.slice(0, Math.ceil(p * text.length)) : text; }, function () {
            later(350, function () { field.textContent = ""; phase(1); later(1200, function () { phase(2); }); });
          });
        });
      } };
    },
    // every dollar, from where it came in to where it went
    money: function (el) {
      var IN = [["Online sales", 50042], ["Shop sales", 31170], ["Wholesale", 19669], ["Interest", 56]];
      var OUT = [["Toys", 38366, 0], ["Packing and shipping", 8242, 0], ["Payroll", 12242, 1], ["Advertising", 13854, 1], ["Rent", 4968, 1], ["2 more", 1428, 1], ["Kept", 21838, 2]], FEW = OUT.slice(0, 4).concat([["Rent and 2 more", 6396, 1], OUT[6]]);
      var ALL = 100937, read = $(".read", el.parentElement), rest = read.textContent, size = "";
      function draw() {
        var W = el.clientWidth, H = el.clientHeight, wide = W > 760, OUTS = wide ? OUT : FEW; if (size === W + "x" + H || !W || !H) return; size = W + "x" + H;
        el.textContent = "";
        var s = svg("svg", { viewBox: "0 0 " + W + " " + H, "aria-hidden": "true" }, el), id = "wipe";
        var c = svg("clipPath", { id: id }, svg("defs", {}, s)); svg("rect", { "class": "wipe", x: 0, y: -20, width: W, height: H + 40 }, c);
        var g = svg("g", { "clip-path": "url(#" + id + ")" }, s);
        var gap = wide ? H * 0.026 : H * 0.022, gaps = gap * (OUTS.length - 1 + 2), k = (H - gaps - 8) / ALL, NW = wide ? 7 : 6;
        var xs = wide ? [Math.max(196, W * 0.17), Math.max(196, W * 0.17) + (W - Math.max(196, W * 0.17) - Math.max(262, W * 0.21)) * 0.36, 0, W - Math.max(262, W * 0.21)] : [0, 0, 0, W * 0.44];
        var y0 = (H - ALL * k) / 2;
        function rib(into, x1, a1, x2, a2, h, kept) {
          var m = (x1 + x2) / 2, d = "M" + x1 + " " + a1 + "C" + m + " " + a1 + " " + m + " " + a2 + " " + x2 + " " + a2 + "V" + (a2 + h) + "C" + m + " " + (a2 + h) + " " + m + " " + (a1 + h) + " " + x1 + " " + (a1 + h) + "Z";
          svg("path", { "class": "rib" + (kept ? " kept" : ""), d: d }, into);
          if (h > 3) { var t = svg("path", { "class": "go-by" + (kept ? " kept" : ""), pathLength: 100, d: "M" + x1 + " " + (a1 + h / 2) + "C" + m + " " + (a1 + h / 2) + " " + m + " " + (a2 + h / 2) + " " + x2 + " " + (a2 + h / 2) }, into); t.style.animationDuration = 2.6 + (h % 1.7) + "s"; t.style.animationDelay = -(a1 % 3) + "s"; }
        }
        function label(into, x, y, name, value, end) { var t = svg("text", { x: x, y: y, "text-anchor": end ? "end" : "start", "dominant-baseline": "middle" }, into); t.append(name + "  "); var v = svg("tspan", { "class": "v" }, t); v.textContent = usd(value); if (!wide && !end) { v.setAttribute("x", x); v.setAttribute("dy", "1.15em"); t.setAttribute("y", y - 8); } }
        // coming in
        var y = y0;
        if (wide) {
          var inGap = gap * 1.5, yi = y0 - inGap * 1.5;
          IN.forEach(function (r) { var h = Math.max(1.5, r[1] * k); rib(g, xs[0] + NW, yi, xs[1], y, h); svg("rect", { "class": "node", x: xs[0], y: yi, width: NW, height: h, rx: 2 }, g); label(g, xs[0] - 14, yi + h / 2, r[0], r[1], true); y += r[1] * k; yi += h + inGap; });
          svg("rect", { "class": "node", x: xs[1], y: y0, width: NW, height: ALL * k, rx: 2 }, g);
        } else svg("rect", { "class": "node", x: 0, y: y0, width: NW, height: ALL * k, rx: 2 }, g);
        // and going out
        var from = y0, out = 4, last = 0;
        OUTS.forEach(function (r) {
          if (r[2] !== last) { out += gap; last = r[2]; }
          var h = Math.max(2, r[1] * k), kept = r[0] === "Kept", o = svg("g", { "data-k": r[0], tabindex: 0, role: "button", "aria-label": r[0] + ", " + usd(r[1]) }, g);
          rib(o, xs[1] + NW, from, xs[3], out, h, kept); svg("rect", { "class": "node" + (kept ? " kept" : ""), x: xs[3], y: out, width: NW, height: h, rx: 2 }, o); label(o, xs[3] + NW + 13, out + h / 2, r[0], r[1]);
          svg("rect", { "class": "hit", x: xs[1] + NW, y: Math.min(out + h / 2 - 14, out), width: W - xs[1], height: Math.max(28, h) }, o);
          function on() { el.classList.add("pick"); $$("g[data-k]", el).forEach(function (x) { x.classList.toggle("hot", x === o); }); read.innerHTML = ""; var b = document.createElement("b"); b.textContent = r[0] + ": " + Math.round(r[1] / ALL * 100) + "¢"; read.append(b, " of every dollar. " + usd(r[1]) + " in November."); }
          function off() { el.classList.remove("pick"); read.textContent = rest; }
          o.addEventListener("pointerenter", on); o.addEventListener("pointerleave", off); o.addEventListener("focus", on); o.addEventListener("blur", off); o.addEventListener("click", on);
          from += r[1] * k; out += h + gap;
        });
      }
      draw(); addEventListener("resize", function () { size = ""; draw(); });
      return { go: draw };
    },
    // thirteen months side by side; pick one
    sales: function (el) {
      var NAMES = [["Online", "#34c08b"], ["Shop", "#6b83ff"], ["Wholesale", "#f5b13d"]], M = ["November", "December", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November"];
      var V = [[40769, 43612, 43856, 39961, 33576, 27910, 24628, 23899, 25597, 29597, 35944, 43798, 50042], [27377, 28992, 27682, 24755, 21705, 18802, 16248, 14975, 15913, 19314, 24243, 28651, 31170], [17262, 17570, 17152, 16161, 14236, 11748, 9837, 9361, 10447, 12595, 15017, 17363, 19669]];
      var cols = $(".cols", el), sum = $(".sum", el), when = $(".when", el), key = $(".key", el), top = 100882, now = 12, all;
      NAMES.forEach(function (n) { var li = document.createElement("li"), i = document.createElement("i"), b = document.createElement("b"); i.style.background = n[1]; li.append(i, n[0], b); key.append(li); });
      var vals = $$("b", key);
      function whole(m) { return m === 12 ? top : V[0][m] + V[1][m] + V[2][m]; }
      function pick(m) { now = m; all.forEach(function (b, k) { b.classList.toggle("on", k === m); b.setAttribute("aria-pressed", String(k === m)); }); sum.textContent = usd(whole(m)); when.textContent = M[m] + " " + (m < 2 ? 2025 : 2026); vals.forEach(function (b, s) { b.textContent = usd(V[s][m]); }); }
      all = M.map(function (name, m) {
        var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", name + " " + (m < 2 ? 2025 : 2026) + ": " + usd(whole(m)));
        [2, 1, 0].forEach(function (s) { var i = document.createElement("i"); i.style.setProperty("--h", V[s][m] / top * 98); i.style.setProperty("--k", m); i.style.background = NAMES[s][1]; b.append(i); });
        b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pick(m); }); b.addEventListener("focus", function () { pick(m); }); b.addEventListener("click", function () { pick(m); }); cols.append(b); return b;
      });
      cols.addEventListener("pointerleave", function () { pick(12); }); pick(12);
      return { go: function () { later(700, function () { run(1500, function (p) { if (!cols.matches(":hover,:focus-within")) pick(Math.round(p * 12)); }); }); } };
    },
    // the three first questions, one after the other, until somebody picks
    first: function (el) {
      var tabs = $$(".pick [role=tab]"), all = $$(":scope > div", el), touched = false;
      $$(".cents, .ups, .left", el).forEach(function (b) { kids($$(":scope > i, :scope > li", b)); });
      function show(k, focus) { tabs.forEach(function (t, i) { t.setAttribute("aria-selected", String(i === k)); t.tabIndex = i === k ? 0 : -1; }); all.forEach(function (d, i) { d.classList.toggle("on", i === k); d.setAttribute("aria-hidden", String(i !== k)); }); el.setAttribute("aria-labelledby", tabs[k].id); if (focus) tabs[k].focus(); }
      tabs.forEach(function (t, k) {
        t.addEventListener("click", function () { touched = true; show(k); });
        t.addEventListener("keydown", function (e) { var step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; touched = true; if (step) { e.preventDefault(); show((k + step + 3) % 3, true); } });
      });
      show(0);
      return { go: function () { if (calm) return; [1, 2, 0].forEach(function (k, i) { later(3400 * (i + 1), function () { if (!touched && !root.classList.contains("still")) show(k); }); }); } };
    },
    // the lines between what it reads and what you see
    net: function (el) {
      var s = $(".lines", el), core = $(".core", el), from = $$(".from li", el);
      function mid(e, x, y) { var a = el.getBoundingClientRect(), r = e.getBoundingClientRect(); return [r.left - a.left + r.width * x, r.top - a.top + r.height * y]; }
      function draw() {
        s.textContent = ""; var up = innerWidth <= 900, c = mid(core, 0.5, 0.5), R = core.offsetWidth / 2, k = 0;
        function curve(a, b, who) {
          var d = up ? "M" + a + "C" + a[0] + " " + (a[1] + b[1]) / 2 + " " + b[0] + " " + (a[1] + b[1]) / 2 + " " + b : "M" + a + "C" + (a[0] + b[0]) / 2 + " " + a[1] + " " + (a[0] + b[0]) / 2 + " " + b[1] + " " + b;
          svg("path", { d: d, "data-who": who }, s); var t = svg("path", { "class": "lit", pathLength: 100, d: d, "data-who": who }, s); t.style.animationDelay = -(k++ * 0.53) + "s";
        }
        from.forEach(function (li, i) { curve(mid(li, up ? (i % 2 ? 0.25 : 0.75) : 1, up ? 1 : 0.5), up ? [c[0], c[1] - R] : [c[0] - R * 0.96, c[1] + (i - 2.5) * R * 0.2], "f" + i); });
        $$(".to li", el).forEach(function (li, i) { curve(up ? [c[0], c[1] + R] : [c[0] + R * 0.96, c[1] + (i - 2) * R * 0.22], mid(li, up ? 0.5 : 0, up ? 0 : 0.5), li.id.slice(3)); });
      }
      function hot(i) {
        var to = i < 0 ? [] : from[i].dataset.to.split(" "); el.classList.toggle("pick", i >= 0);
        from.forEach(function (li, k) { li.classList.toggle("hot", k === i); }); $$(".to li", el).forEach(function (li) { li.classList.toggle("hot", to.indexOf(li.id.slice(3)) >= 0); });
        $$("path", s).forEach(function (p) { var w = p.dataset.who; p.classList.toggle("hot", w === "f" + i || to.indexOf(w) >= 0); });
      }
      from.forEach(function (li, i) { li.addEventListener("pointerenter", function () { hot(i); }); li.addEventListener("pointerleave", function () { hot(-1); }); li.addEventListener("focus", function () { hot(i); }); li.addEventListener("blur", function () { hot(-1); }); });
      addEventListener("resize", draw); later(0, draw);
      return { go: function () { later(950, draw); } };
    },
    vows: function (el) { $$("li", el).forEach(function (li, k) { $$("svg *", li).forEach(function (p) { p.style.setProperty("--k", k); }); }); return {}; }
  };
  var cards = $$("[data-live]").map(function (el) { var c = {}; try { c = live[el.dataset.live](el) || {}; } catch (e) { console.error(e); } c.el = el; return c; });

  /* ---- the money that slips out: dots run from shop to warehouse to books, and some fall in the gaps */
  (function () {
    var box = $(".leak"), cv = $("canvas", box), x = cv.getContext("2d"), dots = [], W = 0, H = 0, on = false, edge = [], made = 0;
    function fit() { var r = box.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = box.offsetWidth; H = box.offsetHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); edge = $$("span", box).map(function (s) { return [s.offsetLeft, s.offsetLeft + s.offsetWidth]; }); }
    function one(px) { return { x: px, y: 32 + (Math.random() - 0.5) * 30, v: 90 + Math.random() * 70, r: 2.2 + Math.random() * 2.2, fall: Math.random() < 0.42 ? (Math.random() < 0.5 ? 0 : 1) : -1, at: 0.25 + Math.random() * 0.5, vy: 0 }; }
    var t0 = 0;
    function step(n) {
      if (!on) { t0 = 0; return; }
      var dt = Math.min(0.05, (n - (t0 || n)) / 1000); t0 = n; made += dt * (W / 26); x.clearRect(0, 0, W, H);
      while (made > 1 && edge[0]) { made--; dots.push(one(edge[0][1] - 8)); }
      dots = dots.filter(function (d) { return d.y < H + 6 && d.x < edge[2][0] + 14; });
      dots.forEach(function (d) {
        var g = edge[d.fall]; if (g && d.x > mix(g[1], edge[d.fall + 1][0], d.at)) { d.vy += 520 * dt; d.v *= 1 - 1.6 * dt; }
        d.x += d.v * dt; d.y += d.vy * dt; x.globalAlpha = d.vy ? cl(1 - (d.y - 40) / (H - 40)) : 1; x.fillStyle = d.vy ? "#f5b13d" : "#34c08b"; x.beginPath(); x.arc(d.x, d.y, d.r, 0, 7); x.fill();
      });
      requestAnimationFrame(step);
    }
    fit(); addEventListener("resize", fit);
    for (var i = 0; i < 40; i++) if (edge[0]) dots.push(one(mix(edge[0][1], edge[2][0], Math.random())));
    if (calm) { dots.forEach(function (d) { x.fillStyle = d.fall < 0 ? "#34c08b" : "#f5b13d"; x.beginPath(); x.arc(d.x, d.fall < 0 ? d.y : 60 + Math.random() * (H - 70), d.r, 0, 7); x.fill(); }); return; }
    live.leak = function (yes) { yes = yes && !root.classList.contains("still"); if (yes === on) return; on = yes; if (on) requestAnimationFrame(step); };
  })();

  /* ---- the app's own page, in two layers: its picture without the marks, and each mark cut from the whole picture */
  var sheet = null;
  (function () {
    var fig = $(".window"), img = $("img", fig), box = document.createElement("div"); box.className = "sheet"; fig.append(box); box.append($("picture", fig)); sheet = box;
    if (calm) return;
    fetch("/media/app/overview.json").then(function (r) { return r.json(); }).then(function (all) {
      var small = matchMedia("(max-width: 700px)"), name = small.matches ? "overview-phone" : "overview", bare = new Image();
      bare.onload = function () {
        if (box.classList.contains("draw")) return;
        all[name].forEach(function (p, k) {
          var i = document.createElement("i"); i.className = p[0]; i.style.cssText = "left:" + p[1] * 100 + "%;top:" + p[2] * 100 + "%;width:" + p[3] * 100 + "%;height:" + p[4] * 100 + "%;--late:" + (k * 110) + "ms;background-image:url(/media/app/" + name + ".webp);background-size:" + 100 / p[3] + "% " + 100 / p[4] + "%;background-position:" + (p[3] < 1 ? p[1] / (1 - p[3]) * 100 : 0) + "% " + (p[4] < 1 ? p[2] / (1 - p[4]) * 100 : 0) + "%"; box.append(i);
        });
        $$("source", fig).forEach(function (s) { s.remove(); }); img.src = bare.src;
      };
      bare.src = "/media/app/" + name + "-bare.webp";
    }).catch(function () {});
  })();

  /* ---- the scroll */
  var scenes = $$(".scene, .long, .last-one"), track = $(".track"), rail = $(".rail"), panels = $$(".panel"), dots = $$(".dots i"), grow = $(".grow"), win = $(".window"), over = $(".title"), pins = false, queued = false;
  scenes.forEach(function (s) {
    var g = s.parentElement.classList.contains("group") ? s.nextElementSibling : null; while (g && !g.classList.contains("scene")) g = g.nextElementSibling;
    s._next = g; if (g) { s._dim = document.createElement("div"); s._dim.className = "dim"; s.append(s._dim); }
    if (s.id !== "door" && !s.classList.contains("reel")) s.classList.add("wait-go");
  });
  panels.forEach(function (p) { p.classList.add("wait-go"); }); track.classList.remove("wait-go");
  if (!calm) cards.forEach(function (c) { if (c.begin) c.begin(); });
  function reach(e) { if (!e.classList.contains("wait-go")) return; e.classList.remove("wait-go"); cards.forEach(function (c) { if (!c.gone && c.go && c.el.closest(".wait-go") === null && e.contains(c.el)) { c.gone = true; c.go(); } }); }
  function look() {
    queued = false; var vh = innerHeight;
    var want = !calm && vh >= 560; if (want !== pins) { pins = want; root.classList.toggle("pins", pins); if (!pins) { rail.style.transform = ""; win.style.cssText = ""; sheet.style.transform = ""; over.style.cssText = ""; } }
    var cinema = false;
    scenes.forEach(function (s) {
      var r = s.getBoundingClientRect(), hid = 0;
      if (pins && s._next) hid = cl((vh - s._next.getBoundingClientRect().top) / vh);
      var part = cl((Math.min(r.bottom, vh) - Math.max(r.top, 0)) / vh - hid);
      if (s._dim) s._dim.style.opacity = hid * 0.6;
      s._part = part; s.classList.toggle("away", part <= 0.01);
      if (part > 0.42 && s !== track) reach(s);
      if (s.classList.contains("reel") && window.film) { window.film.see(part); if (part > 0.9 && window.film.state === "film" && !window.film.A.paused) cinema = true; }
    });
    // the three owners go past sideways, and each holds a moment
    var t = track.getBoundingClientRect(), n = panels.length;
    if (pins) {
      var x = cl(-t.top / (t.height - vh)) * (n - 1), k = Math.min(n - 2, Math.floor(x)), f = smooth(cl((x - k - 0.2) / 0.6)), pos = k + f;
      rail.style.transform = "translate3d(" + -pos * 100 + "%,0,0)";
      panels.forEach(function (p, i) { var near = Math.abs(pos - i) < 0.5; p.classList.toggle("away", Math.abs(pos - i) >= 1 || track._part <= 0); if (near && track._part > 0.42) reach(p); if (dots[i]) dots[i].classList.toggle("on", near); });
      if (live.leak) live.leak(track._part > 0 && pos < 1);
    } else {
      panels.forEach(function (p) { var r = p.getBoundingClientRect(), v = cl((Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.min(vh, r.height)); p.classList.toggle("away", v <= 0); if (v > 0.3) reach(p); });
      if (live.leak) live.leak(panels[0].getBoundingClientRect().bottom > 0 && panels[0].getBoundingClientRect().top < vh);
    }
    // the app grows until it is the screen, draws itself, then scrolls
    var g = grow.getBoundingClientRect();
    if (pins) {
      var p = cl(-g.top / (g.height - vh)), a = smooth(cl(p / 0.42)), scale = mix(innerWidth < 700 ? 0.74 : 0.62, 1, a), head = over.offsetHeight;
      win.style.transform = "translate3d(0," + mix(Math.min(head - 6, vh * 0.62), 0, a) + "px,0) scale(" + scale + ")"; win.style.borderRadius = mix(34, 0, a) / scale + "px";
      over.style.opacity = 1 - cl((p - 0.02) / 0.1); sheet.style.transform = "translate3d(0," + -Math.max(0, sheet.offsetHeight - vh) * smooth(cl((p - 0.62) / 0.3)) + "px,0)";
      if (p > 0.3) sheet.classList.add("draw"); if (a > 0.9 && g.bottom > vh * 0.9) cinema = true;
    } else if (g.top < vh * 0.4) sheet.classList.add("draw");
    root.classList.toggle("cinema", cinema);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(look); } }
  addEventListener("scroll", queue, { passive: true }); addEventListener("resize", queue); addEventListener("load", queue); document.addEventListener("visibilitychange", queue);
  ["play", "pause"].forEach(function (n) { var v = $("#film video"); if (v) v.addEventListener(n, queue); });
  new MutationObserver(queue).observe(root, { attributes: true, attributeFilter: ["class"] });
  look();
  // a link that came with a place in the page: the screens are only now as tall as they will be
  addEventListener("load", function () { var to = /^#[\w-]+$/.test(location.hash) && $(location.hash); if (to) to.scrollIntoView({ behavior: "instant" }); });

  // the keyboard: what it reaches comes into view, even from under another screen or from beside this one
  document.addEventListener("focusin", function (e) {
    if (!pins || !e.target.matches(":focus-visible")) return;
    var p = e.target.closest(".panel"), s = e.target.closest(".scene");
    if (p) { var r = track.getBoundingClientRect(), k = panels.indexOf(p); rail.parentElement.scrollLeft = 0; scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * k / (panels.length - 1), behavior: "instant" }); }
    else if (s && s._part < 0.6 && s.parentElement.classList.contains("group")) { var g = s.parentElement, k2 = $$(":scope > .scene", g).indexOf(s); scrollTo({ top: scrollY + g.getBoundingClientRect().top + k2 * s.offsetHeight, behavior: "instant" }); }
  });
})();
