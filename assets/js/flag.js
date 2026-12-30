/* Runs in <head> before the first paint (tiny and synchronous on purpose).
   - Swaps no-js → js straight away, so JS-only styles apply from the first
     frame instead of flashing in when landing.js arrives.
   - Holds the hero copy (.hero-wait) until its entrance animation starts, so
     on slow connections the text doesn't appear, vanish and animate back in.
     If landing.js takes longer than 0.6 s the copy simply shows, unanimated.
   - Runs the page's enhancement scripts once the page has painted (see
     "after the first paint" below). */
(function (root) {
  root.className = root.className.replace(/\bno-js\b/, '') + ' js uni-start';
  // Phones: the universities list starts with the few rows atlas.js will leave
  // showing (uk.css, .uni-start), not all 24, which were laid out for nothing
  // and then folded away under the visitor. atlas.js takes the class off; if it
  // never comes, the whole list shows.
  setTimeout(function () { root.classList.remove('uni-start'); }, 8000);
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
    // photos just below the hero wait for the same moment (still lazy: only
    // fetched if they are near the screen)
    var pics = document.querySelectorAll('img[data-later-src]');
    for (var n = 0; n < pics.length; n++) {
      var im = pics[n], set = im.getAttribute('data-later-srcset');
      if (set) im.setAttribute('srcset', set);
      im.setAttribute('src', im.getAttribute('data-later-src'));
      im.removeAttribute('data-later-srcset'); im.removeAttribute('data-later-src');
    }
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

  /* ----------------------------------------- India / UAE region (Dec 2026)
     The home page has two versions: /in (uk-india.html: India, and every other
     country) and /uae (uk-uae.html). Netlify picks one by the visitor's country
     (_redirects); each says which it is in <html data-region>. Pages shared by
     both regions (universities.html) have no data-region: they follow the
     version named in the link that opened them (?region=in|ae, added by
     landing.js), else the version last seen, else the UAE when the device clock
     is on UAE time, show that office's details (data-only="in|ae", uk/landing
     CSS) and link back to that home page. */
  var region = root.getAttribute('data-region') || '', shared = !region, KEY = 'tc_region';
  if (shared) {
    var asked = (/[?&]region=(in|ae)(?:&|$)/.exec(location.search) || [])[1] || '';
    try {
      if (asked) localStorage.setItem(KEY, asked);
      region = asked || localStorage.getItem(KEY) || '';
    } catch (e) { region = asked; }
    if (region !== 'in' && region !== 'ae') {
      var tz = '';
      // the time zone name is only looked up on a UTC+4 clock: the first Intl
      // call costs ~20 ms before the first paint, the offset check ~0.1 ms
      try { if (new Date().getTimezoneOffset() === -240) tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* old browser */ }
      region = tz === 'Asia/Dubai' ? 'ae' : 'in';
    }
    root.setAttribute('data-region', region);
  } else {
    try { localStorage.setItem(KEY, region); } catch (e) { /* private mode */ }
  }
  // Opened from a folder, or through a basic local server, /in and /uae do not exist: links go to the files.
  var FILES = { '/': './index.html', './': './index.html', '/in': './uk-india.html', '/uae': './uk-uae.html' };
  var onDisk = !/^https?:$/.test(location.protocol) || /^(localhost|\[::1\]|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(location.hostname);
  var home = region === 'ae' ? '/uae' : '/in';
  if (onDisk) home = FILES[home];
  window.TC_region = function () { return region; };
  window.TC_home = home;
  if (onDisk) {
    var toFile = function (l) {
      var m = /^([^?#]*)([?#].*)?$/.exec(l.getAttribute('href') || '');
      if (FILES[m[1]]) l.setAttribute('href', FILES[m[1]] + (m[2] || ''));
    };
    document.addEventListener('DOMContentLoaded', function () { [].slice.call(document.querySelectorAll('a[href^="./"], a[href^="/"]')).forEach(toFile); });
    ['click', 'auxclick', 'contextmenu'].forEach(function (t) {
      document.addEventListener(t, function (e) { var l = e.target.closest && e.target.closest('a[href]'); if (l) toFile(l); }, true);
    });
  }
  // The visitor's country picks the page (_redirects). The "See our UAE / India
  // page" links in the menu and footer override it for two hours: Netlify reads
  // the nf_country cookie before its own country lookup.
  function pick(e) {
    var l = e.target && e.target.closest && e.target.closest('[data-region-link]');
    if (!l) return;
    document.cookie = 'nf_country=' + (l.getAttribute('data-region-link') === 'ae' ? 'AE' : 'IN') + ';path=/;max-age=7200;SameSite=Lax';
  }
  document.addEventListener('click', pick, true);
  document.addEventListener('auxclick', pick, true);
  // the old header switch stored a choice for six months: forget it, once
  try {
    if (!localStorage.getItem('tc_geo')) {
      localStorage.setItem('tc_geo', '1');
      document.cookie = 'nf_country=;path=/;max-age=0;SameSite=Lax';
    }
  } catch (e) { /* private mode */ }
  if (shared) document.addEventListener('DOMContentLoaded', function () {
    // (Netlify rewrites "./index.html#faq" to "/#faq" when it publishes, so both forms are matched)
    var back = document.querySelectorAll('a[href^="./index.html"], a[href="/"], a[href^="/#"], a[href="./"]');
    for (var i = 0; i < back.length; i++) back[i].setAttribute('href', back[i].getAttribute('href').replace(/^(\.\/index\.html|\.?\/)/, home));
    if (region !== 'ae') return;
    // call and WhatsApp buttons that are not marked for one region (header, dock)
    var talk = document.querySelectorAll('a[href*="917358364959"]');
    for (i = 0; i < talk.length; i++) {
      var a = talk[i];
      if (a.closest('[data-only]')) continue;
      a.setAttribute('href', a.getAttribute('href').replace('917358364959', '971502088099'));
      var name = a.getAttribute('aria-label');
      if (name) a.setAttribute('aria-label', name.replace('Chennai office', 'UAE team').replace('+91 73583 64959', '+971 50 208 8099'));
      var w = document.createTreeWalker(a, 4), t;
      while ((t = w.nextNode())) if (t.data.indexOf('+91 73583 64959') > -1) t.data = t.data.replace('+91 73583 64959', '+971 50 208 8099');
    }
  });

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
    // also sets .is-in; whichever comes first wins.
    var heroIn = function () {
      var hero = document.querySelector('.uk-hero'), go = false;
      if (!hero) return;
      var start = function () {
        if (go) return;
        go = true;
        setTimeout(function () { hero.classList.add('is-in'); }, 30);
        // The photo's slow drift starts when its 2.8 s settle has ended, not on
        // a timer: a busy phone starts the settle up to 1.5 s late, and an
        // animation that begins while a transition still runs on the same
        // property is never handed to the GPU. It then redrew the page on every
        // frame for as long as the hero was on screen. (The 0.4 s gap matters:
        // started in the very frame the settle ends, it is refused as well.)
        var settle = function () { hero.classList.add('is-settled'); };
        hero.addEventListener('transitionend', function (e) {
          if (e.propertyName === 'transform' && e.target.classList.contains('uk-hero-frame')) setTimeout(settle, 400);
        });
        setTimeout(settle, 9000);   // the event never came (e.g. a background tab)
      };
      requestAnimationFrame(function () { requestAnimationFrame(start); });
      setTimeout(start, 1000);   // frames paused (background tab)
    };
    // begin as soon as all of the hero is there: on a slow connection the rest
    // of the page is still arriving. At the latest when it has been parsed.
    var begun = false;
    var begin = function () { if (!begun) { begun = true; heroIn(); } };
    (function look() {
      if (begun) return;
      var hero = document.querySelector('.uk-hero');
      if (hero && hero.nextElementSibling) begin(); else requestAnimationFrame(look);
    })();
    document.addEventListener('DOMContentLoaded', function () {
      begin();
      setTimeout(function () {
        var hero = document.querySelector('.uk-hero');
        if (hero && !/\bis-in\b/.test(hero.className)) root.className = root.className.replace(/\s*\bmotion\b/, '');
      }, 1500);
    });
  }
  root.className += ' hero-wait';
  setTimeout(function () { root.className = root.className.replace(/\s*\bhero-wait\b/, ''); }, 600);
})(document.documentElement);
