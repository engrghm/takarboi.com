// takarboi.com: the motion layer's script. Blocks rise into place as they scroll into view, the
// features page marks the chapter being read, and the phones on the home page lean towards the pointer.
// Every page is complete without this file. The small script in each page's <head> puts "motion" on
// <html> (which lets motion.css hide blocks until they are seen) only when the visitor has not asked
// for less motion, and takes it off again after 3 seconds if this file has not said it is running.
(function () {
  "use strict";
  var root = document.documentElement;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  if (!("IntersectionObserver" in window)) return;

  // pages with a contents rail (features, guide, questions, changelog, policies): mark the part being read in the rail
  // (with or without motion)
  var rail = document.querySelector(".rail");
  if (rail) {
    var links = {}, current = null, chapters = [];
    // the places the rail points to, in the rail's order (which is the page's order): chapters, steps, …
    each(rail.querySelectorAll('a[href^="#"]'), function (a) {
      var id = a.getAttribute("href").slice(1), place = document.getElementById(id);
      links[id] = a;
      if (place) chapters.push(place);
    });
    var mark = function (id) {
      var a = id ? links[id] : null;
      if (a === current) return;
      if (current) current.classList.remove("on");
      current = a;
      if (!a) return;
      a.classList.add("on");
      // the rail scrolls on short screens: keep the marked line in it
      if (rail.scrollHeight > rail.clientHeight) {
        var r = rail.getBoundingClientRect(), l = a.getBoundingClientRect();
        if (l.top < r.top + 24 || l.bottom > r.bottom - 24) rail.scrollTop += l.top - r.top - rail.clientHeight / 2;
      }
    };
    // the chapter being read is the last one whose top has passed a reading line (data-line on the rail, a share
    // of the screen height, else a third); above the first chapter nothing is marked. Worked out at most once a
    // frame while scrolling, and not at all while the rail is hidden (narrow screens).
    // a line picked in the rail is marked at once and stays marked while the page glides to it (short steps
    // would otherwise hand the mark to the next one on the way)
    var hold = 0;
    rail.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null, id = a && a.getAttribute("href").slice(1);
      if (!id || !links[id]) return;
      mark(id);
      hold = Date.now() + 1600;
    });
    window.addEventListener("scrollend", function () { hold = 0; });
    var waiting = false;
    var update = function () {
      waiting = false;
      if (!rail.offsetWidth || Date.now() < hold) return;
      // the part being read is the last one whose top has passed this line (a share of the screen height; pages
      // with short parts set a higher line on the rail)
      var vh = window.innerHeight, line = vh * (parseFloat(rail.getAttribute("data-line")) || 0.35), id = null;
      // short parts at the end of a page can never climb that high: over the last screen of scrolling the line slides
      // down to the bottom of the screen, so each of them is marked in turn and the end of the page marks the last
      var left = document.documentElement.scrollHeight - vh - window.scrollY;
      if (left < vh) line += (vh - line) * (1 - Math.max(left, 0) / vh);
      each(chapters, function (s) { if (s.getBoundingClientRect().top <= line) id = s.id; });
      mark(id);
    };
    var later = function () { if (!waiting) { waiting = true; requestAnimationFrame(update); } };
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    update();
  }

  if (!root.classList.contains("motion")) return;

  // keep this list the same as the one in motion.css ("blocks that rise into place"), or a block stays hidden
  var REVEAL = ".sec-h, .sec-h ~ .ticks, .sec-h ~ h3, .toc-page, .step, .split > *, .tile, .trial, .plan, " +
    ".faq-group > h2, .faq details, .closing, .ch-head, .ch-body > *, .index, .howto > li, " +
    "main:not(.legal) .card, .tbl-wrap, .log > li, .note:not(.ch-body .note), .sec .cta-row";
  var blocks, phones = document.querySelector(".hero .phones");
  try { blocks = document.querySelectorAll(REVEAL); } catch (err) { root.classList.remove("motion"); return; }

  // the contents page is written line by line: each line knows its place
  each(document.querySelectorAll(".toc-list li"), function (li, i) { li.style.setProperty("--i", i); });

  // blocks that come into view together arrive one after another; on the first screen they wait
  // a moment for the page's own opening
  var opening = true;
  var show = function (entries, observer) {
    var n = 0;
    each(entries, function (e) {
      if (!e.isIntersecting) return;
      e.target.style.setProperty("--rd", (opening ? 250 : 0) + Math.min(n++, 6) * 90 + "ms");
      e.target.classList.add("seen");
      observer.unobserve(e.target);
    });
  };
  var start = function () {
    setTimeout(function () { opening = false; }, 700);
    var io = new IntersectionObserver(show, { rootMargin: "0px 0px -7% 0px" });
    each(blocks, function (el) { io.observe(el); });
    // the phones wait until a third of them is on screen, so the coin is seen falling
    if (phones) new IntersectionObserver(show, { threshold: 0.3 }).observe(phones);
  };
  // a page the browser loaded early in the background (speculation rules) starts once it is shown
  if (document.prerendering) document.addEventListener("prerenderingchange", start, { once: true });
  else start();
  window.tbMotion = true;

  // home page on a computer: the phones and the coin lean a few pixels towards the pointer
  var hero = document.querySelector(".hero");
  if (hero && phones && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var mx = 0, my = 0, frame = 0, lit = false;
    var paint = function () {
      frame = 0;
      phones.style.setProperty("--mx", mx.toFixed(3));
      phones.style.setProperty("--my", my.toFixed(3));
    };
    var ask = function () { if (!frame) frame = requestAnimationFrame(paint); };
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      mx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
      my = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
      // the glass gleams while the pointer is over the hero (motion.css, "lit")
      if (!lit) { lit = true; phones.classList.add("lit"); }
      ask();
    });
    hero.addEventListener("pointerleave", function () { mx = 0; my = 0; lit = false; phones.classList.remove("lit"); ask(); });
  }
})();
