/* Runs in <head> before the first paint (tiny and synchronous on purpose).
   - Swaps no-js → js straight away, so JS-only styles apply from the first
     frame instead of flashing in when landing.js arrives.
   - Holds the hero copy (.hero-wait) until its entrance animation starts, so
     on slow connections the text doesn't appear, vanish and animate back in.
     If landing.js takes longer than 0.6 s the copy simply shows, unanimated.
   - Runs the page's enhancement scripts once the page has painted (see
     "after the first paint" below). */
(function (root) {
  root.className = root.className.replace(/\bno-js\b/, '') + ' js';
  var arriving = false;
  // A refresh always starts at the top: no restored scroll position, and a
  // #section left in the address (the form buttons add #contact) is dropped
  // on reload. Links that point at a section still work on a fresh visit.
  try {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var reload = nav ? nav.type === 'reload' : (performance.navigation && performance.navigation.type === 1);
    if (reload && location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (reload) window.addEventListener('load', function () { window.scrollTo(0, 0); });
    // Arriving with a #section (e.g. "Apply" on the universities page → the
    // home page's form): stay invisible until the page has positioned itself
    // on that section, then fade in (landing.js removes .arriving). Never
    // longer than 1.5s, whatever happens.
    if (!reload && location.hash.length > 1) {
      arriving = true;
      root.className += ' arriving';
      setTimeout(function () { root.className = root.className.replace(/\s*\barriving\b/, ''); }, 1500);
    }
  } catch (e) { /* very old browser: default behaviour */ }

  /* ----------------------------------------- after the first paint
     Dec 2026 (performance): the page's enhancement scripts (GSAP, Lenis,
     landing.js, atlas.js, motion.js, hero.js, analytics.js) are written in
     the HTML as <script type="text/tc-later" data-src="…">, which the browser
     neither fetches nor runs. They are started here, in their written order,
     once the page has painted, so the first paint never waits on them and the
     main thread is free while it happens. They start straight away when the
     visitor arrives at a #section (landing.js positions the page) or touches
     the page, and after 3 s whatever happens (a background tab never paints).
     Every attribute except type/data-src is copied (analytics.js reads its
     data-country etc. from document.currentScript). The page is complete
     without them: everything they do is enhancement. */
  var later = { painted: arriving, parsed: false, done: false };
  function runLater() {
    if (later.done || !later.painted || !later.parsed) return;
    later.done = true;
    var list = document.querySelectorAll('script[type="text/tc-later"]');
    for (var i = 0; i < list.length; i++) {
      var o = list[i], s = document.createElement('script');
      for (var a = 0; a < o.attributes.length; a++) {
        var at = o.attributes[a];
        if (at.name !== 'type' && at.name !== 'data-src') s.setAttribute(at.name, at.value);
      }
      s.async = false;   // keep the written order (gsap → plugins → landing.js → …)
      s.src = o.getAttribute('data-src');
      o.parentNode.replaceChild(s, o);
    }
  }
  function painted() { later.painted = true; runLater(); }
  try {
    var po = new PerformanceObserver(function (l) {
      if (l.getEntriesByName('first-contentful-paint').length) { po.disconnect(); painted(); }
    });
    po.observe({ type: 'paint', buffered: true });
  } catch (e) { later.painted = true; }
  var touch = ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'];
  function touched() { touch.forEach(function (t) { window.removeEventListener(t, touched, true); }); painted(); }
  touch.forEach(function (t) { window.addEventListener(t, touched, { capture: true, passive: true }); });
  function parsed() {
    later.parsed = true; runLater();
    setTimeout(painted, 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parsed); else parsed();

  /* ----------------------------------------- India / UAE office (Dec 2026)
     The header's IND / UAE switch (uk.css .head-call) shows one office's
     number. It is chosen here, before the first paint, so UAE visitors see the
     Dubai number straight away: the visitor's last choice, else the UAE when
     the device clock is on Gulf time. Links marked data-office-wa (WhatsApp)
     follow the choice too; both numbers take calls and WhatsApp. */
  var OFFICE = { 'in': 'https://wa.me/917358364959', ae: 'https://wa.me/971553799068' };
  var office = 'in';
  try { office = localStorage.getItem('tc_office') || ''; } catch (e) { office = ''; }
  if (!OFFICE[office]) {
    var tz = '';
    // Dec 2026 (performance): the time zone name is only looked up on a
    // UTC+4 clock (Dubai and Muscat have no summer time); everywhere else it
    // cannot be Gulf time. The first Intl call costs ~20 ms before the first
    // paint, the offset check ~0.1 ms.
    try { if (new Date().getTimezoneOffset() === -240) tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* old browser */ }
    office = /^Asia\/(Dubai|Muscat)$/.test(tz) ? 'ae' : 'in';
  }
  function setOffice(o, save) {
    if (!OFFICE[o]) return;
    office = o;
    root.setAttribute('data-office', o);
    var btns = document.querySelectorAll('[data-office-btn]'), wa = document.querySelectorAll('[data-office-wa]');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-office-btn') === o ? 'true' : 'false');
    for (var j = 0; j < wa.length; j++) wa[j].href = OFFICE[o];
    if (save) { try { localStorage.setItem('tc_office', o); } catch (e) { /* private mode */ } }
  }
  root.setAttribute('data-office', office);
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-office-btn]');
    if (b) setOffice(b.getAttribute('data-office-btn'), true);
  });
  document.addEventListener('DOMContentLoaded', function () { setOffice(office, false); });
  window.TC_office = function () { return office; };

  // The floating dock (Tutee AI, WhatsApp) stays out of the hero: hidden from
  // the first paint, shown once the visitor reaches the next section
  // (atlas.js keeps this in step with the scroll position).
  root.className += ' in-hero';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  // Motion styles (the hero's start-of-entrance state) must be on before the
  // first paint. motion.js is deferred, so if it set this class itself the
  // hero would paint finished, blink out and then animate back in on every
  // load. Same condition as motion.js; if the hero entrance still hasn't
  // started 1.5s after the deferred scripts had their chance to run
  // (DOMContentLoaded fires after them, even if they failed to load), motion
  // is dropped so nothing stays hidden. Waiting for that rather than a fixed
  // timer stops a slow phone from flipping the hero layout mid-load.
  if ('IntersectionObserver' in window) {
    root.className += ' motion';
    // Dec 2026: the hero entrance (pure CSS: .uk-hero.is-in / .is-settled in
    // uk.css) starts here, on the second frame after the document is parsed,
    // instead of waiting for motion.js behind the other scripts (on a slow
    // phone the headline stayed hidden for several seconds). The second frame,
    // so the hero has been styled once and the CSS transitions run. motion.js
    // sets the same classes; whichever comes first wins.
    var heroIn = function () {
      var hero = document.querySelector('.uk-hero'), go = false;
      if (!hero) return;
      var start = function () {
        if (go) return;
        go = true;
        setTimeout(function () { hero.classList.add('is-in'); }, 30);
        setTimeout(function () { hero.classList.add('is-settled'); }, 2030);
      };
      requestAnimationFrame(function () { requestAnimationFrame(start); });
      setTimeout(start, 1000);   // frames paused (background tab)
    };
    document.addEventListener('DOMContentLoaded', function () {
      heroIn();
      setTimeout(function () {
        var hero = document.querySelector('.uk-hero');
        if (hero && !/\bis-in\b/.test(hero.className)) root.className = root.className.replace(/\s*\bmotion\b/, '');
      }, 1500);
    });
  }
  root.className += ' hero-wait';
  setTimeout(function () { root.className = root.className.replace(/\s*\bhero-wait\b/, ''); }, 600);
})(document.documentElement);
