// The lens (lens.js): near a floating piece of glass's rim the backdrop is read from further
// in, so what is behind bends there and stays sharp, while the middle frosts. Ported from the
// web app's liquidGlass.ts and its tests. Run by hand: node --test tests/*.test.js
"use strict";
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");

const { LENSED, filterFor, isChromium, lensAll, lensId, lensMap, lensPixel, lensVector, startLens } = require("../lens.js");

const BAND = 20;

/* ------------------------------------------------------------- the map */

test("the middle of the glass does not bend", () => {
  assert.deepEqual(lensVector(200, 100, 20, BAND, 100, 50), [0, 0]);
});

test("just inside the left edge the backdrop is read from further in, along x alone", () => {
  const [dx, dy] = lensVector(200, 100, 20, BAND, 0.5, 50);
  assert.ok(dx > 0.9, `dx ${dx}`);
  assert.equal(dy, 0);
});

test("just inside the bottom edge it bends up, toward the middle", () => {
  const [dx, dy] = lensVector(200, 100, 20, BAND, 100, 99.5);
  assert.equal(dx, 0);
  assert.ok(dy < -0.9, `dy ${dy}`);
});

test("inside a rounded corner it bends along the corner's diagonal", () => {
  const c = 20 - 20 / Math.SQRT2 + 1;
  const [dx, dy] = lensVector(200, 100, 20, BAND, c, c);
  assert.ok(dx > 0 && dy > 0, `${dx}, ${dy}`);
  assert.ok(Math.abs(dx - dy) < 1e-9, `${dx} vs ${dy}`);
});

test("the bend weakens inward and is gone a band's depth inside the edge", () => {
  const at = (x) => lensVector(200, 100, 20, BAND, x, 50)[0];
  assert.ok(at(1) > at(5) && at(5) > at(12) && at(12) > 0);
  assert.equal(at(BAND + 0.5), 0);
  assert.equal(at(60), 0);
});

test("a pill's radius is held to half its height", () => {
  assert.deepEqual(lensVector(200, 40, 999, BAND, 100, 0.5), lensVector(200, 40, 20, BAND, 100, 0.5));
  const [dx] = lensVector(200, 40, 999, BAND, 0.5, 20);
  assert.ok(dx > 0.9);
});

test("a square-cornered island bends at every edge and never yields NaN", () => {
  const w = 120;
  const h = 62;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [dx, dy] = lensVector(w, h, 0, BAND, x + 0.5, y + 0.5);
      assert.ok(Number.isFinite(dx) && Number.isFinite(dy), `${x},${y}`);
    }
  }
  assert.ok(lensVector(w, h, 0, BAND, 60, 61.5)[1] < -0.9, "its bottom edge reads from above");
});

test("a bar that spans the window bends at its bottom edge alone: its other edges are the window's", () => {
  const w = 120;
  const h = 62;
  const map = lensMap(w, h, 0, BAND, true);
  const px = (x, y) => Array.from(map.slice((y * w + x) * 4, (y * w + x) * 4 + 4));
  const none = [128, 128, 0, 255];
  // control: the same bar drawn as an island bends at its top and its sides
  const island = lensMap(w, h, 0, BAND);
  assert.notDeepEqual(Array.from(island.slice(60 * 4, 60 * 4 + 4)), none);
  // the top, the left and the right of the window: no bend, no sharp rim
  assert.deepEqual(px(60, 0), none);
  assert.deepEqual(px(0, 30), none);
  assert.deepEqual(px(w - 1, 30), none);
  // the bottom, over the page: read from above, and sharp
  const [r, g, b] = px(60, h - 1);
  assert.equal(r, 128);
  assert.ok(g < 26, `bottom green ${g}`);
  assert.ok(b > 240, `bottom rim ${b}`);
  // its bottom corners bend straight up, not along a diagonal
  assert.equal(px(0, h - 1)[0], 128);
  assert.ok(px(0, h - 1)[1] < 26);
});

test("the map writes the bend in red and green and the rim in blue", () => {
  const w = 80;
  const h = 60;
  const map = lensMap(w, h, 12, BAND);
  assert.equal(map.length, w * h * 4);
  const px = (x, y) => Array.from(map.slice((y * w + x) * 4, (y * w + x) * 4 + 4));
  // the middle: no bend, no rim; it frosts
  assert.deepEqual(px(40, 30), [128, 128, 0, 255]);
  // the left edge: read from further right, and all rim; it stays sharp
  const [r, g, b, a] = px(0, 30);
  assert.ok(r > 230, `left edge red ${r}`);
  assert.equal(g, 128);
  assert.ok(b > 240, `left edge rim ${b}`);
  assert.equal(a, 255);
  // the rim fades inward
  const rim = (x) => px(x, 30)[2];
  assert.ok(rim(0) > rim(6) && rim(6) > rim(14) && rim(14) > 0, `${rim(0)} ${rim(6)} ${rim(14)}`);
  assert.equal(rim(BAND + 1), 0);
  // the top edge reads from below, the right edge from the left
  assert.ok(px(40, 0)[1] > 230);
  assert.ok(px(w - 1, 30)[0] < 26);
});

/** The map worked out at every pixel, with nothing skipped: what the ring-only map must equal. */
function fullMap(w, h, radius, band, bottomOnly) {
  const past = bottomOnly ? band : 0;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [dx, dy, rim] = lensPixel(w + 2 * past, h + past, radius, band, x + 0.5 + past, y + 0.5 + past);
      out.set([Math.round(128 + 127 * dx), Math.round(128 + 127 * dy), Math.round(255 * rim), 255], (y * w + x) * 4);
    }
  }
  return out;
}

test("only the ring a band deep and the corners are worked out, and the map is the same as worked out everywhere", () => {
  // a pill, a card whose corner reaches past the band, a small badge, and the header's bar
  for (const [w, h, r, band, bar] of [[165, 43, 999, 14.6, false], [262, 118, 40, 24, false], [75, 32, 16, 10.9, false], [390, 71, 0, 24, true]]) {
    assert.deepEqual(Array.from(lensMap(w, h, r, band, bar)), Array.from(fullMap(w, h, r, band, bar)), `${w}x${h} r${r}${bar ? " bar" : ""}`);
  }
});

/* ------------------------------------------------------------- the gate and the names */

test("only Chromium is asked to bend: it alone reads an SVG filter in backdrop-filter", () => {
  const brands = (...names) => ({ userAgentData: { brands: names.map((brand) => ({ brand })) } });
  assert.equal(isChromium(brands("Chromium", "Google Chrome", "Not=A?Brand")), true);
  assert.equal(isChromium(brands("Chromium", "Microsoft Edge")), true);
  assert.equal(isChromium({}), false);
  assert.equal(isChromium(null), false);
  assert.equal(isChromium(brands("Not=A?Brand")), false);
});

test("a lens is named by its size, radius, frost and edge, as a fragment url(#…) can point at", () => {
  assert.equal(lensId(262, 120, 18, 14), lensId(262, 120, 18, 14));
  assert.notEqual(lensId(262, 120, 18, 14), lensId(262, 121, 18, 14));
  assert.notEqual(lensId(200, 40, 20, 8), lensId(200, 40, 12, 8));
  assert.notEqual(lensId(200, 40, 20, 8), lensId(200, 40, 20, 14));
  assert.match(lensId(200, 40, 20.5, 7.5), /^[a-z][a-z0-9-]*$/);
  assert.notEqual(lensId(1440, 71, 0, 14, true), lensId(1440, 71, 0, 14));
  assert.match(lensId(1440, 71, 0, 14, true), /^[a-z][a-z0-9-]*$/);
});

/* ------------------------------------------------------------- a small DOM stub */

function node(name) {
  const n = {
    name,
    attrs: {},
    children: [],
    parent: null,
    style: {},
    setAttribute(k, v) { n.attrs[k] = v; },
    append(...nodes) { for (const c of nodes) { c.parent = n; n.children.push(c); } },
    remove() {
      if (!n.parent) return;
      n.parent.children = n.parent.children.filter((c) => c !== n);
      n.parent = null;
    },
  };
  return n;
}

const walk = (root) => [root, ...root.children.flatMap(walk)];
const filters = (body) => walk(body).filter((n) => n.name === "filter");

/** A page with a body, a canvas that records the map it is given, and glass to find. */
function page(glass = [], { failFirstCanvas = false } = {}) {
  const body = node("body");
  const maps = [];
  let canvases = 0;
  const doc = {
    body,
    createElementNS: (_ns, name) => node(name),
    createElement: () => {
      if (failFirstCanvas && canvases++ === 0) throw new Error("no canvas");
      return {
        width: 0,
        height: 0,
        getContext: () => ({
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData: (img) => maps.push(img.data),
        }),
        toDataURL: () => "data:image/png;base64,map",
      };
    },
    querySelectorAll: () => glass,
    getElementById: (id) => walk(body).find((n) => n.attrs.id === id) || null,
  };
  return { doc, body, maps };
}

/** A piece of glass: its size, radius, frost and edge, and whether its CSS gives it a blur at all. */
function glass(w, h, opts = {}) {
  const props = {};
  return {
    offsetWidth: w,
    offsetHeight: h,
    dataset: {},
    style: {
      setProperty: (k, v) => (props[k] = v),
      removeProperty: (k) => delete props[k],
      getPropertyValue: (k) => props[k] || "",
    },
    computed: {
      borderTopLeftRadius: opts.radius || "999px",
      backdropFilter: opts.backdrop || "blur(16px)",
      getPropertyValue: (k) => ({ "--lens-frost": opts.frost || "8", "--lens-edge": opts.edge || "" })[k] || "",
    },
    props,
  };
}

/** A window with hand-run timers, a ResizeObserver the test fires, and a transparency setting it flips. */
function windowStub(reduced = false) {
  const timers = new Map();
  let next = 0;
  const changes = [];
  const observers = {};
  const logged = [];
  const win = {
    navigator: { userAgentData: { brands: [{ brand: "Chromium" }] } },
    matchMedia: () => ({
      matches: reduced,
      addEventListener: (_t, cb) => changes.push(cb),
      removeEventListener: (_t, cb) => changes.splice(changes.indexOf(cb), 1),
    }),
    getComputedStyle: (el) => el.computed,
    setTimeout: (fn) => (timers.set(++next, fn), next),
    clearTimeout: (id) => timers.delete(id),
    ResizeObserver: class {
      constructor(cb) { observers.resize = cb; }
      observe() {}
      disconnect() {}
    },
    console: { error: (e) => logged.push(String(e)) },
  };
  return {
    win,
    observers,
    logged,
    flushTimers: () => [...timers.entries()].forEach(([id, f]) => (timers.delete(id), f())),
    flipReduced: (matches) => changes.slice().forEach((cb) => cb({ matches })),
  };
}

/* ------------------------------------------------------------- the filter and the fitting */

test("the glass is one filter: bend the sharp backdrop, keep it at the rim, frost the rest, lift the colour", () => {
  const { doc, maps } = page();
  const f = filterFor(doc, "lg-x", 200, 40, 20, 10);
  assert.equal(f.name, "filter");
  assert.equal(f.attrs.filterUnits, "userSpaceOnUse");
  assert.deepEqual([f.attrs.x, f.attrs.y, f.attrs.width, f.attrs.height], ["0", "0", "200", "40"]);
  assert.equal(f.attrs["color-interpolation-filters"], "sRGB");
  const by = (result) => f.children.find((c) => c.attrs.result === result);
  assert.deepEqual(
    f.children.map((c) => c.name),
    ["feImage", "feDisplacementMap", "feGaussianBlur", "feGaussianBlur", "feColorMatrix", "feComposite", "feMerge", "feColorMatrix"],
  );
  const band = Math.min(24, 40 * 0.34);
  // the bend reads the map's red and green, on the sharp backdrop
  const bent = by("bent").attrs;
  assert.deepEqual([bent.in, bent.in2, bent.xChannelSelector, bent.yChannelSelector], ["SourceGraphic", "map", "R", "G"]);
  assert.equal(Number(bent.scale), 2 * band * 0.62);
  // the frost is the glass's own, from the sharp backdrop, edges held
  const frost = by("frost").attrs;
  assert.deepEqual([frost.in, frost.stdDeviation, frost.edgeMode], ["SourceGraphic", "10", "duplicate"]);
  // the rim mask is the map's blue, moved into alpha
  assert.equal(by("mask").attrs.values.replace(/\s+/g, " "), "0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0");
  // the bent rim shows only where the mask says, over the frost
  assert.deepEqual([by("edge").attrs.in, by("edge").attrs.in2, by("edge").attrs.operator], ["rim", "mask", "in"]);
  assert.deepEqual(by("glass").children.map((c) => c.attrs.in), ["frost", "edge"]);
  const lift = f.children[f.children.length - 1];
  assert.deepEqual([lift.attrs.in, lift.attrs.type, lift.attrs.values], ["glass", "saturate", "1.6"]);
  // the map drawn is the lens map for this size
  assert.deepEqual(Array.from(maps[0]), Array.from(lensMap(200, 40, 20, band)));
});

test("glass of one size shares a filter, worn as url(#id) alone, and stopping leaves the page as it was", () => {
  const a = glass(165, 43);
  const b = glass(165, 43);
  const { doc, body } = page([a, b]);
  const w = windowStub();
  const stop = lensAll(doc, w.win);
  w.observers.resize([{ target: a }, { target: b }]);
  const made = filters(body);
  assert.equal(made.length, 1);
  assert.equal(a.props["--lg-lens"], `url(#${made[0].attrs.id})`);
  assert.equal(b.props["--lg-lens"], a.props["--lg-lens"]);
  assert.equal(a.dataset.lens, "");
  stop();
  assert.equal(body.children.length, 0);
  assert.equal(a.props["--lg-lens"], undefined);
  assert.equal("lens" in a.dataset, false);
});

test("the header's --lens-edge: bottom reaches the map: it is drawn as a bar", () => {
  const header = glass(390, 71, { radius: "0px", frost: "14", edge: "bottom" });
  const { doc, body, maps } = page([header]);
  const w = windowStub();
  lensAll(doc, w.win);
  w.observers.resize([{ target: header }]);
  assert.match(filters(body)[0].attrs.id, /-bar$/);
  assert.deepEqual(Array.from(maps[0]), Array.from(lensMap(390, 71, 0, 24, true)));
});

test("glass whose blur is off gets no lens, and builds no map", () => {
  const plain = glass(200, 40, { backdrop: "none" });
  const { doc, body, maps } = page([plain]);
  const w = windowStub();
  lensAll(doc, w.win);
  w.observers.resize([{ target: plain }]);
  assert.equal(filters(body).length, 0);
  assert.equal(maps.length, 0);
  assert.equal("lens" in plain.dataset, false);
});

test("while glass resizes it falls back to the blur, and its lens is drawn again once it settles", () => {
  const header = glass(1440, 71, { radius: "0px", edge: "bottom" });
  const { doc, body, maps } = page([header]);
  const w = windowStub();
  lensAll(doc, w.win);
  w.observers.resize([{ target: header }]);
  assert.equal(filters(body).length, 1);
  header.offsetWidth = 1300;
  w.observers.resize([{ target: header }]);
  header.offsetWidth = 1200;
  w.observers.resize([{ target: header }]);
  // mid-drag: the old lens is gone, and no new map is drawn on each step
  assert.equal(filters(body).length, 0);
  assert.equal(header.props["--lg-lens"], undefined);
  assert.equal(maps.length, 1);
  w.flushTimers();
  const made = filters(body);
  assert.equal(made.length, 1);
  assert.equal(made[0].attrs.width, "1200");
  assert.equal(header.props["--lg-lens"], `url(#${made[0].attrs.id})`);
  assert.equal(maps.length, 2);
});

test("a piece of glass that fails to draw keeps its blur, and the rest still get their lens", () => {
  const first = glass(75, 32);
  const second = glass(165, 43);
  const { doc, body } = page([first, second], { failFirstCanvas: true });
  const w = windowStub();
  lensAll(doc, w.win);
  w.observers.resize([{ target: first }, { target: second }]);
  assert.equal("lens" in first.dataset, false);
  assert.equal(second.dataset.lens, "");
  assert.equal(filters(body).length, 1);
  assert.equal(w.logged.length, 1);
});

test("outside Chromium nothing starts", () => {
  // no body, no observers here: if the lens started, this would throw
  startLens({}, { navigator: {}, matchMedia: () => ({ matches: false }) })();
});

test("in Chromium the lens starts, and follows the person's transparency setting as it changes", () => {
  const pill = glass(165, 43);
  const { doc, body } = page([pill]);
  const w = windowStub(false);
  const stop = startLens(doc, w.win);
  w.observers.resize([{ target: pill }]);
  assert.equal(filters(body).length, 1);
  w.flipReduced(true);
  assert.equal(body.children.length, 0, "asked for less transparency: no lens");
  assert.equal(pill.props["--lg-lens"], undefined);
  w.flipReduced(false);
  w.observers.resize([{ target: pill }]);
  assert.equal(filters(body).length, 1, "asked again for the glass: the lens is back");
  stop();
  assert.equal(body.children.length, 0);
});

test("a person who asked for less transparency from the start gets no lens until they ask again", () => {
  const pill = glass(165, 43);
  const { doc, body } = page([pill]);
  const w = windowStub(true);
  startLens(doc, w.win);
  assert.equal(body.children.length, 0);
  w.flipReduced(false);
  w.observers.resize([{ target: pill }]);
  assert.equal(filters(body).length, 1);
});

/* ------------------------------------------------------------- the sheet */

/** Every leaf rule of site.css, with the at-rules around it; comments stripped. */
function cssRules() {
  const css = readFileSync(join(__dirname, "..", "site.css"), "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
  const out = [];
  const stack = [];
  let buf = "";
  for (const ch of css) {
    if (ch === "{") {
      stack.push(buf.trim());
      buf = "";
    } else if (ch === "}") {
      const head = stack.pop() || "";
      if (buf.trim()) out.push({ sels: head.split(",").map((s) => s.trim()), head, at: stack.filter((s) => s.startsWith("@")), body: buf });
      buf = "";
    } else {
      buf += ch;
    }
  }
  return out;
}

const lensed = LENSED.split(",").map((s) => s.trim());
const decl = (body, prop) => {
  const m = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(body);
  return m ? m[1].trim() : null;
};

test("the glass that bends is the glass the sheet lets bend: each reads --lg-lens in backdrop-filter", () => {
  const readers = new Set();
  for (const r of cssRules()) {
    if ((decl(r.body, "backdrop-filter") || "").includes("--lg-lens")) r.sels.forEach((s) => readers.add(s));
  }
  assert.deepEqual([...readers].sort(), [...lensed].sort());
});

test("a lens is never chained: backdrop-filter is var(--lg-lens, <the blur>) and nothing else, and Safari's prefix is that blur", () => {
  let checked = 0;
  for (const r of cssRules()) {
    const value = decl(r.body, "backdrop-filter");
    const webkit = decl(r.body, "-webkit-backdrop-filter");
    if (value && /url\(/.test(value)) assert.fail(`${r.head}: backdrop-filter names a url() itself`);
    if (webkit && /url\(|--lg-lens/.test(webkit)) assert.fail(`${r.head}: Safari's prefix reads the lens`);
    if (!value || !value.includes("--lg-lens")) continue;
    const m = /^var\(--lg-lens,\s*(.+)\)$/.exec(value);
    assert.ok(m, `${r.head}: ${value} chains something onto the lens`);
    assert.ok(!/var\(/.test(m[1]) && /^(blur|saturate)\(/.test(m[1]), `${r.head}: its fallback is not a plain blur: ${m[1]}`);
    assert.equal(webkit, m[1], `${r.head}: Safari's blur differs from the fallback`);
    checked++;
  }
  assert.equal(checked, lensed.length);
});

test("the header spans the window, so it alone names its bottom edge, and the edge does not pass to what it holds", () => {
  const rules = cssRules();
  const header = rules.filter((r) => r.head === "header");
  assert.ok(header.some((r) => decl(r.body, "--lens-edge") === "bottom"));
  for (const r of rules) {
    if (decl(r.body, "--lens-edge") !== null && !r.head.startsWith("@property")) assert.equal(r.head, "header");
  }
  const prop = rules.find((r) => r.head === "@property --lens-edge");
  assert.ok(prop, "no @property for --lens-edge");
  assert.equal(decl(prop.body, "inherits"), "false");
});

test("a lensed piece thins its own fill only where it floats, and only where transparency is wanted", () => {
  const thinned = cssRules().filter((r) => r.head.includes("[data-lens]"));
  assert.ok(thinned.length >= 3, thinned.map((r) => r.head).join(" | "));
  for (const r of thinned) {
    for (const s of r.sels) {
      const base = s.split("[data-lens]")[0].replace(/\.scrolled$/, "");
      assert.ok(lensed.includes(base), `${s} thins glass that does not bend`);
    }
    assert.ok(r.at.some((a) => /prefers-reduced-transparency:\s*no-preference/.test(a)), `${r.head} thins under reduced transparency`);
    // the chips float over the pane's shot only above 900px; below it they sit under it, on the page
    if (r.head.startsWith(".chip")) assert.ok(r.at.some((a) => /min-width:\s*901px/.test(a)), `${r.head} thins on a phone`);
  }
});
