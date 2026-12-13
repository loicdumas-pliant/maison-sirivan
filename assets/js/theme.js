/* Theme "mode": one slide per wheel gesture on the home page (site.json "home_slides": true).
   Without this script the page still works: CSS snapping (theme.css § 12) handles touch screens and
   keyboards. A slide taller than the screen is scrolled normally until its edge. Nothing happens
   for visitors who asked for reduced motion. */
(function () {
  "use strict";
  if (!document.body.classList.contains("home-slides")) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var slides = Array.prototype.slice.call(
    document.querySelectorAll(".page > .cover, .home-slides .section, .site-footer"));
  if (slides.length < 2) return;
  var busy = false, quietTimer = 0;

  function headerOffset() {
    return parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0;
  }
  function stops() {
    // where each slide stops, never beyond the bottom of the page (the footer is short)
    var off = headerOffset();
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return slides.map(function (s) {
      return Math.min(max, Math.max(0, Math.round(s.getBoundingClientRect().top + window.scrollY - off)));
    });
  }
  function currentIndex(list) {
    var y = window.scrollY, best = 0;
    for (var i = 0; i < list.length; i++) if (list[i] <= y + 2) best = i;
    return best;
  }

  window.addEventListener("wheel", function (e) {
    if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;   // zoom, sideways scroll
    var list = stops(), i = currentIndex(list), dir = e.deltaY > 0 ? 1 : -1;
    // slides stop under the fixed header (scroll-padding), so a full-screen slide ends exactly at
    // the bottom of the window; a taller slide is scrolled inside until its end is in view
    var slideEnd = (i + 1 < list.length ? list[i + 1] : document.documentElement.scrollHeight) - window.scrollY;
    if (dir > 0 && slideEnd > window.innerHeight + 4) return;
    if (dir < 0 && window.scrollY > list[i] + 4) return;
    e.preventDefault();
    // one move per gesture: wait until the wheel (or a touchpad's inertia) has been quiet a moment
    clearTimeout(quietTimer);
    quietTimer = setTimeout(function () { busy = false; }, 180);
    if (busy) return;
    var target = i + dir;
    if (target < 0 || target >= list.length) return;
    busy = true;
    window.scrollTo({ top: list[target], behavior: "smooth" });
  }, { passive: false });
})();
