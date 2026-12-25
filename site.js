(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function run(f) { try { f(); } catch (e) { if (window.console) console.error(e); } }

  // iOS Safari applies :active only once a touch listener exists: let a button settle under the finger.
  document.addEventListener("touchstart", function () {}, { passive: true });

  // The bar says which part of the page this is.
  run(function () {
    var links = all('.nav nav a');
    var parts = links.map(function (a) { return document.querySelector(a.getAttribute("href")); });
    var queued = false;
    function look() {
      queued = false;
      var here = -1;
      parts.forEach(function (el, k) { if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.5) here = k; });
      links.forEach(function (a, k) {
        a.classList.toggle("on", k === here);
        if (k === here) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(look); } }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    look();
  });

  // The cities behind the first words move slowly. They come after the page is there, and not at all for somebody who
  // asked for less motion or less data. The button holds them still, and with them everything on the page that goes on moving.
  run(function () {
    var v = document.getElementById("cities");
    var button = document.getElementById("rest");
    if (reduced || (navigator.connection && navigator.connection.saveData)) return;
    var held = false;
    var seen = true;
    var icon = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    function face() {
      button.innerHTML = held ? icon("M8.500 5.800v12.400l9.500-6.200Z") : icon("M9 6v12M15 6v12");
      button.setAttribute("aria-label", held ? "Let the page move" : "Hold the page still");
    }
    function look() { if (held || !seen || document.hidden) v.pause(); else v.play().catch(function () {}); }
    function begin() {
      v.src = "/media/film/loop-" + (window.innerWidth / window.innerHeight < 0.8 ? "tall" : "wide") + ".mp4";
      v.addEventListener("playing", function () { v.classList.add("on"); button.hidden = false; face(); }, { once: true });
      if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; look(); }).observe(v);
      document.addEventListener("visibilitychange", look);
      look();
    }
    button.addEventListener("click", function () { held = !held; document.documentElement.classList.toggle("still", held); face(); look(); });
    if (document.readyState === "complete") begin(); else window.addEventListener("load", begin);
  });

  // The form. It goes to a Google form, which fills a sheet. Without this script the browser posts it
  // there by itself. Google does not let another site read its answer, so only a lost connection
  // shows here as a failure: after any change to the Google form, send one and look in the sheet.
  run(function () {
    var form = document.getElementById("contact-form");
    var note = document.getElementById("form-note");
    var button = form.querySelector("button");
    var name = form.querySelector("[autocomplete=name]");
    var email = form.querySelector("[type=email]");
    function say(text, kind) { note.textContent = text; note.className = kind || ""; }
    form.noValidate = true;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (button.disabled) return;
      var bad = [name, email].filter(function (el) {
        var v = el.value.trim();
        var ok = el === email ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) : !!v;
        if (ok) el.removeAttribute("aria-invalid"); else el.setAttribute("aria-invalid", "true");
        return !ok;
      })[0];
      if (bad) { bad.focus(); say("Add your name and your email, so we can write back.", "bad"); return; }
      button.disabled = true;
      say("Sending…");
      fetch(form.action, { method: "POST", mode: "no-cors", body: new URLSearchParams(new FormData(form)) })
        .then(function () { form.reset(); say("You are on the list. One of us will write back.", "ok"); },
          function () { say("That did not send. Write to hello@gregory.work instead.", "bad"); })
        .then(function () { button.disabled = false; });
    });
  });
})();
