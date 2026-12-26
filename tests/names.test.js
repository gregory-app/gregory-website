// The page and the film are styled apart and share one document. A class that film.css styles without
// naming the film must not be put on by any other script, or the film's look lands on the page.
"use strict";
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");

const read = (name) => readFileSync(join(__dirname, "..", name), "utf8");

test("no script outside the film uses a class that the film styles for the whole page", () => {
  const css = read("film.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const bare = new Set();
  for (const [, selectors] of css.matchAll(/([^{}]+)\{/g))
    for (const one of selectors.split(",")) {
      const first = one.trim().match(/^\.([\w-]+)/);
      if (first && first[1] !== "pins") bare.add(first[1]);
    }
  assert.ok(bare.size > 0);
  for (const name of ["site.js", "live.js", "scenes.js"]) {
    const words = new Set();
    for (const [, args] of read(name).matchAll(/(?:classList\.(?:add|toggle|remove)\(|className\s*=\s*|class=)([^;)]*)/g))
      for (const [, text] of args.matchAll(/["']([\w\s-]+)["']/g)) text.split(/\s+/).forEach((w) => words.add(w));
    for (const word of words) assert.ok(!bare.has(word), `${name} uses .${word}, which film.css styles everywhere`);
  }
});
