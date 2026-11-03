// The lens, ported from the web app's liquidGlass.ts (3 Nov 2026). In Chromium each piece of glass
// that floats over the page (the sticky header, the hero's chips, the badges, the ghost buttons)
// gets one SVG filter drawn to its size. Near the rim the backdrop is read from further in, so what
// is behind bends there and stays sharp; the middle frosts so the words on the glass read; then the
// colour is lifted. All of it is one filter, alone in backdrop-filter: Chrome drops a url() that is
// chained with blur() or saturate(). Safari and Firefox read no SVG filter there and should keep
// the CSS blur, as does a person who asked for less transparency. Its map, filter, fitting and
// gate are tested in tests/lens.test.js.
(function () {
  "use strict";

  // What bends. The nav capsule does not: the header's own backdrop is its backdrop root.
  var LENSED = "header, .chip, .badge, .btn.ghost";
  // The rim that bends, in px, at most; and at most this share of the shorter side.
  var BAND_MAX = 24;
  var BAND_SHARE = 0.34;
  // The strongest offset at the very edge, as a share of the band.
  var BEND = 0.62;
  // How soft the bent rim is, in px: a breath, so it reads as glass, not a cut.
  var RIM_SOFT = 0.6;
  // The frost of the middle when the glass names none (--lens-frost, in px).
  var FROST = 10;
  var SATURATE = 1.6;
  // While glass resizes it keeps the CSS blur; its lens is drawn again this long after the last step.
  var SETTLE_MS = 150;
  var SVG = "http://www.w3.org/2000/svg";
  var REDUCED = "(prefers-reduced-transparency: reduce)";

  // -0 reads as 0, so a straight edge's other axis is a plain zero.
  function plain(v) { return v === 0 ? 0 : v; }

  // How far (x, y) sits inside the edge of glass w×h with corner radius r, and the outward normal there.
  function edge(w, h, radius, x, y) {
    var r = Math.max(0, Math.min(radius, w / 2, h / 2));
    var cx = x - w / 2;
    var cy = y - h / 2;
    var qx = Math.abs(cx) - (w / 2 - r);
    var qy = Math.abs(cy) - (h / 2 - r);
    if (qx > 0 && qy > 0) {
      // in a corner: the edge is the arc, its normal the corner's diagonal
      var len = Math.hypot(qx, qy);
      return [r - len, (Math.sign(cx) * qx) / len, (Math.sign(cy) * qy) / len];
    }
    if (qx > qy) return [r - qx, Math.sign(cx), 0];
    return [r - qy, 0, Math.sign(cy)];
  }

  // At (x, y): where the backdrop is read from (a unit step toward the middle, scaled by how near the
  // rim: nearly 1 at the edge, 0 a band's depth in) and how much of the bent, sharp backdrop shows
  // (all of it at the rim, none a band in, eased between).
  function lensPixel(w, h, radius, band, x, y) {
    var e = edge(w, h, radius, x, y);
    if (e[0] < 0 || e[0] >= band) return [0, 0, 0];
    var t = 1 - e[0] / band;
    var m = t * t;
    return [plain(-e[1] * m), plain(-e[2] * m), t * t * (3 - 2 * t)];
  }

  // Where the backdrop under (x, y) is read from (see lensPixel).
  function lensVector(w, h, radius, band, x, y) {
    var p = lensPixel(w, h, radius, band, x, y);
    return [p[0], p[1]];
  }

  // The map, RGBA: red carries the bend in x and green in y (128 for none), blue the rim that stays
  // sharp. Only the ring a band deep, and the corner squares where a round corner reaches further in,
  // is worked out; the middle is neutral. A bar that spans the window (bottomOnly) floats over the
  // page at its bottom edge alone: its other edges are the window's, so it is measured in a rect that
  // runs a band past its top and its sides.
  function lensMap(w, h, radius, band, bottomOnly) {
    var past = bottomOnly ? band : 0;
    var W = w + 2 * past;
    var H = h + past;
    var reach = Math.max(band, Math.min(radius, W / 2, H / 2));
    var out = new Uint8ClampedArray(w * h * 4);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var px = x + 0.5 + past;
        var py = y + 0.5 + past;
        var inner = px >= band && px <= W - band && py >= band && py <= H - band;
        var corner = (px < reach || px > W - reach) && (py < reach || py > H - reach);
        var p = inner && !corner ? [0, 0, 0] : lensPixel(W, H, radius, band, px, py);
        var i = (y * w + x) * 4;
        out[i] = Math.round(128 + 127 * p[0]);
        out[i + 1] = Math.round(128 + 127 * p[1]);
        out[i + 2] = Math.round(255 * p[2]);
        out[i + 3] = 255;
      }
    }
    return out;
  }

  // Chromium names itself in userAgentData; Safari and Firefox have none.
  function isChromium(nav) {
    var brands = nav && nav.userAgentData && nav.userAgentData.brands;
    return !!brands && brands.some(function (b) { return b.brand === "Chromium"; });
  }

  // One filter per size, radius, frost and edge, named so url(#…) can point at it.
  function lensId(w, h, r, frost, bottomOnly) {
    return "lg-lens-" + Math.round(w) + "-" + Math.round(h) + "-" + Math.round(r) + "-" + Math.round(frost * 10) + (bottomOnly ? "-bar" : "");
  }

  function primitive(doc, name, values) {
    var el = doc.createElementNS(SVG, name);
    Object.keys(values).forEach(function (k) { el.setAttribute(k, values[k]); });
    return el;
  }

  // The whole glass as one filter: bend the sharp backdrop by the map, keep it where the map's blue
  // says rim, frost the rest, lift the colour. Built with createElementNS: markup parsed as HTML
  // makes no SVG filter.
  function filterFor(doc, id, w, h, r, frost, bottomOnly) {
    var band = Math.min(BAND_MAX, Math.min(w, h) * BAND_SHARE);
    var canvas = doc.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;
    var image = ctx.createImageData(w, h);
    image.data.set(lensMap(w, h, r, band, bottomOnly));
    ctx.putImageData(image, 0, 0);
    var size = { x: "0", y: "0", width: String(w), height: String(h) };
    var filter = primitive(doc, "filter", Object.assign({ id: id, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" }, size));
    var merge = primitive(doc, "feMerge", { result: "glass" });
    merge.append(primitive(doc, "feMergeNode", { in: "frost" }), primitive(doc, "feMergeNode", { in: "edge" }));
    filter.append(
      primitive(doc, "feImage", Object.assign({ href: canvas.toDataURL(), preserveAspectRatio: "none", result: "map" }, size)),
      primitive(doc, "feDisplacementMap", { in: "SourceGraphic", in2: "map", scale: String(2 * band * BEND), xChannelSelector: "R", yChannelSelector: "G", result: "bent" }),
      primitive(doc, "feGaussianBlur", { in: "bent", stdDeviation: String(RIM_SOFT), result: "rim" }),
      primitive(doc, "feGaussianBlur", { in: "SourceGraphic", stdDeviation: String(frost), edgeMode: "duplicate", result: "frost" }),
      primitive(doc, "feColorMatrix", { in: "map", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0", result: "mask" }),
      primitive(doc, "feComposite", { in: "rim", in2: "mask", operator: "in", result: "edge" }),
      merge,
      primitive(doc, "feColorMatrix", { in: "glass", type: "saturate", values: String(SATURATE) })
    );
    return filter;
  }

  // Fits a lens to each piece of glass, and again once it settles after a resize. A filter is shared
  // by glass of one size and removed with the last of it. The glass says how much its middle frosts
  // (--lens-frost) and whether it is a bar (--lens-edge: bottom), and wears data-lens while its lens is
  // on, so the sheet can thin its fill. Glass whose CSS draws no backdrop gets none.
  function lensAll(doc, win) {
    var defs = doc.createElementNS(SVG, "svg");
    defs.setAttribute("width", "0");
    defs.setAttribute("height", "0");
    defs.setAttribute("aria-hidden", "true");
    defs.setAttribute("focusable", "false");
    defs.style.position = "absolute";
    defs.style.pointerEvents = "none";
    doc.body.append(defs);
    var users = new Map();
    var worn = new Map();
    var seen = new WeakSet();
    var settling = new Map();

    function drop(el) {
      var id = worn.get(el);
      if (!id) return;
      worn.delete(el);
      el.style.removeProperty("--lg-lens");
      delete el.dataset.lens;
      var left = (users.get(id) || 1) - 1;
      if (left > 0) { users.set(id, left); return; }
      users.delete(id);
      var gone = doc.getElementById(id);
      if (gone) gone.remove();
    }

    function fit(el) {
      var w = Math.round(el.offsetWidth);
      var h = Math.round(el.offsetHeight);
      var style = win.getComputedStyle(el);
      if (w < 8 || h < 8 || style.backdropFilter === "none") return drop(el);
      var r = Math.min(parseFloat(style.borderTopLeftRadius) || 0, w / 2, h / 2);
      var frost = parseFloat(style.getPropertyValue("--lens-frost")) || FROST;
      var bottomOnly = style.getPropertyValue("--lens-edge").trim() === "bottom";
      var id = lensId(w, h, r, frost, bottomOnly);
      if (worn.get(el) === id) return;
      drop(el);
      if (!users.has(id)) {
        var filter = filterFor(doc, id, w, h, r, frost, bottomOnly);
        if (!filter) return;
        defs.append(filter);
      }
      users.set(id, (users.get(id) || 0) + 1);
      worn.set(el, id);
      el.style.setProperty("--lg-lens", "url(#" + id + ")");
      el.dataset.lens = "";
    }

    // a piece that fails to draw keeps its blur; the rest still get their lens
    function tryFit(el) {
      try { fit(el); } catch (e) { drop(el); if (win.console) win.console.error(e); }
    }

    // mid-resize: the CSS blur now (a map on every step of a window drag doubles frame times), the lens once it holds still
    function settle(el) {
      drop(el);
      win.clearTimeout(settling.get(el));
      settling.set(el, win.setTimeout(function () { settling.delete(el); tryFit(el); }, SETTLE_MS));
    }

    var resize = new win.ResizeObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        if (seen.has(el)) return settle(el);
        seen.add(el);
        tryFit(el);
      });
    });
    doc.querySelectorAll(LENSED).forEach(function (el) { resize.observe(el); });
    return function () {
      settling.forEach(function (timer) { win.clearTimeout(timer); });
      resize.disconnect();
      Array.from(worn.keys()).forEach(drop);
      defs.remove();
    };
  }

  // Starts the lens where the browser can draw it, and follows the person's transparency setting as it
  // changes: off when they ask for less, on again when they do not. Returns the stop.
  function startLens(doc, win) {
    if (!isChromium(win.navigator)) return function () {};
    var reduced = win.matchMedia(REDUCED);
    var stopLens = reduced.matches ? null : lensAll(doc, win);
    function onSetting(e) {
      if (e.matches) {
        if (stopLens) stopLens();
        stopLens = null;
      } else if (!stopLens) {
        stopLens = lensAll(doc, win);
      }
    }
    if (reduced.addEventListener) reduced.addEventListener("change", onSetting);
    return function () {
      if (reduced.removeEventListener) reduced.removeEventListener("change", onSetting);
      if (stopLens) stopLens();
      stopLens = null;
    };
  }

  var api = {
    LENSED: LENSED, lensPixel: lensPixel, lensVector: lensVector, lensMap: lensMap, isChromium: isChromium,
    lensId: lensId, filterFor: filterFor, lensAll: lensAll, startLens: startLens,
  };
  if (typeof module === "object" && module.exports) { module.exports = api; return; }
  try { startLens(document, window); } catch (e) { if (window.console) console.error(e); }
})();
