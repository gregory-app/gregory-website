/* The drawn scenes: the floor of people, the weather, the shelves. Each is a canvas under the page's own words.
   window.scenes[name](element, calm) gives back see(on, p): is it on the screen, and how far its scroll has come. */
window.scenes = (function () {
  "use strict";
  var cl = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, v)); };
  var mix = function (a, b, p) { return a + (b - a) * p; };
  var smooth = function (p) { return p * p * (3 - 2 * p); };
  var io = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  // the same picture every time: a small seeded dice
  function dice(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // a canvas that fits its box, draws only while it is seen, and once for less motion
  function stage(el, calm, fit, draw) {
    var cv = document.createElement("canvas"), x = cv.getContext("2d"), s = { W: 0, H: 0, x: x, p: 0, px: -999, py: -999 }, on = false, t0 = 0, t = 0;
    cv.setAttribute("aria-hidden", "true"); el.prepend(cv);
    function size() { var d = Math.min(2, devicePixelRatio || 1); s.W = el.clientWidth; s.H = el.clientHeight; if (!s.W || !s.H) return; cv.width = s.W * d; cv.height = s.H * d; x.setTransform(d, 0, 0, d, 0, 0); fit(s); if (!on) paint(0); }
    function paint(dt) { t += dt; x.clearRect(0, 0, s.W, s.H); draw(s, t, dt); }
    function step(n) { if (!on) { t0 = 0; return; } var dt = Math.min(0.05, (n - (t0 || n)) / 1000); t0 = n; if (s.W) paint(document.documentElement.classList.contains("still") ? 0 : dt); requestAnimationFrame(step); }
    el.addEventListener("pointermove", function (e) { var r = cv.getBoundingClientRect(); if (e.pointerType === "mouse") { s.px = e.clientX - r.left; s.py = e.clientY - r.top; } });
    el.addEventListener("pointerleave", function () { s.px = s.py = -999; });
    addEventListener("resize", size); size();
    s.size = size; s.paint = function () { if (!on && s.W) paint(0); };
    s.see = function (yes, p) { if (p !== undefined && p !== s.p) { s.p = p; if (calm) s.paint(); } if (calm || yes === on) return; on = yes; if (on) requestAnimationFrame(step); };
    return s;
  }

  /* ---- a floor of people, one crowd to a job. The scroll folds them into Gregory's mark */
  function team(el, calm) {
    var people = [], jobs = Array.prototype.slice.call(el.querySelectorAll(".jobs li"));
    // where a person stands in the mark: two bars and a dot, the logo's own path on a 100 by 100 square
    function mark(n) {
      var out = [], all = 90 * 23 + 58 * 23 + Math.PI * 11.5 * 11.5, gap = Math.sqrt(all / n), a, b;
      for (b = 20 + gap / 2; b < 43; b += gap) for (a = 5 + gap / 2; a < 95; a += gap) out.push([a, b, 0]);
      for (b = 57 + gap / 2; b < 80; b += gap) for (a = 5 + gap / 2; a < 63; a += gap) out.push([a, b, 0]);
      for (b = 57; b < 80; b += gap) for (a = 72; a < 95; a += gap) if (Math.hypot(a - 83.5, b - 68.5) < 11.2) out.push([a, b, 1]);
      return out;
    }
    var s = stage(el, calm, function (s) {
      var r = dice(7), box = el.getBoundingClientRect(), small = s.W < 700, spots = mark(small ? 520 : 1100), side = Math.min(s.W * (small ? 0.7 : 0.34), s.H * 0.5);
      var each = Math.ceil(spots.length / jobs.length); s.side = side; s.dot = Math.max(1.5, side / 100 * Math.sqrt((90 * 23 + 58 * 23 + 415) / spots.length) * 0.4);
      s.cx = s.W / 2; s.cy = s.H * (small ? 0.56 : 0.6); people = [];
      // shuffle who goes where, so the crowds cross on their way in
      spots.map(function (q) { return [r(), q]; }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (o, i) {
        var q = o[1], j = jobs[Math.floor(i / each)], b = j.getBoundingClientRect(), k = i % each;
        // desks in rows, under the name of the job
        var w = b.width, h = b.height - 30, cols = Math.max(4, Math.round(Math.sqrt(each * w / h * 0.8))), rows = Math.ceil(each / cols), col = k % cols, row = Math.floor(k / cols);
        var hx = b.left - box.left + (col + 0.5 + (r() - 0.5) * 0.36) * w / cols, hy = b.top - box.top + 34 + (row + 0.5 + (r() - 0.5) * 0.3) * (h - 6) / rows;
        people.push({ hx: hx, hy: hy, mx: s.cx + (q[0] - 50) / 100 * side, my: s.cy + (q[1] - 50) / 100 * side, green: q[2], late: r(), spin: (r() - 0.5) * 2, beat: 2 + r() * 5, ph: r() * 6.28, walk: r() < 0.09, to: Math.floor(r() * each), lit: r() < 0.16, ox: 0, oy: 0 });
      });
    }, function (s, t) {
      var x = s.x, p = s.p, size = s.W < 700 ? 2.3 : 3.5;
      people.forEach(function (o) {
        var f = io(cl((p - 0.3 - o.late * 0.2) / 0.3)), hx = o.hx, hy = o.hy + Math.sin(t * o.beat + o.ph) * 0.7;
        if (o.walk) { hx += Math.sin(t * 0.35 + o.ph) * 38; hy += Math.sin(t * 0.7 + o.ph) * 5; }
        var X = mix(hx, o.mx, f), Y = mix(hy, o.my, f), a = Math.sin(Math.PI * f) * s.side * 0.35 * o.spin; X += a * 0.5; Y -= Math.abs(a) * 0.6;
        // they step out of the pointer's way
        var dx = X - s.px, dy = Y - s.py, d = Math.hypot(dx, dy), push = d < 90 ? (1 - d / 90) * 30 : 0; o.ox += ((d ? dx / d * push : 0) - o.ox) * 0.14; o.oy += ((d ? dy / d * push : 0) - o.oy) * 0.14; X += o.ox; Y += o.oy;
        x.globalAlpha = mix(o.lit ? 1 : 0.78, 1, f); x.fillStyle = o.green && f > 0.5 ? "#34c08b" : o.lit && f < 0.5 ? "#f3c877" : "#dfe5ee";
        // a head and shoulders at the desk, a dot in the mark
        var R = mix(size * 0.72, s.dot, f); x.beginPath(); x.arc(X, Y, R, 0, 6.29); x.fill();
        if (f < 0.9) { x.globalAlpha *= 1 - f / 0.9; x.beginPath(); x.arc(X, Y + size * 2.5, size * 1.25, Math.PI, 0); x.fill(); }
      });
      x.globalAlpha = 1;
    });
    return s;
  }

  /* ---- the weather over a city. wet and cold run from 0 to 1, and move to where they are sent */
  function sky(el, calm) {
    var drops = [], s = stage(el, calm, function (s) {
      var r = dice(11), n = Math.round(cl(s.W * s.H / 1500, 220, 900)); drops = [];
      for (var i = 0; i < n; i++) { var z = r(); drops.push({ x: r() * 1.3 - 0.15, y: r(), z: z, v: mix(0.75, 1.7, z), at: i / n, ph: r() * 6.28 }); }
    }, function (s, t, dt) {
      if (s.wet === undefined) return;
      var x = s.x, k = calm ? 1 : Math.min(1, dt * 2.6); s.wet += (s.toWet - s.wet) * k; s.cold += (s.toCold - s.cold) * k;
      var slant = 0.13, len = mix(26, 5, s.cold);
      x.lineCap = "round";
      drops.forEach(function (d) {
        if (d.at > s.wet) return;
        d.y += dt * d.v * mix(1.15, 0.16, s.cold); if (d.y > 1.05) { d.y -= 1.12; }
        var X = d.x * s.W - d.y * s.H * slant * (1 - s.cold) + Math.sin(t * 0.9 + d.ph) * 18 * s.cold, Y = d.y * s.H, l = len * mix(0.6, 1.5, d.z), edge = cl((s.wet - d.at) * 12);
        if (s.cold > 0.5) { x.globalAlpha = mix(0.3, 0.9, d.z) * edge; x.fillStyle = "#fff"; x.beginPath(); x.arc(X, Y, mix(1, 3, d.z), 0, 6.29); x.fill(); return; }
        x.globalAlpha = mix(0.12, 0.5, d.z) * edge; x.strokeStyle = "#cfe0f5"; x.lineWidth = mix(0.8, 1.9, d.z); x.beginPath(); x.moveTo(X, Y); x.lineTo(X - l * slant, Y + l); x.stroke();
        // where the near ones land
        if (d.z > 0.55 && d.y > 0.94) { x.globalAlpha *= 0.8; x.lineWidth = 1; x.beginPath(); x.ellipse(X, s.H * mix(0.965, 0.995, d.ph / 6.28), (d.y - 0.94) * 90, (d.y - 0.94) * 22, 0, 0, 6.29); x.stroke(); }
      });
      x.globalAlpha = 1;
    });
    s.wet = s.toWet = 0; s.cold = s.toCold = 0;
    s.to = function (wet, cold) { s.toWet = wet; s.toCold = cold; s.paint(); };
    return s;
  }

  /* ---- the shelves: one bay to a product, one box to so many units, and the boxes that leave go out along the floor.
     bays: [{full, now, color, line}] in boxes */
  function shelves(el, calm, bays) {
    var list = [], COLS = 6, DEEP = 2, s = stage(el, calm, function (s) {
      // side by side, or two by two where it is narrow
      var n = s.W < 700 ? 2 : bays.length, down = Math.ceil(bays.length / n), u = Math.min(s.W / (n * (COLS * 0.87 + 2.2)), (s.H - down * 40) / (down * 8)); s.u = u;
      list = bays.map(function (b, k) { return { b: b, x: s.W / 2 + (k % n - (n - 1) / 2) * (s.W / n) - COLS * 0.87 * u / 2 - u * 0.2, floor: s.H * (Math.floor(k / n) + 1) / down - u * 2.1 - Math.max(0, s.H / down - u * 8 - 40) * 0.3, k: k }; });
      // the names stand just over the shelves
      el.style.setProperty("--over", Math.max(4, list[0].floor - u * 6.5 - 38) + "px");
    }, function (s, t, dt) {
      s.grown = (s.grown || 0) + ((s.p ? 1 : 0) - (s.grown || 0)) * (calm ? 1 : Math.min(1, dt * 1.1));
      list.forEach(function (l) { bay(s, l, t); });
    });
    s.grown = calm ? 1 : 0; s.hot = -1;
    function cube(x, X, Y, u, a, b, c) {
      var w = u * 0.8, h = u * 0.74, d = u * 0.36;
      x.fillStyle = a; x.fillRect(X, Y - h, w, h);
      x.fillStyle = b; x.beginPath(); x.moveTo(X, Y - h); x.lineTo(X + d, Y - h - d * 0.62); x.lineTo(X + w + d, Y - h - d * 0.62); x.lineTo(X + w, Y - h); x.fill();
      x.fillStyle = c; x.beginPath(); x.moveTo(X + w, Y); x.lineTo(X + w + d, Y - d * 0.62); x.lineTo(X + w + d, Y - h - d * 0.62); x.lineTo(X + w, Y - h); x.fill();
      x.fillStyle = "rgba(255,255,255,.2)"; x.fillRect(X + w * 0.4, Y - h, w * 0.18, h * 0.34);
    }
    function bay(s, l, t) {
      var x = s.x, u = s.u, b = l.b, rows = Math.ceil(b.full / (COLS * DEEP)), have = mix(b.full, b.now, smooth(cl(s.grown * 1.25 - 0.2))), step = u * 1.12, dim = s.hot >= 0 && s.hot !== l.k ? 0.28 : 1;
      x.globalAlpha = dim;
      var L = l.x - u * 0.12, R = l.x + COLS * u * 0.87 + u * 0.16, d = u * 0.72;
      // the frame at the back
      x.strokeStyle = "rgba(160,176,200,.34)"; x.lineWidth = Math.max(1, u * 0.06);
      [L + d, R + d].forEach(function (X) { x.beginPath(); x.moveTo(X, l.floor - d * 0.62); x.lineTo(X, l.floor - rows * step - d * 0.62 - u * 0.1); x.stroke(); });
      for (var r = 0; r < rows; r++) {
        var Y = l.floor - r * step;
        x.fillStyle = "rgba(120,136,164,.30)"; x.beginPath(); x.moveTo(L, Y); x.lineTo(L + d, Y - d * 0.62); x.lineTo(R + d, Y - d * 0.62); x.lineTo(R, Y); x.fill();
        x.fillStyle = "rgba(170,186,212,.55)"; x.fillRect(L, Y, R - L, Math.max(1.5, u * 0.08));
        for (var z = DEEP - 1; z >= 0; z--) for (var c = 0; c < COLS; c++) {
          var i = r * COLS * DEEP + (DEEP - 1 - z) * COLS + c, f = cl(have - i); if (f <= 0) continue;
          x.globalAlpha = dim * f; cube(x, l.x + c * u * 0.87 + z * u * 0.36, Y - z * u * 0.36 * 0.62 - (1 - f) * u * 0.5, u, b.color[0], b.color[1], b.color[2]);
        }
        x.globalAlpha = dim;
      }
      x.strokeStyle = "rgba(190,204,226,.5)";
      [L, R].forEach(function (X) { x.beginPath(); x.moveTo(X, l.floor + u * 0.1); x.lineTo(X, l.floor - rows * step - u * 0.1); x.stroke(); });
      // what sells goes out along the floor, faster where it sells faster
      if (!calm) for (var q = 0; q < 3; q++) { var w = ((t * b.rate + q / 3) % 1), X2 = mix(L, R + u * 0.4, w); x.globalAlpha = dim * Math.sin(Math.PI * w) * 0.95; cube(x, X2, l.floor + u * 1.5, u, b.color[0], b.color[1], b.color[2]); }
      x.globalAlpha = 1;
    }
    return s;
  }

  /* ---- the cards on those screens, made with live.js's own tools (h). begin, go and see as there */
  function cards(h) {
    var $ = h.$, $$ = h.$$, calm = h.calm, usd = h.usd, num = h.num, still = function () { return h.root.classList.contains("still"); };
    // one of a row of buttons is on
    function choose(all, k) { all.forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === k)); }); }
    function bold(el, strong, rest) { el.textContent = ""; var b = document.createElement("b"); b.textContent = strong; el.append(b, " " + rest); }
    return {
      // four products on the shelves; press one and the others step back
      racks: function (el) {
        var all = $$("button", el), read = $(".read", el.parentElement), rest = read.textContent, on = false, up = false;
        var PAINT = [["#f0a24a", "#ffc47c", "#b8722a"], ["#e2bd8b", "#f3d9b3", "#ab8757"], ["#7d92ff", "#a9b7ff", "#5063c4"], ["#3fbf90", "#77dcb8", "#268463"]];
        var s = shelves(el, calm, all.map(function (b, k) { var left = +b.dataset.left, week = +b.dataset.week; return { full: 60, now: Math.min(60, Math.round(left / week / 3 * 60)), rate: 0.07 + week / 900, color: PAINT[k] }; }));
        function pick(k) { s.hot = k; all.forEach(function (b, i) { b.classList.toggle("dimmed", k >= 0 && i !== k); }); if (k < 0) read.textContent = rest; else { var d = all[k].dataset; bold(read, num(+d.left) + " " + all[k].firstChild.textContent.trim().toLowerCase() + " left.", d.week + " sell in a week, so they run out on " + d.out + "."); } s.paint(); }
        all.forEach(function (b, k) { b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pick(k); }); b.addEventListener("focus", function () { pick(k); }); b.addEventListener("click", function () { pick(k); }); b.addEventListener("blur", function () { pick(-1); }); });
        el.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && !el.contains(document.activeElement)) pick(-1); });
        return { go: function () { up = true; s.see(on, 1); }, see: function (yes) { on = yes; s.see(yes, up ? 1 : 0); } };
      },
      // eight payouts on their way to the bank, and the one that stops
      paid: function (el) { var ul = $("ul", el); for (var k = 0; k < 8; k++) { var li = document.createElement("li"); li.style.setProperty("--k", k); if (k === 5) li.className = "lost"; else li.style.setProperty("--n", k > 5 ? k - 1 : k); ul.append(li); } return {}; },
      // three questions about the ads, thirteen months each
      cost: function (el) {
        var M = ["November 2025", "December 2025", "January 2026", "February 2026", "March 2026", "April 2026", "May 2026", "June 2026", "July 2026", "August 2026", "September 2026", "October 2026", "November 2026"];
        var Q = [
          { v: [30, 31, 29, 30, 31, 33, 32, 31, 30, 31, 30, 32, 42], say: function (n) { return "$" + n; }, big: "$42 for each new customer.", rest: "Up 31% in a month.", of: "for each new customer in", low: 20, bad: true },
          { v: [2.6, 2.9, 2.5, 2.4, 2.4, 2.3, 2.3, 2.2, 2.3, 2.4, 2.6, 2.7, 2.2], say: function (n) { return n.toFixed(1) + "%"; }, big: "2.2% of visitors buy.", rest: "It was 2.7% in October.", of: "of visitors bought in", low: 1.6, bad: true },
          { v: [58, 61, 56, 55, 57, 56, 55, 54, 56, 57, 58, 58, 59], say: function (n) { return "$" + n; }, big: "$59 for each order.", rest: "Steady. The ads are the place to look.", of: "for each order in", low: 44 }
        ];
        var box = $(".line", el), read = $(".read", el.parentElement), tabs = $$(".pick button", el), now = 0, touched = false, W = 0, H = 0, pts = [], dot, rule;
        function draw(k) {
          now = k; choose(tabs, k); var q = Q[k]; bold(read, q.big, q.rest); W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; box.textContent = "";
          var s = h.svg("svg", { viewBox: "0 0 " + W + " " + H, "aria-hidden": "true" }, box), top = Math.max.apply(0, q.v), pad = W < 700 ? 8 : 24, foot = 30, head = 40;
          pts = q.v.map(function (v, i) { return [pad + i * (W - 2 * pad) / 12, head + (1 - (v - q.low) / (top - q.low)) * (H - foot - head)]; });
          var d = "M" + pts.map(function (a) { return a[0].toFixed(1) + " " + a[1].toFixed(1); }).join("L");
          h.svg("path", { "class": "under", d: d + "V" + (H - foot) + "H" + pts[0][0] + "Z" }, s);
          h.svg("path", { "class": "base", d: "M" + pad + " " + (H - foot) + "H" + (W - pad) }, s);
          h.svg("path", { "class": "way", pathLength: 1, d: d }, s);
          // the last step, where something changed
          if (q.bad) h.svg("path", { "class": "way last", pathLength: 1, d: "M" + pts[11].join(" ") + "L" + pts[12].join(" ") }, s);
          rule = h.svg("path", { "class": "rule" }, s); dot = h.svg("circle", { "class": q.bad ? "dot bad" : "dot", r: 7 }, s);
          (W < 700 ? [0, 6, 12] : [0, 2, 4, 6, 8, 10, 12]).forEach(function (i) { var t = h.svg("text", { x: pts[i][0], y: H - 6, "text-anchor": i === 0 ? "start" : i === 12 ? "end" : "middle" }, s); t.textContent = M[i].slice(0, 3) + (i === 0 || i === 12 ? " " + M[i].slice(-4) : ""); });
          var tip = h.svg("text", { "class": "tip" }, s); box.tip = tip; at(12);
        }
        function at(i, say) { var a = pts[i], q = Q[now]; dot.setAttribute("cx", a[0]); dot.setAttribute("cy", a[1]); rule.setAttribute("d", "M" + a[0] + " " + (a[1] + 12) + "V" + (H - 30)); box.tip.textContent = q.say(q.v[i]); box.tip.setAttribute("x", a[0]); box.tip.setAttribute("y", a[1] - 18); box.tip.setAttribute("text-anchor", i === 0 ? "start" : i === 12 ? "end" : "middle"); if (say) bold(read, q.say(q.v[i]), q.of + " " + M[i] + "."); }
        box.addEventListener("pointermove", function (e) { if (!pts.length) return; touched = true; var x = e.clientX - box.getBoundingClientRect().left; at(Math.round(cl((x - pts[0][0]) / (pts[12][0] - pts[0][0])) * 12), true); });
        box.addEventListener("pointerleave", function () { if (!pts.length) return; at(12); bold(read, Q[now].big, Q[now].rest); });
        tabs.forEach(function (b, k) { b.addEventListener("click", function () { touched = true; draw(k); }); });
        addEventListener("resize", function () { if (box.clientWidth !== W || box.clientHeight !== H) draw(now); }); draw(0);
        return { go: function () { draw(now); if (!calm) [1, 2, 0].forEach(function (k, i) { h.later(4200 * (i + 1), function () { if (!touched && !still()) draw(k); }); }); } };
      },
      // a week of weather, and what it does to the coats. Pick a day and the sky over the city follows
      rain: function (el) {
        var D = [["Monday", "clear", 8, 0], ["Tuesday", "clear", 9, 0], ["Wednesday", "light rain", 14, 0.3], ["Thursday", "heavy rain", 41, 0.85], ["Friday", "heavy rain", 52, 1], ["Saturday", "rain", 38, 0.65], ["Sunday", "showers", 12, 0.18]];
        var SUN = '<circle cx="12" cy="12" r="4.200"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', CLOUD = '<path d="M7 15.500a3.800 3.800 0 0 1 .4-7.600 5 5 0 0 1 9.500 1.200A3.300 3.300 0 0 1 17 15.500Z"/>', DROPS = ['M12 18v2', 'M9.500 18l-.7 2.300M14.500 18l-.7 2.300', 'M8.500 18l-.9 3M12.300 18l-.9 3M16 18l-.9 3'];
        var cols = $(".cols", el), sum = $(".sum", el), when = $(".when", el), city = sky($(".wet", el.closest(".scene")), calm), touched = false, all;
        function pick(k) { all.forEach(function (b, i) { b.classList.toggle("on", i === k); b.setAttribute("aria-pressed", String(i === k)); }); sum.textContent = D[k][2]; when.textContent = D[k][0] + ", " + D[k][1]; city.to(D[k][3], 0); }
        all = D.map(function (d, k) {
          var b = document.createElement("button"), n = d[3] >= 0.8 ? 2 : d[3] > 0.25 ? 1 : 0; b.type = "button"; b.setAttribute("aria-label", d[0] + ", " + d[1] + ": " + d[2] + " raincoats wanted");
          b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (d[3] ? CLOUD + '<path class="fall" d="' + DROPS[n] + '"/>' : SUN) + '</svg><span class="well"><i style="--h:' + d[2] / 52 * 100 + ";--k:" + k + '"></i></span><span>' + d[0].slice(0, 3) + "</span>";
          b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { touched = true; pick(k); } }); b.addEventListener("focus", function () { pick(k); }); b.addEventListener("click", function () { touched = true; pick(k); }); cols.append(b); return b;
        });
        pick(4);
        return { begin: function () { pick(0); }, go: function () { if (calm) return; D.forEach(function (d, k) { if (k && k < 5) h.later(700 + k * 850, function () { if (!touched) pick(k); }); }); }, see: function (yes) { city.see(yes); } };
      },
      // the day's headlines run past, and stop at the one that matters to whoever is picked
      news: function (el) {
        var OURS = [["Timber prices rise 12% in a month", "Sam’s trains and blocks are wood. Order before the next price list."], ["Butter hits its highest price in a year", "Jim’s cookies are a third butter. Fix a price with the dairy now."], ["Yellow raincoats are the coat of the winter", "Lauren has 180 of them in Austin. Send them where they are wanted."]];
        var NOISE = ["Local team wins it in extra time", "City opens a new bridge", "A phone, but slightly thinner", "Ten soups for a cold evening", "Museum finds a lost painting", "Traffic slow after a fallen tree", "The best films of the year", "New record for the longest nap", "Airline adds a morning flight", "A quiet day on the markets", "Why cats sit in boxes", "Marathon draws a record crowd", "Library to stay open on Sundays", "Chef retires after forty years", "A comet you can see tonight", "Town votes on a new park", "Ferry back after repairs", "The word of the year is out"];
        var tabs = $$(".pick button", el), told = $(".told", el), head = $(".head", el), so = $(".so", el), box = document.createElement("div"), ul = document.createElement("ul"), rows = [], at = 0, timer = 0, touched = false, ROW = 0;
        box.className = "stream"; box.setAttribute("aria-hidden", "true"); box.append(ul); el.insertBefore(box, told); head.classList.add("unseen");
        // each lap is the noise with the three among it
        for (var lap = 0; lap < 4; lap++) NOISE.forEach(function (n, i) { if (i % 6 === 3) row(OURS[(i - 3) / 6][0], (i - 3) / 6); row(n, -1); });
        function row(text, k) { var li = document.createElement("li"); li.textContent = text; ul.append(li); rows.push({ li: li, k: k }); }
        function to(i, ms) { ROW = rows[0].li.offsetHeight; at = i; ul.style.transition = ms ? "transform " + ms + "ms cubic-bezier(.22,.7,.1,1)" : "none"; ul.style.transform = "translate3d(0," + (box.clientHeight / 2 - (i + 0.5) * ROW) + "px,0)"; }
        function find(k, from) { for (var i = from; i < rows.length; i++) if (rows[i].k === k) return i; return -1; }
        function pick(k, far) {
          choose(tabs, k); clearTimeout(timer); rows.forEach(function (r) { r.li.classList.remove("hit"); }); so.classList.add("turning");
          var lap = rows.length / 4, next = find(k, at + (far ? 24 : 7)); if (next < 0 || next > rows.length - 8) { to(at % lap + lap * 0, 0); box.offsetHeight; next = find(k, at + 7); }
          to(next, calm ? 0 : far ? 2600 : 1500);
          timer = h.later(far ? 2100 : 1100, function () { rows[next].li.classList.add("hit"); head.textContent = OURS[k][0]; so.textContent = OURS[k][1]; so.classList.remove("turning"); });
        }
        tabs.forEach(function (b, k) { b.addEventListener("click", function () { touched = true; pick(k); }); });
        addEventListener("resize", function () { if (at) to(at, 0); });
        if (calm) pick(0); else h.later(0, function () { to(6, 0); });
        return { go: function () { if (calm) return; pick(0, true); [1, 2].forEach(function (k) { h.later(k * 5200 + 1200, function () { if (!touched && !still()) pick(k); }); }); } };
      },
      // the forecast, as the app makes it from Sam's books, and three numbers to move. What is bought, packed and advertised follows sales
      model: function (el) {
        var PAST = [20710, 19316, 15907, 11636, 7202, 3512, 1925, 3314, 7391, 12899, 18147, 21838], KEPT = [23858, 22737, 18995, 13677, 8167, 3930, 2373, 4146, 8695, 14809, 21115, 26018];
        var ALL = [105840, 104099, 94905, 81561, 68600, 59524, 56614, 60966, 72164, 88254, 105419, 118402], ONLINE = [51499, 51786, 47188, 39648, 32958, 29081, 28221, 30226, 34950, 42444, 51719, 59092], TOYS = 0.37453, PACK = 0.08305, ADS = 0.13907, TOP = 42000;
        var bars = $(".bars", el), sum = $(".sum", el), when = $(".when", el), said = when.textContent, ins = $$("input", el), shown = 168520, touched = false, ahead = [];
        PAST.concat(KEPT).forEach(function (v, k) { var c = document.createElement("span"), i = document.createElement("i"); i.style.setProperty("--v", v / TOP); i.style.setProperty("--k", k); c.append(i); if (k > 11) { var u = document.createElement("u"); u.style.setProperty("--v", v / TOP); c.append(u); ahead.push(i); } c.className = k > 11 ? "next" : "was"; bars.append(c); });
        function year() {
          var a = ins.map(function (i) { return i.value / 100; }), whole = 0, same = ins.every(function (i) { return +i.value === 0; });
          KEPT.forEach(function (v, m) { var more = ONLINE[m] * a[0], all = ALL[m] + more, kept = v + more * (1 - TOYS - PACK - ADS) - all * TOYS * a[1] - all * ADS * a[2]; whole += kept; ahead[m].style.setProperty("--v", kept / TOP); ahead[m].classList.toggle("lost", kept < 0); });
          ins.forEach(function (i) { var v = +i.value; i.nextElementSibling.textContent = v ? (v > 0 ? "+" : "−") + Math.abs(v) + "%" : "as forecast"; i.style.setProperty("--at", (v + 20) / 40); });
          bars.classList.toggle("moved", !same); whole = same ? 168520 : Math.round(whole / 10) * 10; var d = whole - 168520;
          when.textContent = same ? said : (d < 0 ? usd(-d) + " less" : usd(d) + " more") + " than the forecast."; sum.textContent = (whole < 0 ? "−" : "") + usd(Math.abs(whole)); shown = whole;
        }
        ins.forEach(function (i) { ["pointerdown", "keydown"].forEach(function (n) { i.addEventListener(n, function () { touched = true; }); }); i.addEventListener("input", year); i.addEventListener("dblclick", function () { i.value = 0; year(); }); });
        year();
        // it moves one by itself, once, and puts it back
        return { go: function () { if (calm) return; h.later(1900, function () { h.run(3400, function (p) { if (touched) return; ins[1].value = -Math.round(Math.sin(Math.PI * h.smooth(p)) * 10); year(); }); }); } };
      },
      // what the agents bring, one at a time. A yes or a no, and the next one comes up
      deck: function (el) {
        var all = $$("article", el), end = $(".all", el), list = $("ul", end), left = $(".wait-on", el), who = $$(".who li", el.closest(".scene")), now = 0;
        el.classList.add("stack"); all.push(end); end.hidden = false;
        function lay() {
          all.forEach(function (a, k) { var d = k - now; a.style.setProperty("--d", Math.max(0, d)); a.classList.toggle("top", d === 0); a.inert = d !== 0; a.style.zIndex = 10 - k; });
          left.textContent = ""; if (now < 3) { var b = document.createElement("b"); b.textContent = 3 - now; left.append("Waiting on you: ", b); } else left.textContent = "Nothing is waiting on you.";
        }
        $$("[data-done]", el).forEach(function (b) { b.addEventListener("click", function () {
          var yes = !b.classList.contains("ghost"), li = document.createElement("li"), w = document.createElement("b"); w.textContent = yes ? "Yes" : "No"; w.className = yes ? "yes" : "no"; li.append(b.dataset.done, w); list.append(li);
          all[now].classList.add("gone", yes ? "yes" : "no"); who[now].classList.add(yes ? "yes" : "no"); now++; lay(); var f = $("button", all[now]); if (f && b.matches(":focus-visible")) f.focus({ preventScroll: true });
        }); });
        $("button", end).addEventListener("click", function () { now = 0; list.textContent = ""; all.concat(who).forEach(function (a) { a.classList.remove("gone", "yes", "no"); }); lay(); });
        lay(); return {};
      }
    };
  }

  return { team: team, cards: cards };
})();
