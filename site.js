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

  // The form. With an endpoint it posts JSON there; without one it opens the visitor's own email app,
  // and offers the message to copy, since many people read their mail in a browser.
  run(function () {
    var form = document.getElementById("contact-form");
    var note = document.getElementById("form-note");
    var copy = form.querySelector(".copy");
    var to = form.getAttribute("data-to");
    var endpoint = form.getAttribute("data-endpoint");
    var message = "";
    function say(text, kind) { note.textContent = text; note.className = kind || ""; }
    if (!endpoint) say("This opens your email, already filled in.");
    copy.addEventListener("click", function () {
      navigator.clipboard.writeText(message).then(
        function () { say("Copied. Paste it into an email to " + to + ".", "ok"); },
        function () { say("That did not copy. Write to " + to + " instead.", "bad"); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var el = form.elements;
      var bad = null;
      ["name", "email"].forEach(function (n) {
        var v = el[n].value.trim();
        var ok = n === "email" ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) : !!v;
        if (ok) el[n].removeAttribute("aria-invalid"); else el[n].setAttribute("aria-invalid", "true");
        if (!ok && !bad) bad = el[n];
      });
      if (bad) { bad.focus(); say("Add your name and your email, so we can write back.", "bad"); return; }
      var fields = {
        name: el.name.value.trim(),
        email: el.email.value.trim(),
        company: el.company.value.trim(),
        role: el.role.value ? el.role.options[el.role.selectedIndex].text : "",
        note: el.note.value.trim(),
        page: location.pathname
      };
      if (endpoint) {
        say("Sending…");
        fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(fields) })
          .then(function (r) { if (!r.ok) throw new Error(String(r.status)); form.reset(); say("You are on the list. One of us will write back.", "ok"); })
          .catch(function () { say("That did not send. Write to " + to + " instead.", "bad"); });
        return;
      }
      message = [
        "I would like to join the Gregory beta.",
        "",
        "Name: " + fields.name,
        "Email: " + fields.email,
        "Business: " + (fields.company || "-"),
        "I run: " + (fields.role || "-"),
        "What we sell: " + (fields.note || "-")
      ].join("\n");
      location.href = "mailto:" + to + "?subject=" + encodeURIComponent(form.getAttribute("data-subject") + ": " + (fields.company || fields.name)) + "&body=" + encodeURIComponent(message);
      copy.hidden = !(navigator.clipboard && navigator.clipboard.writeText);
      say("Press send in your email and you are on the list. No email opened? Copy the message and send it to " + to + ".", "ok");
    });
  });
})();
