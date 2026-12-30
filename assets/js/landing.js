/* =====================================================================
 * Tutee Connect — UK landing page.
 *
 * Motion: GSAP 3.15 (+ ScrollTrigger, SplitText, DrawSVG, MotionPath, Flip)
 * and Lenis 1.3 smooth scrolling, all vendored in /assets/vendor (CSP is
 * `script-src 'self'`). Effects marked "after React Bits <Name>" are vanilla
 * re-implementations of those React Bits components' ideas.
 *
 * Device strategy
 *   - The CSS describes every section's final state. Animations only run
 *     "from" something else, so missing JS / reduced motion = complete page.
 *   - gsap.matchMedia splits work by capability:
 *       big    (≥1024 wide AND ≥600 tall): pinned zoom + horizontal services
 *       small  (everything else): no pinning, lighter reveals, native swipe
 *       motion (no reduced-motion preference): anything that moves at all
 *   - Lenis smooths wheel scrolling only; touch keeps native momentum.
 *   - Every <select> is upgraded to a custom listbox (initDropdowns).
 *
 * Lead flow: the hero boarding pass (level / intake / funding), map
 * shortlist and the CTA used are carried into the two-step form and POSTed
 * to /api/enquiry with the enquiry.
 * ===================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = window.gsap;
  var hasGsap = !!(G && window.ScrollTrigger);
  var ENQUIRY_ENDPOINT = '/api/enquiry';
  var ctx = { study_level: '', intake: '', funding: '', shortlist: [] };
  var lenis = null;
  /* The shortlist is kept in this browser (localStorage, as on the Finland
     site), so the home page, universities.html and a second tab opened from
     "+ Add universities" all show the same list. See setShort(). */
  var SL_KEY = 'tc_uk_shortlist';
  try {
    var slSaved = JSON.parse(localStorage.getItem(SL_KEY) || '[]');
    if (Array.isArray(slSaved)) slSaved.forEach(function (u) { if (u && typeof u === 'string' && ctx.shortlist.indexOf(u) === -1) ctx.shortlist.push(u); });
  } catch (e) { /* storage unavailable */ }
  function saveShortlist() { try { localStorage.setItem(SL_KEY, JSON.stringify(ctx.shortlist)); } catch (e) { /* private mode */ } }

  // India or UAE version of the page (flag.js, <html data-region>): the office,
  // the home page to go back to, and the wording that differs by region
  var UAE = !!window.TC_region && window.TC_region() === 'ae', HOME = window.TC_home || './index.html';
  function enquiryPage() { try { return location.host + location.pathname; } catch (e) { return ''; } }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  // The home page starts this script after its first paint (flag.js), which
  // can be after the window's load event: then fn runs straight away.
  function onLoad(fn) { if (document.readyState === 'complete') setTimeout(fn, 0); else window.addEventListener('load', fn, { once: true }); }
  // Dec 2026 (performance): near(el, fn) returns a runner that calls fn
  // straight away unless el's section is more than a screen away, and
  // otherwise as soon as the browser starts rendering that section again (a
  // little before it scrolls into view; the review stage below waits for the
  // same event). Off-screen sections are skipped by content-visibility
  // (uk.css); measuring inside one made the browser lay that whole section
  // out first, at start-up and on every resize (phones fire those as the
  // address bar slides away). Only the section's own box is measured here,
  // which never needs the skipped content. Same rule as tcNear in atlas.js.
  function near(el, fn) {
    var waiting = false, host = el && el.closest && el.closest('main > section, .site-footer');
    function far() {
      if (!host || !('oncontentvisibilityautostatechange' in host) || !window.CSS || !CSS.supports('content-visibility', 'auto')) return false;
      var r = host.getBoundingClientRect(), h = window.innerHeight;
      if (r.bottom >= -h && r.top <= 2 * h) return false;
      // (only a section that is actually skipped counts; checked once per section)
      if (host._tcCv === undefined) host._tcCv = getComputedStyle(host).contentVisibility === 'auto';
      return host._tcCv;
    }
    return function () {
      if (!far()) { fn(); return; }
      if (waiting) return;
      waiting = true;
      host.addEventListener('contentvisibilityautostatechange', function on(e) {
        if (e.skipped) return;
        host.removeEventListener('contentvisibilityautostatechange', on);
        waiting = false; fn();
      });
    };
  }

  if (hasGsap) {
    ['ScrollTrigger', 'SplitText', 'DrawSVGPlugin', 'MotionPathPlugin', 'Flip'].forEach(function (n) { if (window[n]) G.registerPlugin(window[n]); });
    root.classList.add('gsap-on');
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* ================================================================= *
   * Smooth scroll (Lenis) wired into GSAP's ticker.
   * ================================================================= */
  function initLenis() {
    if (!hasGsap || !window.Lenis || reduce) return;
    // touch devices already scroll natively (Lenis only smooths the wheel), and
    // its native-scroll listener re-measures layout on every scroll: skip it there
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    // Low-end computers (4 or fewer CPU threads, or 4 GB of memory or less)
    // keep the browser's own scrolling: it runs off the main thread, so it
    // stays at the display's frame rate even when the page is busy, where a
    // JavaScript smooth scroll has to win every frame on the main thread.
    var cores = navigator.hardwareConcurrency || 8, mem = navigator.deviceMemory || 8;
    if (cores <= 4 || mem <= 4) return;
    lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    // Scroll handlers elsewhere (motion.js, hero.js, atlas.js) read the scroll
    // position from here: reading window.pageYOffset inside a scroll handler
    // makes the browser finish pending style work on the spot, every frame.
    window.__tcLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    // pinned sections change the page height after load; Lenis must re-measure or it
    // clamps scrolling to the old length (jumps to #contact landed ~2,000px short)
    ScrollTrigger.addEventListener('refresh', function () { if (lenis && lenis.resize) lenis.resize(); });
    // Lenis only needs frames while it is moving the page. Driven all the time,
    // it kept the main thread drawing every frame of a still page. So it is
    // woken by its own scrollTo (the wheel goes through that too) and rests
    // again half a second after the page has stopped.
    var running = false, still = 0, first = false;
    function tick(t) {
      if (first) { first = false; lenis.time = t * 1000 - 16.7; }   // no jump after a rest
      lenis.raf(t * 1000);
      if (lenis.isScrolling) still = 0;
      else if (++still > 30) { running = false; G.ticker.remove(tick); }
    }
    function wake() { still = 0; if (running) return; running = first = true; G.ticker.add(tick); }
    var go = lenis.scrollTo;
    lenis.scrollTo = function () { wake(); return go.apply(lenis, arguments); };
    wake();
    G.ticker.lagSmoothing(0);
  }
  function scrollToEl(el, offset) {
    if (!el) return;
    var off = offset === undefined ? -70 : offset;
    if (lenis && lenis.resize) lenis.resize();
    var target = el.getBoundingClientRect().top + window.pageYOffset + off;
    var dist = target - window.pageYOffset, vh = window.innerHeight;
    // A smooth scroll all the way. Long trips (e.g. a "free consultation"
    // button to the form) get a little more time (up to ~2s) and an
    // ease-in-out curve, so the page accelerates away and settles gently;
    // Lenis has just re-measured the page, so it lands exactly on target.
    var far = Math.abs(dist) / vh;
    var dur = far > 2.5 ? Math.min(2.2, 1.2 + far * 0.08) : 1.2;
    function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    var opts = { offset: off, duration: dur, force: true };
    if (far > 2.5) opts.easing = easeInOut;
    // sections revealed on the way can nudge the layout; settle onto the
    // target's final position with a short glide at the end
    opts.onComplete = function () {
      if (lenis) lenis.resize();
      // Lenis also honours scroll-padding-top (the fixed header allowance)
      var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      var miss = el.getBoundingClientRect().top - (pad - off);
      if (Math.abs(miss) > 4 && lenis) lenis.scrollTo(el, { offset: off, duration: 0.45, force: true });
    };
    if (lenis) lenis.scrollTo(el, opts);
    else {
      var go = function () { el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };
      // The browser glides to where el was when it set off. A section that gets
      // its real height on the way (content-visibility) moves el, and the page
      // came to rest short of the form, or past it; so did putting the cursor in
      // the form's first field half-way. So once the page stands still it goes
      // on to where el is now, unless the visitor has taken over meanwhile.
      var want = (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
      var there = function (y) { return Math.abs(el.getBoundingClientRect().top - want) <= 2 || y + window.innerHeight >= root.scrollHeight - 2; };
      var from = window.pageYOffset, was = -1, tries = 0, t0 = Date.now(), own = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
      var iv = setInterval(function () {
        var y = window.pageYOffset, still = y === was;
        was = y;
        if (!still || (y === from && Date.now() - t0 < 2500)) return;   // on its way, or not off yet
        if (there(y) || ++tries > 4) end(); else go();
      }, 200);
      var end = function () { clearInterval(iv); own.forEach(function (ev) { window.removeEventListener(ev, end, true); }); };
      own.forEach(function (ev) { window.addEventListener(ev, end, { capture: true, passive: true }); });
      go();
    }
  }
  function lockScroll(on) {
    document.body.classList.toggle('is-locked', on);
    if (lenis) { if (on) lenis.stop(); else lenis.start(); }
  }

  /* In-page anchors go through Lenis so the motion stays consistent. */
  function initAnchors() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.hasAttribute('data-goto')) return;
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = $(id);
      if (!target) return;
      e.preventDefault();
      scrollToEl(target, id === '#home' ? 0 : -70);
      try { history.replaceState(null, '', id); } catch (x) { /* file:// */ }
    });
  }

  /* ================================================================= *
   * Hero entrance — no loader: content is readable immediately and the
   * motion layers on top of it.
   * ================================================================= */
  function heroEntrance() {
    var hero = $('.hero');
    if (!hero) return;
    // flag.js holds the hero copy (.hero-wait) until now. If it already let
    // go (slow connection) the copy is on screen: don't hide it to re-animate.
    var held = root.classList.contains('hero-wait');
    if (!hasGsap || reduce || !held) { root.classList.remove('hero-wait'); hero.classList.add('is-ready'); return; }
    // Tight on purpose: every piece of the hero is readable within ~0.6 s.
    // Gentle on purpose: soft easing and a calm stagger (the earlier quick
    // version read as abrupt). The headline is readable within ~1s.
    var tl = G.timeline({ defaults: { ease: 'power3.out' }, delay: 0.05, onStart: function () { hero.classList.add('is-ready'); } });
    var phone = window.innerWidth <= 760;
    var titles = $$('[data-hero-title]');
    if (titles.length && window.SplitText) {
      // words rise out of their masks
      var words = [];
      titles.forEach(function (t) { words = words.concat(SplitText.create(t, { type: 'words', mask: 'words', aria: 'auto' }).words); });
      tl.from(words, { yPercent: 110, opacity: 0, duration: 1.3, stagger: 0.07, ease: 'power4.out' }, 0.1);
    }
    // front card first, so the main photo lands earliest
    tl.from('.dc', { y: 70, rotate: 0, opacity: 0, duration: 1.4, stagger: { each: 0.12, from: 'start' }, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.2);
    tl.from('[data-hero-in]', { y: 16, opacity: 0, duration: 1.2, stagger: 0.12 }, 0.45);
    var sub = $('[data-blur-in]');
    if (sub && window.SplitText) {
      // after React Bits BlurText
      var s2 = SplitText.create(sub, { type: 'words', aria: 'auto' });
      // the blur filter is costly per word on phones, so they get a plain fade
      tl.from(s2.words, phone ? { opacity: 0, y: 8, duration: 0.9, stagger: 0.015, ease: 'power2.out' } : { filter: 'blur(6px)', opacity: 0, y: 8, duration: 1, stagger: 0.015, ease: 'power2.out', clearProps: 'filter' }, 0.6);
    }
    var img = $('[data-hero-img]');
    if (img) tl.from(img, { scale: 1.08, opacity: 0, duration: 1.8, ease: 'power2.out' }, 0);
    // every from-state above is already applied, so the copy can show now
    root.classList.remove('hero-wait');
  }

  /* ================================================================= *
   * Hero tour: HD photos of the four nations crossfade behind the
   * welcome. The tour list's progress bar is a CSS animation, so its
   * animationend advances the slide; that also means it pauses for free
   * while the hero is off screen (.is-off) or hovered. Each next photo's
   * srcset is filled in just before it is shown, so only one loads up front.
   * ================================================================= */
  function initTour() {
    var hero = $('[data-tour]');
    if (!hero) return;
    var cards = $$('.dc', hero), bgs = $$('.hero-bg img', hero), items = $$('.hero-tour-list li', hero), tour = $('.hero-tour', hero);
    var credit = $('[data-hero-credit]', hero), tpl = $('template[data-credits]', hero);
    var credits = tpl ? tpl.innerHTML.split('|') : [], n = cards.length, i = 0;
    // Only the first backdrop ships with a src; the others carry data-srcset
    // so the first paint decodes one full-screen photo, not four.
    function hydrate(im) {
      if (!im || !im.hasAttribute('data-srcset')) return;
      im.srcset = im.getAttribute('data-srcset'); im.src = im.getAttribute('data-src');
      im.removeAttribute('data-srcset'); im.removeAttribute('data-src');
    }
    // once the page is idle, fetch the next photo so it is decoded before its turn
    function warmNext() { idle(function () { hydrate(bgs[(i + 1) % n]); }); }
    if (document.readyState === 'complete') warmNext(); else window.addEventListener('load', warmNext, { once: true });
    function show(k) {
      k = (k + n) % n;
      if (k === i) return;
      // the old front card swings out to the left, then settles at the back.
      // Each card keeps its own timer: with one shared timer, a quick second
      // change cancelled the first card's cleanup and left it stuck
      // half-transparent on top of the deck.
      var leaving = cards[i];
      clearTimeout(leaving._t);
      leaving.style.transition = ''; leaving.style.translate = '';
      leaving.classList.add('is-leaving');
      leaving._t = setTimeout(function () { leaving.classList.remove('is-leaving'); }, 520);
      i = k;
      // swiping straight back: the incoming card may still be mid-exit
      clearTimeout(cards[i]._t); cards[i].classList.remove('is-leaving');
      cards.forEach(function (c, j) { c.setAttribute('data-d', (j - i + n) % n); });
      hydrate(bgs[i]);
      bgs.forEach(function (im, j) { im.classList.toggle('is-active', j === i); });
      warmNext();
      items.forEach(function (li, j) { li.classList.toggle('is-active', j === i); });
      if (credit && credits[i]) credit.textContent = credits[i];
    }
    items.forEach(function (li, j) {
      $('button', li).addEventListener('click', function () { show(j); });
      $('.ht-bar', li).addEventListener('animationend', function () { if (j === i) show(i + 1); });
    });
    // clicking a card behind the front one brings it forward
    // clicking a card: the front one advances to the next city, one behind
    // it comes forward (ignored straight after a swipe). The card that just
    // left still sits on top for ~0.5s while it tucks away, so a quick second
    // click lands on it: treat that as "next" too, not "bring this one back".
    cards.forEach(function (c, j) { c.addEventListener('click', function () {
      if (Date.now() - swiped > 400) show(j === i || c.classList.contains('is-leaving') ? i + 1 : j);
    }); });
    var visual = $('.hero-visual', hero);
    // touch: swipe the deck (left = next, right = previous). The front card
    // follows the finger via `translate`, which stacks with its rotation.
    // Vertical drags are left to the page scroll (touch-action: pan-y).
    var sx = 0, sy = 0, dx = 0, axis = '', front = null, swiped = 0;
    visual.addEventListener('touchstart', function (e) {
      var t = e.touches[0]; sx = t.clientX; sy = t.clientY; dx = 0; axis = ''; front = cards[i];
    }, { passive: true });
    visual.addEventListener('touchmove', function (e) {
      var t = e.touches[0], mx = t.clientX - sx, my = t.clientY - sy;
      if (!axis && (Math.abs(mx) > 8 || Math.abs(my) > 8)) axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
      if (axis !== 'x') return;
      dx = mx;
      tour.classList.add('is-paused');
      if (!reduce) { front.style.transition = 'none'; front.style.translate = dx * 0.6 + 'px 0'; }
    }, { passive: true });
    function endSwipe() {
      if (axis === 'x') {
        front.style.transition = ''; front.style.translate = '';
        tour.classList.remove('is-paused');
        if (Math.abs(dx) > 45) { swiped = Date.now(); show(dx < 0 ? i + 1 : i - 1); }
      }
      axis = '';
    }
    visual.addEventListener('touchend', endSwipe);
    visual.addEventListener('touchcancel', endSwipe);
    visual.addEventListener('pointerenter', function () { tour.classList.add('is-paused'); });
    visual.addEventListener('pointerleave', function () { tour.classList.remove('is-paused'); });
    // reduced motion: no autoplay (the bars never run), clicks still work
    if (reduce) $$('.ht-bar', hero).forEach(function (b) { b.style.animation = 'none'; });
  }


  /* after React Bits RotatingText */
  function initRotator() {
    var el = $('[data-rotator]');
    if (!el) return;
    var words = el.getAttribute('data-words').split(','), i = 0, word = $('.rotator-word', el);
    if (!hasGsap || reduce) return;
    var timer = null;
    function next() {
      i = (i + 1) % words.length;
      G.to(word, { yPercent: -110, opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: function () {
        word.textContent = words[i];
        G.fromTo(word, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.6)' });
      } });
    }
    ScrollTrigger.create({
      trigger: '#home', start: 'top bottom', end: 'bottom top',
      onToggle: function (s) { clearInterval(timer); if (s.isActive) timer = setInterval(next, 2400); }
    });
  }

  /* ================================================================= *
   * Pointer niceties (fine pointers only): cursor, magnet, tilt, spotlight.
   * ================================================================= */
  function initPointer() {
    $$('[data-spot]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    // the custom cursor only exists on pages that include its markup
    if (!fine || reduce || !hasGsap || !$('[data-cursor]')) return;
    root.classList.add('has-cursor');
    var heroImg = $('[data-hero-img]');
    if (heroImg) {
      var hx = G.quickTo(heroImg, 'x', { duration: 1, ease: 'power3' }), hy = G.quickTo(heroImg, 'y', { duration: 1, ease: 'power3' });
      // the deck tilts toward the pointer in 3D; the backdrop drifts the other way
      var deck = $('[data-deck]'), drx = deck && G.quickTo(deck, 'rotationX', { duration: 1, ease: 'power3' }), dry = deck && G.quickTo(deck, 'rotationY', { duration: 1, ease: 'power3' });
      $('.hero').addEventListener('pointermove', function (e) {
        var px = e.clientX / innerWidth - 0.5, py = e.clientY / innerHeight - 0.5;
        hx(px * -24); hy(py * -16);
        if (deck) { dry(px * 14); drx(py * -10); }
      });
    }
    var dot = $('.cursor-dot'), ring = $('.cursor-ring'), cur = $('[data-cursor]');
    // set directly on every pointer event (no easing), so it never trails the mouse
    var dx = G.quickSetter(dot, 'x', 'px'), dy = G.quickSetter(dot, 'y', 'px');
    var rx = G.quickSetter(ring, 'x', 'px'), ry = G.quickSetter(ring, 'y', 'px');
    function follow(e) { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }
    window.addEventListener('onpointerrawupdate' in window ? 'pointerrawupdate' : 'pointermove', follow, { passive: true });
    document.addEventListener('pointerover', function (e) {
      cur.classList.toggle('is-hover', !!e.target.closest('a, button, .pin, .dd-opt, .gp, input, textarea, [data-tilt]'));
    });

    // after React Bits Magnet
    $$('[data-magnet]').forEach(function (el) {
      var mx = G.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), my = G.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * 0.3); my((e.clientY - r.top - r.height / 2) * 0.4);
      });
      el.addEventListener('pointerleave', function () { mx(0); my(0); });
    });

    // after React Bits TiltedCard
    $$('[data-tilt]').forEach(function (el) {
      var tx = G.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' }), ty = G.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
      var sc = G.quickTo(el, 'scale', { duration: 0.6, ease: 'power3' });
      G.set(el, { transformPerspective: 900 });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        tx(((e.clientX - r.left) / r.width - 0.5) * 16);
        ty(-((e.clientY - r.top) / r.height - 0.5) * 12);
        sc(1.03);
      });
      el.addEventListener('pointerleave', function () { tx(0); ty(0); sc(1); });
    });
  }

  /* after React Bits ClickSpark — lines burst from every click */
  function initSparks() {
    var cv = $('[data-sparks]');
    if (!cv || reduce) return;
    var c = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), sparks = [], raf = 0;
    function size() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); window.addEventListener('resize', size);
    function draw(now) {
      c.clearRect(0, 0, innerWidth, innerHeight);
      sparks = sparks.filter(function (s) {
        var p = (now - s.t) / 420;
        if (p >= 1) return false;
        var e = 1 - Math.pow(1 - p, 3), d = 6 + e * 26, len = 10 * (1 - e);
        c.strokeStyle = s.col; c.lineWidth = 2; c.globalAlpha = 1 - p;
        c.beginPath();
        c.moveTo(s.x + Math.cos(s.a) * d, s.y + Math.sin(s.a) * d);
        c.lineTo(s.x + Math.cos(s.a) * (d + len), s.y + Math.sin(s.a) * (d + len));
        c.stroke();
        return true;
      });
      c.globalAlpha = 1;
      raf = sparks.length ? requestAnimationFrame(draw) : 0;
    }
    document.addEventListener('pointerdown', function (e) {
      var now = performance.now();
      for (var i = 0; i < 8; i++) sparks.push({ x: e.clientX, y: e.clientY, a: (Math.PI * 2 * i) / 8, t: now, col: i % 2 ? '#f5a524' : '#b8312a' });
      if (!raf) raf = requestAnimationFrame(draw);
    }, { passive: true });
  }

  /* ================================================================= *
   * Chrome: header, progress, nav highlight, to-top, mobile CTA, menu.
   * ================================================================= */
  function initChrome() {
    var header = $('[data-header]'), bar = $('[data-progress]'), ring = $('[data-to-top-bar]'), toTop = $('[data-to-top]'), mcta = $('[data-mobile-cta]');
    var contact = $('#contact'), vh = window.innerHeight, max = 1, contactOn = false;
    // measured only on resize / refresh, never inside the scroll handler
    // the logo keeps its glass over the hero until half of the hero has scrolled past
    var heroEl = document.querySelector('.uk-hero'), solidAt = 40;
    function measure() { vh = window.innerHeight; max = Math.max(1, document.documentElement.scrollHeight - vh); solidAt = heroEl ? Math.max(40, heroEl.offsetHeight / 2) : 40; }
    function update() {
      var y = lenis ? lenis.animatedScroll : window.pageYOffset, p = Math.min(1, y / max);
      header.classList.toggle('is-solid', y > solidAt);
      if (bar) bar.style.transform = 'scaleX(' + p + ')';
      if (ring) ring.style.strokeDashoffset = 132 - 132 * p;
      if (toTop) toTop.classList.toggle('is-on', y > vh);
      if (mcta) mcta.classList.toggle('is-on', y > vh * 0.8 && !contactOn);
    }
    if (contact && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { contactOn = es[0].isIntersecting; update(); }, { rootMargin: '0px 0px -15% 0px' }).observe(contact);
    if (lenis) lenis.on('scroll', update); else window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', function () { measure(); update(); });
    onLoad(measure);
    if (hasGsap) ScrollTrigger.addEventListener('refresh', measure);
    measure(); update();
    if (toTop) toTop.addEventListener('click', function () { if (lenis) lenis.scrollTo(0, { duration: 1.6 }); else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

    var nav = $$('[data-nav]');
    var map = { welcome: '', home: '', worries: 'why-uk', scholarships: 'universities', 'uk-news': 'journey', 'financial-aid': 'universities', contact: '' };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var id = e.target.id in map ? map[e.target.id] : e.target.id;
          nav.forEach(function (a) { a.classList.toggle('is-here', a.getAttribute('data-nav') === id); });
          // the mobile menu marks the section you're reading too
          var mid = { worries: 'why-uk', 'uk-news': 'journey', 'financial-aid': 'scholarships', home: '', welcome: '' }[e.target.id];
          if (mid === undefined) mid = e.target.id;
          $$('[data-menu-link]').forEach(function (a) { a.classList.toggle('is-here', !!mid && a.getAttribute('href') === '#' + mid); });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      $$('[data-section]').forEach(function (s) { io.observe(s); });
    }
  }

  function initMenu() {
    var menu = $('[data-menu]'), open = $('[data-menu-open]');
    if (!menu || !open) return;
    function set(on) {
      menu.classList.toggle('is-open', on);
      menu.setAttribute('aria-hidden', on ? 'false' : 'true');
      open.setAttribute('aria-expanded', on ? 'true' : 'false');
      lockScroll(on);
      if (on) setTimeout(function () { $('[data-menu-close]', menu).focus(); }, 300); else open.focus({ preventScroll: true });
    }
    open.addEventListener('click', function () { set(true); });
    $('[data-menu-close]', menu).addEventListener('click', function () { set(false); });
    $$('[data-menu-link]', menu).forEach(function (a) { a.addEventListener('click', function () { set(false); }, true); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) set(false); });
  }

  /* ================================================================= *
   * Scroll choreography (gsap.matchMedia so it adapts per device).
   * ================================================================= */
  /* What we do (desktop): Back / Skip let visitors leave the pinned
     sideways section without scrolling through all nine cards. svcPin is
     the pinning tween, set (and cleared) by initScrollFx. */
  var svcPin = null;
  function initServiceSkip() {
    var sec = $('[data-services]');
    if (!sec) return;
    function st() { return svcPin && svcPin.scrollTrigger; }
    // a quick ease-in-out glide (the cards fast-forward past) rather than a cut
    function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function go(y) {
      if (lenis) { lenis.resize(); lenis.scrollTo(y, { duration: reduce ? 0 : 1.3, easing: ease, force: true, lock: true }); }
      else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
    $('[data-svc-back]', sec).addEventListener('click', function () {
      var t = st();
      go(t ? Math.max(0, t.start - window.innerHeight * 0.85) : sec.getBoundingClientRect().top + window.pageYOffset - window.innerHeight * 0.85);
    });
    $('[data-svc-next]', sec).addEventListener('click', function () {
      // the section after the pin (its spacer when pinned)
      var box = sec.parentElement && sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec;
      var next = box.nextElementSibling;
      while (next && !next.offsetHeight) next = next.nextElementSibling;
      var t = st();
      go(next ? next.getBoundingClientRect().top + window.pageYOffset - 70 : (t ? t.end + 1 : 0));
    });
  }
  function initScrollFx() {
    if (!hasGsap) return;
    var mm = G.matchMedia();
    mm.add({
      big: '(min-width: 1024px) and (min-height: 600px)',
      motion: '(prefers-reduced-motion: no-preference)'
    }, function (c) {
      var big = c.conditions.big, motion = c.conditions.motion, alive = true;
      // Phones scroll fast through tall stacked sections: reveals start as soon
      // as an element enters, travel less and finish quicker, so nothing sits
      // as an empty gap on screen waiting for its turn.
      var phone = window.innerWidth <= 760, IN = phone ? 'top 98%' : 'top 85%';
      if (!motion) return;
      function later(fn) { idle(function () { if (alive) c.add(fn); }); }

      /* Section headlines: lines rise out of masks. */
      if (window.SplitText) {
        $$('[data-split]').forEach(function (h) {
          later(function () { SplitText.create(h, {
            type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true, aria: 'auto',
            onSplit: function (self) {
              return G.from(self.lines, { yPercent: 105, duration: 1.1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: h, start: IN, once: true } });
            }
          }); });
        });
      }

      /* The two pinned sections first and in page order: they add scroll
         length, so every other trigger's position depends on them. */
      /* Welcome: the photo grows from a framed card to full bleed. */
      var welcome = $('[data-welcome]');
      if (welcome) {
        var frame = $('[data-welcome-frame]', welcome), img = $('img', frame), copy = $('[data-welcome-copy]', welcome);
        if (big) {
          var wt = G.timeline({ scrollTrigger: { trigger: welcome, start: 'top top', end: '+=75%', pin: true, scrub: 1, anticipatePin: 1 } });
          wt.fromTo(frame, { clipPath: 'inset(16% 28% 16% 28% round 36px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', duration: 1 })
            .fromTo(img, { scale: 1.35 }, { scale: 1, ease: 'none', duration: 1 }, 0)
            .from(copy.children, { y: 80, opacity: 0, stagger: 0.12, duration: 0.5, ease: 'power2.out' }, 0.55);
        } else {
          G.from(copy.children, { y: phone ? 20 : 40, opacity: 0, stagger: phone ? 0.08 : 0.12, duration: phone ? 0.6 : 0.9, ease: 'expo.out', scrollTrigger: { trigger: welcome, start: phone ? 'top 90%' : 'top 70%', once: true } });
          G.fromTo(img, { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: welcome, start: 'top bottom', end: 'bottom top', scrub: true } });
        }
      }

      /* Services: horizontal track pinned on big screens. */
      var svcSec = $('[data-services]'), track = $('[data-services-track]'), sbar = $('[data-services-bar]');
      if (svcSec && big) {
        svcSec.classList.add('is-hpin');
        var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
        svcPin = G.to(track, {
          x: function () { return -dist(); }, ease: 'none',
          scrollTrigger: {
            trigger: svcSec, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
            onUpdate: function (s) { if (sbar) sbar.style.transform = 'scaleX(' + s.progress + ')'; }
          }
        });
        G.from($$('.svc', track), { y: 120, rotation: 4, opacity: 0, stagger: 0.06, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: svcSec, start: 'top 75%', once: true } });
      } else if (svcSec) {
        var rail = $('[data-services-rail]');
        rail.addEventListener('scroll', function () {
          var m = rail.scrollWidth - rail.clientWidth;
          if (sbar) sbar.style.transform = 'scaleX(' + (m > 0 ? rail.scrollLeft / m : 0) + ')';
        }, { passive: true });
      }

      /* Everything else is set up in small pieces between frames (setting it
         all up at once blocked the main thread for ~150 ms), then one refresh
         puts every trigger in its final place. */
      later(function () {
        /* Generic staggered rise. */
        ScrollTrigger.batch('[data-rise]', {
          start: phone ? 'top 100%' : 'top 88%', once: true,
          onEnter: function (els) { G.from(els, { y: phone ? 18 : 50, opacity: 0, duration: phone ? 0.6 : 1, stagger: phone ? 0.05 : 0.1, ease: 'expo.out' }); }
        });
      });

      later(function () {
        /* Counters (after React Bits CountUp). */
        $$('[data-count]').forEach(function (el) {
          var end = +el.getAttribute('data-count'), o = { v: 0 }, shown = -1;
          // text changes cost a layout, so only write when the number actually changes
          function count() { G.to(o, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: function () { var n = Math.round(o.v); if (n !== shown) { shown = n; el.textContent = n; } } }); }
          // An observer with the same start line (90% down the screen), not a
          // ScrollTrigger: these were the only ones left on the page, and kept
          // its per-frame loop running (see rest() below).
          if (!('IntersectionObserver' in window)) return;
          var cio = new IntersectionObserver(function (es) {
            if (!es[es.length - 1].isIntersecting) return;
            cio.disconnect(); if (alive) count();
          }, { rootMargin: '0px 0px -10% 0px' });
          cio.observe(el);
        });
      });

      later(function () {
        /* Journey: the spine fills as you scroll, the plane rides its tip, and
           each step lights up and slides in from its side. */
        var spine = $('[data-spine]');
        if (spine) {
          var fill = $('[data-spine-fill]', spine), plane = $('[data-spine-plane]', spine), line = $('.spine', spine), lineH = line.offsetHeight;
          G.fromTo(fill, { scaleY: 0 }, {
            scaleY: 1, ease: 'none',
            // the plane follows the (smoothed) fill itself, so it sits exactly on its tip
            onUpdate: function () { if (plane) G.set(plane, { y: this.progress() * lineH }); },
            scrollTrigger: {
              trigger: spine, start: 'top 60%', end: 'bottom 60%', scrub: 0.6,
              onRefresh: function () { lineH = line.offsetHeight; }
            }
          });
          $$('.step', spine).forEach(function (st) {
            ScrollTrigger.create({ trigger: st, start: 'top 62%', toggleClass: { targets: st, className: 'is-on' } });
            var fromRight = st.classList.contains('step-r') || window.innerWidth <= 760;
            // phones: a short rise instead of a sideways slide (no off-screen overflow)
            G.from($('.step-card', st), phone ? { y: 18, opacity: 0, duration: 0.6, ease: 'expo.out', scrollTrigger: { trigger: st, start: 'top 98%', once: true } } : { x: fromRight ? 70 : -70, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: st, start: 'top 85%', once: true } });
          });
          G.from($$('.phase span', spine), { scale: 0.6, opacity: 0, duration: 0.7, ease: 'back.out(2)', stagger: 0.1, scrollTrigger: { trigger: spine, start: 'top 80%', once: true } });
        }
      });

      later(function () {
        /* Hero photo drifts slower than the page; Why-UK photo parallax. */
        var heroImg = $('[data-hero-img]');
        if (heroImg) G.fromTo(heroImg, { yPercent: 0 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        // big screens: the hero content lifts away and fades as the page takes over
        var heroBody = $('[data-hero-body]');
        if (heroBody && big) {
          var heroOut = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
          G.to(heroBody, { yPercent: -10, opacity: 0, ease: 'none', scrollTrigger: heroOut });
        }
        var whyBg = $('[data-why-bg]');
        if (whyBg) G.fromTo(whyBg, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.why', start: 'top bottom', end: 'bottom top', scrub: true } });
      });

      later(function () {
        /* Why UK / Loans: words come into focus as you read (after React Bits ScrollReveal). */
        if (window.SplitText) {
          $$('[data-scroll-reveal]').forEach(function (p) { later(function () {
            var s = SplitText.create(p, { type: 'words', aria: 'auto' });
            // Plays once as the paragraph enters (words light up in sequence over
            // ~1.4s), so it is fully white long before the section is centred on
            // any screen height — a scroll-scrubbed version lagged on short screens.
            var lit = G.fromTo(s.words, { opacity: 0.3 }, { opacity: 1, duration: 0.45, stagger: 0.012, ease: 'power1.out', scrollTrigger: { trigger: p, start: 'top 100%', once: true } });
            // guarantee: once the section is centred, every word is fully white
            var secEl = p.closest('section') || p;
            ScrollTrigger.create({ trigger: secEl, start: 'center 58%', once: true, onEnter: function () { lit.progress(1); } });
          }); });
        }
      });

      later(function () {
        /* Map: the coastline draws itself, then the pins drop in. */
        var mapBox = $('.map-box');
        if (mapBox && window.DrawSVGPlugin) {
          G.timeline({ scrollTrigger: { trigger: mapBox, start: phone ? 'top 95%' : 'top 75%', once: true } })
            // phones: the land shows almost at once (fill first, outline traced over
            // it in under a second) so the map is never an empty box
            .from('.uk-land', phone ? { drawSVG: '0%', fillOpacity: 0.25, duration: 0.9, ease: 'power2.out', stagger: 0.1 } : { drawSVG: '0%', fillOpacity: 0, duration: 2.4, ease: 'power2.inOut', stagger: 0.3 })
            .from('.pin', { scale: 0, transformOrigin: '50% 50%', opacity: 0, stagger: phone ? 0.03 : 0.08, duration: phone ? 0.4 : 0.6, ease: 'back.out(2)' }, phone ? '-=0.5' : '-=0.8');
        }
      });

      later(function () {
        /* Image reveals + parallax. */
        $$('[data-clip]').forEach(function (el, i) {
          // phones: a quick fade rather than a long wipe that leaves an empty frame
          if (phone) G.from(el, { opacity: 0, duration: 0.6, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 98%', once: true } });
          // the wipe starts as the photo enters and is short, so it never reads as "not loaded"
          else G.from(el, { clipPath: 'inset(100% 0% 0% 0% round 28px)', duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 95%', once: true } });
        });
        $$('[data-parallax]').forEach(function (img) {
          G.fromTo(img, { yPercent: -8 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
        });
      });

      // Dec 2026 (performance): while it is on, ScrollTrigger asks for a frame on
      // every refresh of the display, even on a still page, so the main thread
      // drew the page 60-144 times a second for nothing. With no scroll-driven
      // effect on the page it is switched off; the 'refresh' events that other
      // code measures on still work, and it stays on if an effect is added.
      // Home page only: universities.js sets up its hero photo's drift after this
      // script, and an effect made while ScrollTrigger is off jumps to its end.
      var home = document.body.classList.contains('page-uk');
      function rest() { if (alive && home && !ScrollTrigger.getAll().length) ScrollTrigger.disable(false, false); }
      idle(function () { if (alive) { ScrollTrigger.refresh(); rest(); } });

      return function () { alive = false; svcPin = null; if (svcSec) svcSec.classList.remove('is-hpin'); };
    });
  }

  /* after React Bits ScrollVelocity — the university ticker always glides
     gently on its own; scrolling speeds it up and flips its direction.
     Pauses while hovered/focused so names can be read, and off-screen. */
  function initVelocity() {
    if (!hasGsap) return; // CSS keyframes keep it moving without GSAP
    var rows = $$('[data-velocity] .velocity-row');
    if (!rows.length) return;
    rows.forEach(function (row) {
      var track = $('.velocity-track', row);
      $$(':scope > *', track).forEach(function (n) { var c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
    });
    var vel = 0, flip = 1;
    if (!reduce) ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { vel = s.getVelocity(); if (Math.abs(vel) > 50) flip = vel < 0 ? -1 : 1; } });
    var base = reduce ? 0.025 : 0.045; // px per ms — subtle
    rows.forEach(function (row) {
      var track = $('.velocity-track', row), dir = +row.getAttribute('data-dir') || 1, x = 0, visible = true, held = false;
      var setX = G.quickSetter(track, 'x', 'px'), half = track.scrollWidth / 2;
      if ('ResizeObserver' in window) new ResizeObserver(function () { half = track.scrollWidth / 2; }).observe(track);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(row);
      row.addEventListener('pointerenter', function () { held = true; });
      row.addEventListener('pointerleave', function () { held = false; });
      G.ticker.add(function (t, dt) {
        if (!visible || held) return;
        if (!half) return;
        var boost = Math.min(6, Math.abs(vel) / 350);
        x -= dir * flip * (base + boost * 0.12) * Math.min(dt, 50);
        x = ((x % half) - half) % half; // wrap into (-half, 0]
        setX(x);
      });
    });
    G.ticker.add(function () { vel *= 0.9; });
  }

  /* ================================================================= *
   * Services detail panel — the card expands into it with GSAP Flip.
   * ================================================================= */
  function initServicePanel() {
    var panel = $('[data-svc-panel]'), card = $('[data-svc-card]');
    if (!panel || !card || !$('template[data-svc-data]')) return;
    var data = Array.prototype.slice.call($('template[data-svc-data]').content.children); // :scope doesn't apply to fragments
    var opener = null;
    function open(btn) {
      opener = btn;
      var d = data[+btn.getAttribute('data-svc')];
      $('[data-svc-p-icon]', card).innerHTML = '<svg class="icon"><use href="#' + d.getAttribute('data-icon') + '"/></svg>';
      $('[data-svc-p-title]', card).textContent = $('h3', d).textContent;
      $('[data-svc-p-tag]', card).textContent = $('.t', d).textContent;
      $('[data-svc-p-body]', card).innerHTML = $$('p:not(.t)', d).map(function (p) { return p.outerHTML; }).join('');
      $('[data-svc-p-cta]', card).setAttribute('data-intent', d.getAttribute('data-intent'));
      card.style.setProperty('--c1', btn.style.getPropertyValue('--c1'));
      card.style.setProperty('--c2', btn.style.getPropertyValue('--c2'));
      var canFlip = hasGsap && window.Flip && !reduce;
      var state = null;
      if (canFlip) { btn.setAttribute('data-flip-id', 'svc'); card.setAttribute('data-flip-id', 'svc'); state = Flip.getState(btn); }
      panel.hidden = false;
      lockScroll(true);
      card.scrollTop = 0;
      if (canFlip) {
        Flip.from(state, { targets: card, duration: 0.7, ease: 'expo.inOut', scale: true, absolute: false });
        G.from($$('h3, .svc-tag, .svc-panel-body > *, .btn', card), { y: 24, opacity: 0, stagger: 0.05, duration: 0.6, delay: 0.35, ease: 'expo.out' });
        G.from('.svc-panel-bg', { opacity: 0, duration: 0.4 });
        btn.removeAttribute('data-flip-id');
      }
      $('.svc-panel-x', card).focus({ preventScroll: true });
    }
    function close() {
      if (panel.hidden) return;
      function hide() { panel.hidden = true; G && G.set(card, { clearProps: 'all' }); lockScroll(false); if (opener) opener.focus({ preventScroll: true }); }
      if (hasGsap && !reduce) {
        G.to(card, { y: 40, opacity: 0, scale: 0.94, duration: 0.35, ease: 'power2.in', onComplete: hide });
        G.to('.svc-panel-bg', { opacity: 0, duration: 0.35, onComplete: function () { G.set('.svc-panel-bg', { clearProps: 'opacity' }); } });
      } else hide();
    }
    $$('[data-svc]').forEach(function (b) { b.addEventListener('click', function () { open(b); }); });
    $$('[data-svc-close]', panel).forEach(function (b) { b.addEventListener('click', close); });
    $('[data-svc-p-cta]', card).addEventListener('click', function () { panel.hidden = true; G && G.set(card, { clearProps: 'all' }); lockScroll(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  /* ================================================================= *
   * Confetti for the form success state.
   * ================================================================= */
  function confetti(canvas) {
    if (!canvas || reduce) return;
    var c = canvas.getContext('2d'), w = canvas.width = canvas.offsetWidth, h = canvas.height = canvas.offsetHeight;
    var cols = ['#c62a1f', '#0f1b2d', '#b9842a', '#e9b3aa', '#2c6a4c'], parts = [];
    for (var i = 0; i < 110; i++) parts.push({ x: w / 2, y: h / 3, vx: (Math.random() - .5) * 13, vy: Math.random() * -11 - 3, s: Math.random() * 6 + 4, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[i % cols.length] });
    var t = 0;
    (function f() {
      c.clearRect(0, 0, w, h);
      parts.forEach(function (p) { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); });
      if (++t < 130) requestAnimationFrame(f); else c.clearRect(0, 0, w, h);
    })();
  }

  /* ================================================================= *
   * UK map.
   * ================================================================= */
  var GB = [[-5.0,58.62],[-4.75,58.57],[-3.5,58.6],[-3.03,58.64],[-3.09,58.44],[-3.65,58.12],[-4.0,57.85],[-4.2,57.5],[-3.87,57.59],[-3.28,57.72],[-2.0,57.69],[-1.78,57.5],[-2.08,57.15],[-2.47,56.71],[-2.9,56.45],[-2.58,56.28],[-3.0,56.08],[-3.2,56.0],[-2.52,56.0],[-2.13,55.9],[-2.0,55.77],[-1.6,55.6],[-1.42,55.02],[-1.2,54.69],[-0.61,54.49],[-0.08,54.12],[0.12,53.58],[0.34,53.14],[0.2,52.9],[0.5,52.95],[1.3,52.93],[1.73,52.6],[1.75,52.47],[1.35,51.96],[1.15,51.79],[0.7,51.53],[1.44,51.38],[1.33,51.12],[0.97,50.91],[0.25,50.73],[-0.14,50.82],[-0.79,50.73],[-1.1,50.8],[-1.5,50.75],[-1.88,50.71],[-2.45,50.58],[-2.94,50.72],[-3.4,50.62],[-3.64,50.22],[-4.14,50.36],[-5.2,49.96],[-5.71,50.07],[-5.48,50.21],[-5.07,50.42],[-4.53,51.02],[-4.12,51.21],[-3.47,51.2],[-2.98,51.35],[-2.7,51.5],[-3.0,51.55],[-3.17,51.45],[-3.94,51.6],[-4.32,51.56],[-4.7,51.67],[-5.3,51.88],[-4.98,52.0],[-4.66,52.1],[-4.08,52.41],[-4.06,52.72],[-4.77,52.79],[-4.3,53.13],[-4.68,53.31],[-4.33,53.41],[-3.83,53.33],[-3.49,53.32],[-3.1,53.38],[-3.05,53.45],[-3.02,53.65],[-3.05,53.82],[-2.87,54.07],[-3.23,54.11],[-3.64,54.49],[-3.57,54.64],[-3.3,54.95],[-4.05,54.8],[-4.86,54.64],[-5.12,54.84],[-5.05,54.95],[-4.86,55.24],[-4.63,55.46],[-4.87,55.8],[-4.76,55.95],[-5.6,55.43],[-5.8,55.29],[-5.65,55.8],[-5.47,56.41],[-5.7,56.7],[-6.22,56.73],[-5.83,57.0],[-5.71,57.28],[-5.82,57.45],[-5.7,57.73],[-5.16,57.9],[-5.24,58.15]];
  var NI = [[-7.3,55.0],[-6.95,55.17],[-6.66,55.21],[-6.15,55.23],[-5.8,54.85],[-5.9,54.65],[-5.45,54.45],[-5.55,54.3],[-5.88,54.2],[-6.2,54.05],[-6.6,54.05],[-7.0,54.3],[-7.6,54.15],[-8.15,54.45],[-7.75,54.6],[-7.55,54.75]];
  // The 24 Russell Group universities, by city. `region` drives the home
  // page filter (five regions read better than twenty city chips).
  var REGIONS = [
    { id: 'london', name: 'London' },
    { id: 'south', name: 'South of England' },
    { id: 'midlands', name: 'Midlands' },
    { id: 'north', name: 'North of England' },
    { id: 'celtic', name: 'Scotland, Wales & NI' }
  ];
  var CITIES = [
    { id: 'london', region: 'london', name: 'London', nation: 'England', ll: [-0.13, 51.51], lx: 12, ly: 16, unis: [[3, 'Imperial College London'], [4, 'University College London'], [5, 'London School of Economics and Political Science'], [7, "King's College London"], [23, 'Queen Mary University of London']] },
    { id: 'oxford', region: 'south', name: 'Oxford', nation: 'England', ll: [-1.26, 51.75], lx: -52, ly: 4, unis: [[1, 'University of Oxford']] },
    { id: 'cambridge', region: 'south', name: 'Cambridge', nation: 'England', ll: [0.12, 52.2], lx: 12, ly: 0, unis: [[2, 'University of Cambridge']] },
    { id: 'edinburgh', region: 'celtic', name: 'Edinburgh', nation: 'Scotland', ll: [-3.19, 55.95], lx: 12, ly: 4, unis: [[6, 'University of Edinburgh']] },
    { id: 'manchester', region: 'north', name: 'Manchester', nation: 'England', ll: [-2.24, 53.48], lx: 12, ly: 4, unis: [[8, 'University of Manchester']] },
    { id: 'coventry', region: 'midlands', name: 'Coventry', nation: 'England', ll: [-1.56, 52.38], lx: -66, ly: 4, unis: [[10, 'University of Warwick']] },
    { id: 'bristol', region: 'south', name: 'Bristol', nation: 'England', ll: [-2.59, 51.45], lx: -50, ly: 12, unis: [[9, 'University of Bristol']] },
    { id: 'glasgow', region: 'celtic', name: 'Glasgow', nation: 'Scotland', ll: [-4.25, 55.86], lx: -56, ly: 16, unis: [[11, 'University of Glasgow']] },
    { id: 'durham', region: 'north', name: 'Durham', nation: 'England', ll: [-1.57, 54.78], lx: 12, ly: 4, unis: [[12, 'Durham University']] },
    { id: 'leeds', region: 'north', name: 'Leeds', nation: 'England', ll: [-1.55, 53.8], lx: 12, ly: 4, unis: [[14, 'University of Leeds']] },
    { id: 'sheffield', region: 'north', name: 'Sheffield', nation: 'England', ll: [-1.47, 53.38], lx: 12, ly: 4, unis: [[15, 'University of Sheffield']] },
    { id: 'southampton', region: 'south', name: 'Southampton', nation: 'England', ll: [-1.4, 50.9], lx: 12, ly: 4, unis: [[16, 'University of Southampton']] },
    { id: 'birmingham', region: 'midlands', name: 'Birmingham', nation: 'England', ll: [-1.9, 52.48], lx: -70, ly: 4, unis: [[17, 'University of Birmingham']] },
    { id: 'nottingham', region: 'midlands', name: 'Nottingham', nation: 'England', ll: [-1.15, 52.95], lx: 12, ly: 4, unis: [[18, 'University of Nottingham']] },
    { id: 'exeter', region: 'south', name: 'Exeter', nation: 'England', ll: [-3.53, 50.72], lx: -50, ly: 4, unis: [[19, 'University of Exeter']] },
    { id: 'york', region: 'north', name: 'York', nation: 'England', ll: [-1.08, 53.96], lx: 12, ly: 4, unis: [[22, 'University of York']] },
    { id: 'newcastle', region: 'north', name: 'Newcastle', nation: 'England', ll: [-1.61, 54.97], lx: 12, ly: 4, unis: [[24, 'Newcastle University']] },
    { id: 'cardiff', region: 'celtic', name: 'Cardiff', nation: 'Wales', ll: [-3.18, 51.48], lx: -50, ly: 4, unis: [[25, 'Cardiff University']] },
    { id: 'liverpool', region: 'north', name: 'Liverpool', nation: 'England', ll: [-2.98, 53.41], lx: -60, ly: 4, unis: [[26, 'University of Liverpool']] },
    { id: 'belfast', region: 'celtic', name: 'Belfast', nation: 'Northern Ireland', ll: [-5.93, 54.6], lx: -54, ly: 4, unis: [[30, "Queen's University Belfast"]] }
  ];
  // details for the home page's universities (same as universities-data.js)
  var UNI_INFO = {
    'University of Oxford': ['Oxford, England', 'Medicine, PPE, Computer Science'],
    'University of Cambridge': ['Cambridge, England', 'Mathematics, Natural Sciences, Engineering'],
    'Imperial College London': ['London, England', 'Engineering, Medicine, Computing'],
    'University College London': ['London, England', 'Architecture, Education, Neuroscience'],
    'London School of Economics and Political Science': ['London, England', 'Economics, Law, Politics'],
    'University of Edinburgh': ['Edinburgh, Scotland', 'Informatics, Medicine, Veterinary Science'],
    "King's College London": ['London, England', 'Medicine, Dentistry, War Studies'],
    'University of Manchester': ['Manchester, England', 'Materials Science, Engineering, Business'],
    'University of Bristol': ['Bristol, England', 'Aerospace Engineering, Law, Veterinary Science'],
    'University of Warwick': ['Coventry, England', 'Mathematics, Economics, Business'],
    'University of Glasgow': ['Glasgow, Scotland', 'Medicine, Law, Engineering'],
    'Durham University': ['Durham, England', 'Law, Theology, Physics'],
    'University of Leeds': ['Leeds, England', 'Textiles, Medicine, Business'],
    'University of Sheffield': ['Sheffield, England', 'Materials Engineering, Architecture, Dentistry'],
    'University of Southampton': ['Southampton, England', 'Ocean Engineering, Electronics, Audiology'],
    'University of Birmingham': ['Birmingham, England', 'Chemical Engineering, Medicine, Sport Science'],
    'University of Nottingham': ['Nottingham, England', 'Pharmacy, Veterinary Medicine, Engineering'],
    'University of Exeter': ['Exeter, England', 'Geography, Business, Environmental Science'],
    'University of York': ['York, England', 'Archaeology, Computer Science, Social Policy'],
    'Queen Mary University of London': ['London, England', 'Medicine, Law, Dentistry'],
    'Newcastle University': ['Newcastle upon Tyne, England', 'Medicine, Marine Technology, Architecture'],
    'Cardiff University': ['Cardiff, Wales', 'Journalism, Architecture, Optometry'],
    'University of Liverpool': ['Liverpool, England', 'Veterinary Science, Medicine, Architecture'],
    "Queen's University Belfast": ['Belfast, N. Ireland', 'Pharmacy, Law, Civil Engineering']
  };
  function uniInfo(u) { var i = UNI_INFO[u[1]] || []; return { name: u[1], rank: u[0], ranked: true, type: 'Russell Group', location: i[0] || '', programs: i[1] || '' }; }
  function proj(p) { return [((p[0] + 8.4) * 34.8).toFixed(1), ((59 - p[1]) * 60).toFixed(1)]; }
  function pathOf(pts) { return 'M' + pts.map(function (p) { return proj(p).join(' '); }).join('L') + 'Z'; }

  /* University showcase (home page): a filterable grid of all 24 Russell
   * Group universities, sharing the shortlist and the details sheet with the rest
   * of the site. The cards are static HTML in index.html (written by
   * scripts/build-static-html.mjs from universities-data.js, data-uni = name);
   * this attaches their behaviour, and builds a card from CITIES / UNI_INFO
   * only if one is missing. No ranking position is shown (see the data file). */
  function initUniGrid() {
    var grid = $('[data-uni-grid]'), bar = $('[data-uni-filter]');
    if (!grid || !bar) return;
    var all = [];
    CITIES.forEach(function (c) { c.unis.forEach(function (u) { all.push({ u: u, city: c }); }); });
    all.sort(function (a, b) { return a.u[0] - b.u[0]; });
    // crest monogram: the familiar abbreviation, or the place name's initial
    var ABBR = { 'Imperial College London': 'IC', 'University College London': 'UCL', 'London School of Economics and Political Science': 'LSE', "King's College London": 'KCL', 'Queen Mary University of London': 'QM', "Queen's University Belfast": 'QUB' };
    function initials(name) { return ABBR[name] || name.replace(/^University of\s+|\s+University$/g, '').charAt(0).toUpperCase(); }
    var stat = {};
    $$('.ug-card[data-uni]', grid).forEach(function (li) { stat[li.getAttribute('data-uni')] = li; });
    // Dec 2026 (performance): a static card already in its place is left where
    // it is. Re-appending all 24 (the old way, same final order) rebuilt every
    // card's layout during start-up, one ~250 ms layout on a slow phone. The
    // spaces between the cards are not drawn (block-level cards), so leaving
    // them changes nothing on screen.
    var slot = 0;
    function put(li) {
      var kids = grid.children, want = kids[slot];
      if (want !== li) grid.insertBefore(li, want ? want : null);
      slot++;
    }
    // anything in the list that is not one of these universities stays in
    // front of them, in its own order, as before
    var listed = {};
    all.forEach(function (it) { listed[it.u[1]] = true; });
    Array.prototype.slice.call(grid.children).forEach(function (el) { if (!listed[el.getAttribute('data-uni')]) put(el); });
    all.forEach(function (it, i) {
      var u = it.u, info = UNI_INFO[u[1]] || [], progs = (info[1] || '').split(/,\s*/).filter(Boolean);
      var li = stat[u[1]];
      if (li) {
        if (li.getAttribute('data-region') !== it.city.region) li.setAttribute('data-region', it.city.region);
        li.style.setProperty('--i', i); put(li); hookCard(li, u); return;
      }
      li = document.createElement('li');
      li.className = 'ug-card'; li.setAttribute('data-city', it.city.id); li.setAttribute('data-region', it.city.region); li.setAttribute('data-uni', u[1]);
      li.style.setProperty('--i', i);
      li.innerHTML = '<div class="ug-top"><span class="ug-crest" aria-hidden="true">' + esc(initials(u[1])) + '</span>' +
        '<span class="ug-place"><b>' + esc(it.city.name) + '</b>' + esc(it.city.nation) + '</span></div>' +
        '<p class="ug-r">Russell Group</p>' +
        '<h3 class="ug-name">' + esc(u[1]) + '</h3>' +
        (progs.length ? '<p class="ug-k">Known for</p><ul class="ug-tags">' + progs.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="ug-foot"><button class="ug-open" type="button">Details<svg class="icon icon-sm" aria-hidden="true"><use href="#i-arrow"/></svg></button>' +
        '<button class="heart" type="button" aria-pressed="false" aria-label="Shortlist ' + esc(u[1]) + '"><svg class="icon icon-sm"><use href="#i-heart"/></svg></button></div>';
      put(li);
      hookCard(li, u);
    });
    function hookCard(li, u) {
      var h = $('.heart', li); h._uni = u[1];
      h.setAttribute('aria-pressed', isShort(u[1]) ? 'true' : 'false');
      $('.ug-open', li).addEventListener('click', function () { openUni(uniInfo(u), this); });
      h.addEventListener('click', function () {
        setShort(u[1], !isShort(u[1]));
        if (hasGsap && !reduce) G.fromTo(h, { scale: 0.6 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
      });
    }
    // filter bar: All + one chip per region
    var opts = [{ id: 'all', name: 'All', n: all.length }].concat(REGIONS.map(function (r) {
      return { id: r.id, name: r.name, n: all.filter(function (it) { return it.city.region === r.id; }).length };
    }));
    opts.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-pressed', o.id === 'all' ? 'true' : 'false'); b.setAttribute('data-f', o.id);
      b.innerHTML = esc(o.name) + '<span>' + o.n + '</span>';
      b.addEventListener('click', function () { filter(o.id); });
      bar.appendChild(b);
    });
    var live = $('[data-uni-count]'), settled = false;
    function setLive(t) { if (live && live.textContent !== t) live.textContent = t; }
    var filter = function (id) {
      $$('button', bar).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-f') === id ? 'true' : 'false'); });
      var shown = 0;
      $$('.ug-card', grid).forEach(function (card) {
        var on = id === 'all' || card.getAttribute('data-region') === id;
        // the static cards are already on screen at start-up: only a filter change replays the entrance
        if (on) { card.hidden = false; card.style.setProperty('--i', shown++); if (settled) { card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in'); } }
        else card.hidden = true;
      });
      settled = true;
      setLive(shown + (shown === 1 ? ' university' : ' universities'));
    };
    // rail: arrows page by the visible width, a line shows how far along you are
    var prev = $('[data-uni-prev]'), next = $('[data-uni-next]'), prog = $('[data-uni-prog]');
    function railState() {
      var max = grid.scrollWidth - grid.clientWidth, p = max > 0 ? grid.scrollLeft / max : 1;
      var ratio = Math.min(1, grid.clientWidth / Math.max(grid.scrollWidth, 1));
      if (prog) { prog.style.width = (ratio * 100).toFixed(1) + '%'; prog.style.left = (p * (1 - ratio) * 100).toFixed(1) + '%'; }
      if (prev) prev.disabled = grid.scrollLeft <= 8;
      if (next) next.disabled = grid.scrollLeft >= max - 8;
    }
    function page(dir) { grid.scrollBy({ left: dir * grid.clientWidth * 0.85, behavior: reduce ? 'auto' : 'smooth' }); }
    if (prev) prev.addEventListener('click', function () { page(-1); });
    if (next) next.addEventListener('click', function () { page(1); });
    grid.addEventListener('scroll', railState, { passive: true });
    // mouse drag (touch and trackpads already swipe natively): grab, fling,
    // then let the snap points settle it; a drag never counts as a click
    var drag = null, moved = false;
    grid.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: grid.scrollLeft, t: performance.now(), v: 0, lx: e.clientX };
      moved = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 5) { moved = true; grid.classList.add('is-dragging'); try { grid.setPointerCapture(e.pointerId); } catch (er) {} }
      if (!moved) return;
      var now = performance.now();
      drag.v = (e.clientX - drag.lx) / Math.max(now - drag.t, 1); drag.lx = e.clientX; drag.t = now;
      grid.scrollLeft = drag.left - dx;
      e.preventDefault();
    });
    function endDrag() {
      if (!drag) return;
      var v = drag.v; drag = null;
      if (!moved) return;
      grid.classList.remove('is-dragging');
      // fling in the direction of travel, then the CSS snap takes over
      if (Math.abs(v) > 0.2) grid.scrollBy({ left: -v * 320, behavior: reduce ? 'auto' : 'smooth' });
      setTimeout(function () { moved = false; }, 0);
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    grid.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    grid.addEventListener('dragstart', function (e) { e.preventDefault(); });
    var railSoon = near(grid, railState);
    window.addEventListener('resize', railSoon);
    var baseFilter = filter;
    filter = function (id) { baseFilter(id); grid.scrollLeft = 0; railState(); };
    // Dec 2026 (performance): at start-up only the cards are set; the rail's
    // progress line and arrows are measured once the section is about to come
    // into view. Measuring them here made the browser lay out the whole
    // off-screen section (skipped by content-visibility) during page load.
    // The rail starts at its left edge, so there is nothing to scroll back.
    baseFilter('all');
    railSoon();
    paintShortlist();
    onShortlist(function () { $$('.heart', grid).forEach(function (h) { h.setAttribute('aria-pressed', isShort(h._uni) ? 'true' : 'false'); }); });
  }

  function initMap() {
    if ($('[data-uni-grid]')) { initUniGrid(); return; }
    var svg = $('[data-map]');
    if (!svg) return;
    $('[data-map-gb]', svg).setAttribute('d', pathOf(GB));
    $('[data-map-ni]', svg).setAttribute('d', pathOf(NI));
    var pinsG = $('[data-map-pins]', svg), chips = $('[data-city-chips]'), card = $('[data-city-card]'), NS = 'http://www.w3.org/2000/svg';
    CITIES.forEach(function (c) {
      var xy = proj(c.ll), g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'pin'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', c.name + ': show universities');
      g.innerHTML = '<circle class="pulse" cx="' + xy[0] + '" cy="' + xy[1] + '" r="15"/><circle class="core" cx="' + xy[0] + '" cy="' + xy[1] + '" r="7"/><text x="' + (+xy[0] + c.lx) + '" y="' + (+xy[1] + c.ly) + '">' + c.name + '</text>';
      g.addEventListener('click', function () { select(c.id, true); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(c.id, true); } });
      pinsG.appendChild(g); c.pin = g;
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = c.name;
      b.addEventListener('click', function () { select(c.id, true); });
      chips.appendChild(b); c.chip = b;
    });
    function select(id, animate) {
      var c = CITIES.filter(function (x) { return x.id === id; })[0];
      CITIES.forEach(function (x) { x.pin.classList.toggle('is-active', x === c); x.chip.setAttribute('aria-selected', x === c ? 'true' : 'false'); });
      $('[data-city-name]', card).textContent = c.name;
      $('[data-city-meta]', card).textContent = c.nation + ' · ' + c.unis.length + (c.unis.length === 1 ? ' university' : ' universities');
      var list = $('[data-uni-list]', card);
      list.innerHTML = '';
      c.unis.forEach(function (u) {
        var on = isShort(u[1]), li = document.createElement('li');
        li.innerHTML = '<button class="uni-open" type="button"><span class="uni-name">' + esc(u[1]) + '</span><span class="uni-more">Details <svg class="icon icon-sm"><use href="#i-arrow"/></svg></span></button>' +
          '<button class="heart" type="button" aria-pressed="' + on + '" aria-label="Shortlist ' + esc(u[1]) + '"><svg class="icon icon-sm"><use href="#i-heart"/></svg></button>';
        var h = $('.heart', li);
        h._uni = u[1];
        $('.uni-open', li).addEventListener('click', function () { openUni(uniInfo(u), this); });
        h.addEventListener('click', function () {
          setShort(u[1], !isShort(u[1]));
          if (hasGsap && !reduce) G.fromTo(h, { scale: 0.6 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
        });
        list.appendChild(li);
      });
      if (animate && hasGsap && !reduce) {
        G.from([$('.city-head', card)].concat($$('li', list)), { y: 16, opacity: 0, stagger: 0.06, duration: 0.5, ease: 'expo.out' });
        G.fromTo($('.core', c.pin), { attr: { r: 12 } }, { attr: { r: 7 }, duration: 0.6, ease: 'elastic.out(1, .4)' });
      }
    }
    select('london', false);
    paintShortlist();
    onShortlist(function () { $$('[data-uni-list] .heart').forEach(function (h) { h.setAttribute('aria-pressed', isShort(h._uni) ? 'true' : 'false'); }); });
  }
  function paintShortlist() {
    var bar = $('[data-shortlist-bar]');
    if (!bar) return;
    $('[data-sl-count]', bar).textContent = ctx.shortlist.length;
    bar.hidden = ctx.shortlist.length === 0;
  }

  /* Shortlist reminder (home page): a floating button that follows the
   * visitor once a university is hearted and leads to the form with the
   * shortlist attached (data-goto). Every add bumps it (pop, count flip,
   * ripple) and its label reads "Added: <name>" for 2.5s; a removal only
   * settles the count. Until it is first used it glows softly every ~10s.
   * Hidden while the form is on screen, and over the hero like the dock
   * (CSS). Reduced motion: no movement, the label still changes. */
  function initShortlistFab() {
    var fab = $('[data-slfab]');
    if (!fab) return;
    var count = $('[data-slfab-count]', fab), label = $('[data-slfab-label]', fab);
    var last = 0, addedT = 0, used = false, USED = 'tc_uk_slfab_used';
    try { used = sessionStorage.getItem(USED) === '1'; } catch (e) { /* storage unavailable */ }
    function idle(n) { return n + ' shortlisted · Review & send'; }
    function replay(cls) {
      if (reduce) return;
      ['is-in', 'is-bump', 'is-settle'].forEach(function (c) { fab.classList.remove(c); });
      void fab.offsetWidth;
      fab.classList.add(cls);
    }
    function paint(name, on) {
      var n = ctx.shortlist.length, was = last;
      last = n;
      fab.hidden = n === 0;
      count.textContent = n;
      fab.classList.toggle('is-idle', n > 0 && !used);
      if (!n) { clearTimeout(addedT); fab.classList.remove('is-added'); label.textContent = idle(0); return; }
      if (on && name && n > was) {
        // every add, not only the first: the first one is the entrance
        replay(was ? 'is-bump' : 'is-in');
        clearTimeout(addedT);
        label.textContent = 'Added: ' + name;
        fab.classList.add('is-added');
        addedT = setTimeout(function () { fab.classList.remove('is-added'); label.textContent = idle(ctx.shortlist.length); }, 2500);
        return;
      }
      clearTimeout(addedT);
      fab.classList.remove('is-added');
      label.textContent = idle(n);
      if (!was) replay('is-in');
      else if (n < was) replay('is-settle');
    }
    fab.addEventListener('click', function () {
      if (used) return;
      used = true;
      fab.classList.remove('is-idle');
      try { sessionStorage.setItem(USED, '1'); } catch (e) { /* private mode */ }
    });
    var contact = $('#contact');
    if (contact && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { fab.classList.toggle('is-away', es[0].isIntersecting); }, { threshold: 0.15 }).observe(contact);
    onShortlist(paint);
    paint();
  }

  /* ================================================================= *
   * Shared shortlist. Every heart (map, directory, details sheet, form
   * chips) goes through setShort(), and anything showing the shortlist
   * subscribes with onShortlist() so all views stay in step.
   * ================================================================= */
  var slSubs = [], slSyncing = false;
  function onShortlist(fn) { slSubs.push(fn); }
  function isShort(name) { return ctx.shortlist.indexOf(name) !== -1; }
  function setShort(name, on) {
    var i = ctx.shortlist.indexOf(name);
    if (on && i === -1) ctx.shortlist.push(name);
    else if (!on && i !== -1) ctx.shortlist.splice(i, 1);
    else return;
    if (!slSyncing) saveShortlist();
    // an add made on this page (not one synced from another tab); no university name is sent
    if (on && !slSyncing) pushEvent('shortlist_add', { count: ctx.shortlist.length });
    if (ctx.shortlist.length) setInterest('University Selection');
    paintShortlist();
    renderCarry();
    slSubs.forEach(function (fn) { fn(name, on); });
  }
  // another tab changed the shortlist (e.g. hearts added on universities.html
  // opened from the form): replay the difference here so every view updates
  window.addEventListener('storage', function (e) {
    if (e.key !== SL_KEY) return;
    var next = null;
    try { next = JSON.parse(e.newValue || '[]'); } catch (er) { return; }
    if (!Array.isArray(next)) return;
    slSyncing = true;
    ctx.shortlist.slice().forEach(function (u) { if (next.indexOf(u) === -1) setShort(u, false); });
    next.forEach(function (u) { if (u && typeof u === 'string') setShort(u, true); });
    slSyncing = false;
  });

  /* ================================================================= *
   * University details sheet: facts, what it's known for, how we help,
   * a shortlist toggle, the live shortlist and a straight route to the
   * free consultation with the shortlist attached. Shared by the home
   * page map and the universities directory (TC.openUni).
   * ================================================================= */
  var TYPE_INFO = {
    'Russell Group': 'Russell Group — one of 24 leading research-intensive UK universities',
    Public: 'Public university',
    Specialist: 'Specialist institution focused on particular subjects',
    Private: 'Private higher-education provider',
    College: 'Higher-education college'
  };
  /* Entry from India & the UAE (Dec 2026) for the 24 Russell Group
   * universities, shown in the details sheet. Typical published figures from
   * each university's own India / entry-requirements pages, checked December
   * 2026; every course sets its own, so the sheet says so and links the source.
   * No fees or other money (README rule). UAE students mostly take CBSE,
   * A-levels or the IB, so the same rows serve them.
   * ug: Class 12 (CBSE / ISC) for undergraduate; ib; al: A-levels;
   * pg: an Indian bachelor's for a taught Master's; en: Class 12 English
   * instead of IELTS; src: the page the figures come from.
   * Re-check before each intake; marked "re-check" = read from search
   * extracts of the university's pages, not the full page. */
  var UNI_ENTRY = {
    'University of Oxford': { ug: 'Top marks only (e.g. ISC 90%+ or CBSE A1 grades), plus subject rules and an admissions test', ib: '38–40 points, with 6s and 7s at Higher Level', al: 'A*A*A–AAA, depending on course', pg: 'Usually 65–70%+ from a 3-year degree; higher for some courses', en: 'No Class 12 waiver published; an approved English test is usually needed', src: 'https://www.ox.ac.uk/admissions/undergraduate/courses/admissions-requirements/international-qualifications' }, // re-check
    'University of Cambridge': { ug: 'Class 12 alone isn’t enough for most courses; add A-levels, IB or AP scores to A1 grades', ib: '41–42 points, with 776 at Higher Level', al: 'A*A*A–A*AA, set per course', pg: '2:1 = 70% (CGPA 7.3) from a 4-year degree; many courses ask for more', en: 'No Class 12 waiver published; an approved English test is needed', src: 'https://www.undergraduate.study.cam.ac.uk/international-students/international-entry-requirements' },
    'Imperial College London': { ug: 'CBSE/ISC 90%+ overall and in relevant subjects; some courses 95% in Maths/Physics', ib: '39–42 points, depending on course', al: 'A*A*A for most courses (some A*AA)', pg: 'Set by department (e.g. Business School: 70% or CGPA 8.0)', en: 'CBSE/ISC Class 12 English is listed as accepted; the mark is set per course', src: 'https://www.imperial.ac.uk/study/apply/undergraduate/entry-requirements/accepted-qualifications/' }, // re-check
    'University College London': { ug: 'CBSE/ISC about 85–95% across five subjects, with subject marks, by course', ib: '34–40 points, depending on course', al: 'A*A*A–ABB; most courses A*AA', pg: '2:1 = 60% (CGPA 7.5); first = 65–70% (CGPA 8.0–8.5), by institution', en: 'Yes, at all levels: 85% in CBSE English Core or ISC English', src: 'https://www.ucl.ac.uk/study/international/region/south-asia/india' }, // re-check
    'London School of Economics and Political Science': { ug: 'CBSE/ISC about 90–95% average across five subjects; Maths marks for some programmes', ib: '37–39 points (666–766 at Higher Level)', al: 'A*AA, AAA or AAB, set per programme', pg: '2:1 = CGPA 7.6/10; first = 8.5/10, from a 3+ year degree', en: 'No Class 12 waiver published; your counsellor confirms the test you need', src: 'https://www.lse.ac.uk/study-at-lse/international-students/india' },
    'University of Edinburgh': { ug: 'CBSE/ISC 80% overall, with 75–80% in required subjects (Medicine 85%)', ib: '34–40 points, depending on programme', al: 'ABB–A*AA, depending on programme', pg: '2:1 = 55–60%; first = 65–75%, depending on your university', en: 'Yes for undergraduate: CBSE/ISC Class 12 English 75%', src: 'https://www.ed.ac.uk/studying/international/country/asia/south-asia/india' },
    "King's College London": { ug: 'Only CBSE or CISCE accepted; the percentage is set per course', ib: 'Set per course (e.g. 38–39 points for Business or Computer Science)', al: 'Set per course (e.g. A*AA–A*A*A)', pg: 'Set per course, from your final percentage or GPA', en: 'No Class 12 waiver published; your counsellor confirms the test you need', src: 'https://www.kcl.ac.uk/study/international/region/south-asia' },
    'University of Manchester': { ug: 'CBSE/ISC typically 80–95% overall, with subject requirements', ib: '34–38 points, with set Higher Level scores', al: 'A*A*A–ABB, depending on course', pg: 'Typically 60–80% from a 3-year degree, depending on the institution', en: 'Class 12 English may be accepted, depending on board and mark; we confirm it', src: 'https://www.manchester.ac.uk/study/international/country-specific-information/india/' },
    'University of Bristol': { ug: 'CBSE/CISCE typically 80% (ABB) to 90% (A*AA), by course', ib: '32–40 points, depending on course', al: 'ABB–A*AA, depending on course', pg: '2:1 equivalent: usually 60% or CGPA 6/10 (Law 55–60%)', en: 'Yes for undergraduate: CBSE/CISCE English 70–85%, by course', src: 'https://www.bristol.ac.uk/international/countries/india.html' },
    'University of Warwick': { ug: 'CBSE/ISC best five subjects: 80% (ABB) to 92% (A*A*A)', ib: 'Set per course; your counsellor confirms it', al: 'A*A*A–ABB, depending on course', pg: '2:1 = 60–70%; first = 65–80%, depending on the institution', en: 'Yes for undergraduate: CBSE/ISC Class 12 English 75–85%, by course', src: 'https://warwick.ac.uk/study/international/countryinformation/southasia/india/india-entry-requirements/' },
    'University of Glasgow': { ug: 'CBSE or ISC accepted; the percentage is set on each degree page', ib: 'Set per degree; your counsellor confirms it', al: 'Set per degree; your counsellor confirms it', pg: 'Set per programme; your counsellor confirms it', en: 'CBSE/ISC English can count for undergraduate entry (80% on degree pages)', src: 'https://www.gla.ac.uk/international/country/india/' }, // re-check
    'Durham University': { ug: 'Best four subjects: 80% (AAB) to 89% (A*A*A); CBSE, CISCE and some state boards', ib: '31–38 points, depending on offer level', al: 'A*A*A–BBB, depending on course', pg: '55–65% from an approved Indian university, depending on the institution', en: 'Yes for undergraduate: Class 12 English 80%+ at first attempt', src: 'https://www.durham.ac.uk/study/international/regional-pages/central--south-asia-/' },
    'University of Leeds': { ug: 'Standard XII usually 60–85% overall, with 75–90% in two relevant subjects', ib: 'Around 34–35 points (16–17 at Higher Level), by course', al: 'AAA–AAB for many courses; some lower', pg: '2:1 = 60% (CGPA 6/10); first = 65% (6.5/10)', en: 'Yes, undergraduate and postgraduate: Class 12 English 70–75% (by board; not NIOS)', src: 'https://www.leeds.ac.uk/admissions-qualifications/21864/india' },
    'University of Sheffield': { ug: 'Standard XII usually 75% overall and 75–80% in four key subjects', ib: '32–38 points, depending on course', al: 'BBB–A*AA, depending on course', pg: 'Most courses: 2:1 equivalent (about 60%); some accept 55%', en: 'Yes: Class 12 English 75%+ is generally accepted (some departments higher)', src: 'https://www.sheffield.ac.uk/international/entry-requirements/india' },
    'University of Southampton': { ug: 'CBSE, CISCE or recognised state board: at least 75%, plus course subject rules', ib: 'Set per course (e.g. 34 points with 17 at Higher Level)', al: 'For example ABB–AAB, depending on course', pg: '2:1 = 60–70%, depending on your university', en: 'Yes for undergraduate: Class 12 English 70%+ (CBSE, ISC, some state boards)', src: 'https://www.southampton.ac.uk/international/entry-qualification-equivalencies/india' },
    'University of Birmingham': { ug: 'CBSE/ISC 75% (BBB) to 90% (A*AA), by course', ib: 'Typically 32 points with 6,6,5 at Higher Level; more for some courses', al: 'ABB–A*AA; AAB is common', pg: '2:1 equivalent: normally 55–60%+ from a 3–4 year degree', en: 'Not published on its India page; your counsellor confirms it', src: 'https://www.birmingham.ac.uk/international/students/country/india' },
    'University of Nottingham': { ug: 'CBSE/CISCE best four subjects: 75% (BCC) to 93% (A*AA)', ib: '32–36 points, depending on course', al: 'BBB–A*AA, depending on course', pg: '2:1 = 60–70%, depending on your university', en: 'Yes, undergraduate and postgraduate: CBSE/CISCE English 70–80% by course (not state boards)', src: 'https://www.nottingham.ac.uk/studywithus/international-applicants/country-info/countryinformation/india.aspx' },
    'University of Exeter': { ug: 'CBSE/ICSE Standard XII: 80% aggregate minimum; other boards usually 85%+', ib: '30–36 points, depending on course', al: 'BBB–AAA, depending on course', pg: 'UK 2:1 or 2:2 equivalent, depending on course', en: 'Standard XII English (CBSE/ISC) at 70% is listed as an accepted English qualification', src: 'https://www.exeter.ac.uk/international-students/india/' },
    'University of York': { ug: 'CBSE/ISC 75–85% overall (best four subjects), depending on course', ib: '31–36 points, depending on course', al: 'BBB–AAA, depending on course', pg: 'Usually a 2:2 or above (60% counts as a 2:1, 50% as a 2:2)', en: 'Yes: Class 12 English 75%+ (CBSE, ICSE, listed state boards), within 7 years', src: 'https://www.york.ac.uk/study/international/your-country/india/' },
    'Queen Mary University of London': { ug: 'CBSE/ISC 70% (BBB) to 90% (A*AA); other boards 5–10% higher', ib: '30–36 points, depending on course', al: 'BBB–A*AA, depending on course', pg: '2:1 = 60–70% from a 3-year degree, depending on your university', en: 'Yes: CBSE/ISC Class 12 English 55–80% by course, within 7 years', src: 'https://www.qmul.ac.uk/international-students/regions/south-asia/entry-requirements/india/' },
    'Newcastle University': { ug: 'Set per course; your counsellor confirms it', ib: '30–36 points, depending on course', al: 'ABB–AAA for most courses', pg: 'Set per course; your counsellor confirms it', en: 'Yes: CBSE/ISC Class 12 English 75%+, taken within 5 years', src: 'https://www.ncl.ac.uk/international/country/india/' },
    'Cardiff University': { ug: 'Typically about 78–81% across your best four subjects, by programme', ib: 'About 30–36 points, depending on course', al: 'ABB–AAA for most courses', pg: 'About 55–60% from a recognised university, by course', en: 'Yes: Class 12 English 70–75% by course (not for some health courses)', src: 'https://www.cardiff.ac.uk/study/international/your-country/asia/india/entry-requirements' }, // re-check
    'University of Liverpool': { ug: 'About 70–85% in your best four subjects (incl. English), by course and board', ib: 'Accepted for all courses; points set per programme', al: 'Set per programme', pg: '55% or CGPA 5.5/10 from a bachelor’s degree; some courses higher', en: 'Yes, undergraduate and Master’s: Class 12 English 75%+ (CBSE/CISCE) or 80%+ (state boards)', src: 'https://www.liverpool.ac.uk/international/countries/india.php' },
    "Queen's University Belfast": { ug: 'Typical offers 70% (BBC) to 85% (AAB), with 75%+ in key subjects', ib: 'About 30–36 points, depending on course', al: 'Mostly ABB–AAA; some courses BBB', pg: '2:1 equivalent: about 53–55% (CGPA 5.5–6.0), by institution', en: 'Not confirmed on its pages; your counsellor checks it', src: 'https://www.qub.ac.uk/Study/international-students/your-country/india/' } // re-check
  };
  var uniSheet = null;
  function buildSheet() {
    var el = document.createElement('div');
    el.className = 'uni-sheet';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'us-title');
    el.innerHTML =
      '<div class="us-bg" data-us-close></div>' +
      '<aside class="us-panel" data-lenis-prevent>' +
        '<button class="us-x" type="button" aria-label="Close details" data-us-close><svg class="icon"><use href="#i-x"/></svg></button>' +
        '<div class="us-head">' +
          '<div class="us-badges" data-us-badges></div>' +
          '<h3 id="us-title" data-us-name></h3>' +
          '<p class="us-loc"><svg class="icon icon-sm"><use href="#i-pin"/></svg><span data-us-loc></span></p>' +
        '</div>' +
        '<div class="us-body">' +
          '<dl class="us-facts" data-us-facts></dl>' +
          '<section class="us-block" data-us-prog-wrap><h4>Known for</h4><div class="us-chips" data-us-prog></div></section>' +
          '<section class="us-block us-entry"><h4>' + (UAE ? 'Entry from the UAE' : 'Entry from India') + '</h4><dl class="us-entry-list" data-us-entry></dl><p class="us-entry-note" data-us-entry-note></p></section>' +
          '<section class="us-block"><h4>How we help you get in</h4><ul class="us-help">' +
            '<li><svg class="icon icon-sm"><use href="#i-check"/></svg>Course and entry-requirement check against your profile</li>' +
            '<li><svg class="icon icon-sm"><use href="#i-check"/></svg>Personal Statement, references and documents</li>' +
            '<li><svg class="icon icon-sm"><use href="#i-check"/></svg>Scholarships, bursaries and education-loan options</li>' +
            '<li><svg class="icon icon-sm"><use href="#i-check"/></svg>CAS, Student visa and credibility-interview prep</li>' +
          '</ul></section>' +
          '<section class="us-block us-sl"><h4>Your shortlist <span data-us-count></span></h4><div class="us-sl-list" data-us-list></div><p class="us-sl-empty" data-us-empty>Nothing yet — add this university to start your list.</p></section>' +
        '</div>' +
        '<div class="us-foot">' +
          '<button class="btn btn-red us-go" type="button" data-us-go data-track="uni-sheet-shortlist"><span>Shortlist this university</span><svg class="icon icon-sm" aria-hidden="true"><use href="#i-arrow"/></svg></button>' +
          '<button class="btn btn-line us-heart" type="button" aria-pressed="false" data-us-heart><svg class="icon icon-sm"><use href="#i-heart"/></svg><span data-us-heart-label>Add to shortlist</span></button>' +
          '<button class="btn btn-maroon us-ask" type="button" data-us-ask data-track="uni-sheet-ask"><svg class="icon icon-sm" aria-hidden="true"><use href="#i-sparkle"/></svg><span>Ask Tutee AI about it</span></button>' +
        '</div>' +
      '</aside>';
    document.body.appendChild(el);
    var cur = null, opener = null, closeT = 0;
    function paintHeart() {
      var on = cur && isShort(cur.name), h = $('[data-us-heart]', el);
      h.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('[data-us-heart-label]', el).textContent = on ? 'Shortlisted' : 'Add to shortlist';
    }
    function paintList() {
      var list = $('[data-us-list]', el);
      list.innerHTML = '';
      ctx.shortlist.forEach(function (name) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'us-sl-item' + (cur && name === cur.name ? ' is-cur' : '');
        b.setAttribute('aria-label', 'Remove ' + name + ' from shortlist');
        b.innerHTML = '<svg class="icon icon-sm"><use href="#i-heart"/></svg><span>' + esc(name) + '</span><svg class="icon icon-sm us-rm"><use href="#i-x"/></svg>';
        b.addEventListener('click', function () { setShort(name, false); });
        list.appendChild(b);
      });
      $('[data-us-count]', el).textContent = ctx.shortlist.length ? '(' + ctx.shortlist.length + ')' : '';
      $('[data-us-empty]', el).hidden = ctx.shortlist.length > 0;
    }
    function fill(u) {
      cur = u;
      var parts = String(u.location || '').split(','), city = parts[0].trim(), nation = (parts[parts.length - 1] || '').trim();
      $('[data-us-name]', el).textContent = u.name;
      $('[data-us-loc]', el).textContent = u.location || '';
      // no ranking position: the data's `rank` is an internal order, not a
      // published league table (see universities-data.js), so it isn't shown
      $('[data-us-badges]', el).innerHTML = u.type ? '<span class="us-type">' + esc(u.type) + '</span>' : '';
      var facts = [['City', city], ['Nation', nation], ['Type', TYPE_INFO[u.type] || u.type || '—']];
      $('[data-us-facts]', el).innerHTML = facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('');
      var progs = String(u.programs || '').split(',').map(function (p) { return p.trim(); }).filter(Boolean);
      $('[data-us-prog]', el).innerHTML = progs.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('');
      $('[data-us-prog-wrap]', el).hidden = !progs.length;
      // entry from India & the UAE: the researched rows for the Russell Group,
      // a general note for everyone else. Fees are never quoted (README rule).
      // UAE schools teach A-levels, IB and CBSE alike, so those rows lead there.
      var e = UNI_ENTRY[u.name], c12 = e && ['Class 12 (CBSE / ISC)', e.ug], ib = e && ['IB Diploma', e.ib], al = e && ['A-levels', e.al];
      var rows = e ? (UAE ? [al, ib, c12] : [c12, ib, al]).concat([
        ['Master’s (Indian bachelor’s)', e.pg], ['English test waiver', e.en]
      ]) : [
        [UAE ? 'A-levels, IB or Class 12' : 'Class 12, IB or A-levels', 'Set per course; we check your marks against it'],
        ['English test waiver', UAE ? 'Some universities accept IGCSE, IB or Class 12 English instead of IELTS; we confirm it for this course' : 'Some universities accept Class 12 English instead of IELTS; we confirm it for this course']
      ];
      rows.push(['Tuition fees', 'Set per course and year; your counsellor sends the current fees in ' + (UAE ? 'AED' : 'INR')]);
      $('[data-us-entry]', el).innerHTML = rows.map(function (r, i) { return '<div' + (i === rows.length - 1 ? ' class="is-fee"' : '') + '><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
      var note = $('[data-us-entry-note]', el);
      note.innerHTML = e
        ? 'Typical published requirements, checked December 2026. Each course sets its own' + (UAE ? ', and UAE schools (CBSE, A-levels, IB) follow the same rules' : '') + '. Source: ' + esc(u.name) + '.'
        : 'Your counsellor checks this university’s current requirements for your course.';
      paintHeart(); paintList();
      $('.us-panel', el).scrollTop = 0;
    }
    function open(u, from) {
      clearTimeout(closeT);
      opener = from || document.activeElement;
      fill(u);
      el.hidden = false;
      lockScroll(true);
      void el.offsetWidth; // let the hidden → shown change land before the transition
      el.classList.add('is-open');
      if (hasGsap && !reduce) G.from($$('.us-head > *, .us-block', el), { y: 18, opacity: 0, stagger: 0.05, duration: 0.5, delay: 0.12, ease: 'expo.out', clearProps: 'transform,opacity' });
      setTimeout(function () { $('.us-x', el).focus({ preventScroll: true }); }, 60);
    }
    function close() {
      if (el.hidden) return;
      el.classList.remove('is-open');
      lockScroll(false);
      closeT = setTimeout(function () { el.hidden = true; }, reduce ? 0 : 420);
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    }
    $$('[data-us-close]', el).forEach(function (b) { b.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !el.hidden) close(); });
    $('[data-us-heart]', el).addEventListener('click', function () {
      if (!cur) return;
      setShort(cur.name, !isShort(cur.name));
      if (hasGsap && !reduce) G.fromTo($('[data-us-heart] .icon', el), { scale: 0.5 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    });
    // Dec 2026: "Shortlist this university" adds it (if it isn't already) and
    // takes the visitor to the form, where it shows as a shortlist chip; on
    // universities.html it carries the shortlist over to the home page's form.
    $('[data-us-go]', el).addEventListener('click', function () {
      if (!cur) return;
      var name = cur.name;
      if (!isShort(name)) setShort(name, true);
      opener = null;
      close();
      setTimeout(function () { goToForm('University Selection'); }, reduce ? 0 : 300);
    });
    // Nov 2026: instead of "Apply with my shortlist", the sheet hands this
    // university to Tutee AI, which opens and tells the visitor about it;
    // they can then ask their own questions. The form stays one tap away in the chat.
    $('[data-us-ask]', el).addEventListener('click', function () {
      if (!cur) return;
      var name = cur.name;
      opener = null;
      close();
      if (window.TC_askAbout) setTimeout(function () { window.TC_askAbout('Tell me about ' + name); }, reduce ? 0 : 300);
      else goToForm('University Selection');
    });
    onShortlist(function () { if (!el.hidden) { paintHeart(); paintList(); } });
    return { open: open, close: close };
  }
  function openUni(u, from) { if (!uniSheet) uniSheet = buildSheet(); uniSheet.open(u, from); }

  /* ================================================================= *
   * Student stories — a "wall of love": two columns of quote cards drift
   * past each other (rows on phones). The tracks are duplicated once so
   * the CSS loop (translate -50%) is seamless. Motion pauses on hover /
   * focus (CSS), off-screen, in background tabs and via the button; with
   * reduced motion the wall is a still grid.
   * ================================================================= */
  function initStories() {
    initReviewStage();
    var wall = $('[data-wall]');
    if (!wall) return;
    var toggle = $('[data-wall-toggle]'), icon = $('[data-wall-icon] use'), label = $('[data-wall-label]');
    if (reduce) { if (toggle) toggle.hidden = true; return; }
    $$('.wall-track', wall).forEach(function (track) {
      $$('.quote', track).forEach(function (q) { var c = q.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
    });
    wall.classList.add('is-moving');
    var paused = false, onscreen = true;
    function sync() { wall.classList.toggle('is-paused', paused || !onscreen || document.hidden); }
    if (toggle) toggle.addEventListener('click', function () {
      paused = !paused;
      toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
      icon.setAttribute('href', paused ? '#i-play' : '#i-pause');
      label.textContent = paused ? 'Play stories' : 'Pause stories';
      sync();
    });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onscreen = es[0].isIntersecting; sync(); }).observe(wall);
    var phone = window.innerWidth <= 760;
    if (hasGsap) G.from($$('.wall-col', wall), { y: phone ? 20 : 60, opacity: 0, stagger: phone ? 0.08 : 0.15, duration: phone ? 0.6 : 1.1, ease: 'expo.out', scrollTrigger: { trigger: wall, start: phone ? 'top 98%' : 'top 85%', once: true } });
  }

  // reviews as postcards: the one on show sits in front (slot 0); the rest
  // lie in a pile beside it (desktop) or in a fanned row under it, and a
  // click on one brings it to the front. Each stays up
  // for a time that follows its length (the red line fills meanwhile), then
  // the next comes forward. Hover, keyboard focus, Pause, a hidden tab or
  // scrolling away stop it; reduced motion starts paused. A swipe on the
  // card moves one review; arrow keys move through the pile.
  function initReviewStage() {
    var stage = $('[data-rv-pc]');
    if (!stage) return;
    var cards = $$('.pc', stage), n = cards.length;
    if (!n) return;
    var play = $('[data-rv-play]', stage), bar = $('.rv-prog i', stage);
    var cur = 0, userPaused = reduce, onscreen = false, settle = 0;
    // a few px over is only the last line's spacing: no fade for that
    function clip(q) { q.classList.toggle('is-clipped', q.scrollHeight - q.clientHeight - q.scrollTop > 8); }
    function front() { return $('blockquote', cards[cur]); }
    // the message fills its card: the largest size (up to a cap) at which
    // the whole review fits, so a short review leaves no empty card
    function fit(q) {
      if (!q) return;
      fitSize(q);
      // what is left (less than a line) goes into the line spacing
      spread(q);
    }
    // on phones the card grows with its review instead (mobile.css)
    function isPhone() { return window.innerWidth < 760; }
    function fitSize(q) {
      if (isPhone()) { q.style.fontSize = ''; return; }
      var w = window.innerWidth, lo = 13, hi = w < 760 ? 24 : (w < 1024 ? 30 : 32);
      q.style.lineHeight = '';
      q.style.fontSize = hi + 'px';
      if (q.scrollHeight <= q.clientHeight) return;
      while (hi - lo > 0.5) {
        var mid = (lo + hi) / 2;
        q.style.fontSize = mid + 'px';
        if (q.scrollHeight <= q.clientHeight) lo = mid; else hi = mid;
      }
      q.style.fontSize = lo + 'px';
    }
    function spread(q) {
      // the largest line spacing (up to 1.65) at which the text still fits
      q.style.lineHeight = '';
      if (isPhone()) return;
      var fs = parseFloat(q.style.fontSize), lo = parseFloat(getComputedStyle(q).lineHeight) / fs, hi = 1.65;
      if (!(lo > 0) || lo >= hi) return;
      q.style.lineHeight = hi;
      if (q.scrollHeight <= q.clientHeight) return;
      while (hi - lo > 0.01) {
        var mid = (lo + hi) / 2;
        q.style.lineHeight = mid;
        if (q.scrollHeight <= q.clientHeight) lo = mid; else hi = mid;
      }
      q.style.lineHeight = lo.toFixed(3);
    }
    // Dec 2026 (performance): the reviews section is skipped by the browser
    // (content-visibility: auto in uk.css) until it nears the screen, and the
    // scripts now start after the first paint, when it already is. Measured
    // while skipped, every size "fits" and the text came out at the largest
    // size, far too big for its card. So the front card is fitted:
    //  - after load, while the page is idle and the visitor is not
    //    scrolling (warm-up, below), with the section rendered just for the
    //    measuring, in three short steps (~190 ms on a slow phone in one go);
    //    only while the section is still below the screen, so nothing in
    //    view moves (the browser keeps the section's real height, which it
    //    would otherwise take when the visitor got there);
    //  - otherwise, once the browser starts rendering the section, a little
    //    before it scrolls into view, just after that frame is drawn.
    // The cards have a fixed size: nothing else on the page moves.
    var near = false, watch = false, sec = stage.closest('section, .site-footer');
    var fitted = { w: 0, k: -1 }, wq = null;
    function isFitted() { return fitted.w === window.innerWidth && fitted.k === cur; }
    // (a re-measure asked for while the section is skipped, e.g. on a resize,
    // waits for the section to be rendered again)
    function skipped() { return watch && !stage.checkVisibility({ contentVisibilityAuto: true }); }
    function refit() { if (!near) return; if (skipped()) { near = false; return; } var q = front(); if (q) { fit(q); clip(q); fitted.w = window.innerWidth; fitted.k = cur; } }
    function goNear() {
      if (near) return;
      near = true;
      if (cur) paintNames();
      if (isFitted()) return;
      var ric = window.requestIdleCallback || function (fn) { return setTimeout(fn, 0); };
      requestAnimationFrame(function () { ric(refit, { timeout: 600 }); });
    }
    var tries = 0;
    function warmStart() {
      wq = null;
      if (near || isFitted() || sec.getBoundingClientRect().top < window.innerHeight) return;
      var q = front(); if (!q) return;
      // not before the reviews' font is in: the size depends on it (laying
      // the section out, just before, is what asks for it); false = try
      // again at the next quiet moment
      var cs = getComputedStyle(q), font = cs.fontStyle + ' ' + cs.fontWeight + ' 16px ' + cs.fontFamily;
      if (document.fonts && document.fonts.check && !document.fonts.check(font)) {
        if (!tries && document.fonts.load) document.fonts.load(font).catch(function () {});
        return ++tries < 20 ? false : undefined;
      }
      sec.style.contentVisibility = 'visible';
      void q.scrollHeight;
      wq = q;
    }
    function warmSize() { if (wq) { fitSize(wq); fitted.w = window.innerWidth; } }
    function warmEnd() {
      if (!wq) return;
      spread(wq); clip(wq);
      sec.style.contentVisibility = '';
      fitted.k = wq === front() ? cur : -1; wq = null;
    }
    var skips = sec && window.CSS && CSS.supports('content-visibility', 'auto') && getComputedStyle(sec).contentVisibility === 'auto';
    if (!skips) near = true;   // nothing is skipped: measured straight away, as before
    else {
      warmJobs.push({ sec: sec, steps: [warmStart, warmSize, warmEnd] });
      if ('oncontentvisibilityautostatechange' in sec && stage.checkVisibility) {
        watch = true;
        sec.addEventListener('contentvisibilityautostatechange', function (e) { if (!e.skipped) goNear(); });
        // already being rendered (e.g. the page opened or was refreshed here)
        if (stage.checkVisibility({ contentVisibilityAuto: true })) near = true;
      } else if ('IntersectionObserver' in window) {
        // older engines: once it is on screen, then on the next frame
        var nio = new IntersectionObserver(function (es) {
          if (!es[es.length - 1].isIntersecting) return;
          nio.disconnect(); requestAnimationFrame(goNear);
        });
        nio.observe(stage);
      } else near = true;
    }
    // phones: one large postcard at a time, chosen by the student's name
    // (the buttons carry data-k, so the click handler below moves the pile)
    var names = document.createElement('div');
    names.className = 'rv-names'; names.setAttribute('role', 'group'); names.setAttribute('aria-label', 'Choose a review');
    cards.forEach(function (c, k) {
      var b = document.createElement('button'), t = $('.pc-tag b', c);
      b.type = 'button'; b.setAttribute('data-k', k); b.textContent = t ? t.textContent : 'Review ' + (k + 1);
      names.appendChild(b);
    });
    stage.insertBefore(names, stage.firstChild);
    function paintNames() {
      $$('button', names).forEach(function (b, k) {
        b.setAttribute('aria-pressed', k === cur ? 'true' : 'false');
        // keep the chosen name in view in its row (never scrolls the page). Not
        // measured at start-up: the first name is chosen and the row is at its
        // left edge already, and measuring laid out the whole skipped section
        if (k === cur && near && names.scrollWidth > names.clientWidth) names.scrollTo({ left: b.offsetLeft - (names.clientWidth - b.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      });
    }
    function show(i, focus) {
      cur = (i + n) % n;
      paintNames();
      cards.forEach(function (c, k) {
        var slot = (k - cur + n) % n, face = $('.pc-face', c);
        c.setAttribute('data-slot', slot);
        face.inert = !!slot;
        if (slot) face.setAttribute('aria-hidden', 'true'); else face.removeAttribute('aria-hidden');
        $('.pc-hit', c).hidden = !slot;
      });
      // longer reviews stay up longer: 6s plus about 1s per 60 characters
      var q = front();
      stage.style.setProperty('--rv-dur', Math.round(6000 + (q ? q.textContent.length : 200) * 16) + 'ms');
      // (restarting the line needs a reflow; the first start does not)
      if (bar.classList.contains('is-run')) { bar.classList.remove('is-run'); void bar.offsetWidth; }
      bar.classList.add('is-run');
      if (q && near) { q.scrollTop = 0; if (skipped()) near = false; else { fit(q); clip(q); fitted.w = window.innerWidth; fitted.k = cur; } }
      // measure again once the card has settled in front
      clearTimeout(settle); settle = setTimeout(refit, 900);
      // keep keyboard focus in the pile: on the card that is next in line
      if (focus) $('.pc-hit', cards[(cur + 1) % n]).focus();
    }
    stage.addEventListener('click', function (e) {
      var t = e.target.closest('[data-k]');
      if (t && stage.contains(t)) { var k = +t.getAttribute('data-k'); if (k !== cur) show(k); }
    });
    bar.addEventListener('animationend', function () { show(cur + 1); });
    $('.pc-board', stage).addEventListener('keydown', function (e) {
      var to = { ArrowRight: cur + 1, ArrowDown: cur + 1, ArrowLeft: cur - 1, ArrowUp: cur - 1, Home: 0, End: n - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); show(to, true);
    });
    cards.forEach(function (c) { var q = $('blockquote', c); if (q) q.addEventListener('scroll', function () { clip(q); }, { passive: true }); });
    // swipe on the card (touch, pen): left = next, right = previous
    var board = $('.pc-board', stage), sx = null, sy = 0;
    board.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; sx = e.clientX; sy = e.clientY; }, { passive: true });
    board.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    board.addEventListener('pointercancel', function () { sx = null; });
    // pause / play
    function sync() { stage.classList.toggle('is-paused', userPaused || !onscreen || document.hidden); }
    function paintPlay() {
      if (!play) return;
      play.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      $('use', play).setAttribute('href', userPaused ? '#i-play' : '#i-pause');
      play.setAttribute('aria-label', userPaused ? 'Play reviews' : 'Pause reviews');
    }
    if (play) play.addEventListener('click', function () { userPaused = !userPaused; paintPlay(); sync(); });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { onscreen = es[0].isIntersecting; sync(); }, { threshold: 0.35 }).observe(stage);
    } else onscreen = true;
    var rq = 0;
    window.addEventListener('resize', function () { cancelAnimationFrame(rq); rq = requestAnimationFrame(refit); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    paintPlay(); sync();
    show(0);
  }

  /* ================================================================= *
   * FAQ: GSAP height accordion + topic tabs (sliding pill) + live search.
   * Filtering only shows/hides questions — answers open on tap.
   * ================================================================= */
  // wrap every match of re in the text nodes under el with <mark>
  function markText(el, re) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      re.lastIndex = 0;
      if (!re.test(t.nodeValue)) return;
      var span = document.createElement('span');
      span.innerHTML = esc(t.nodeValue).replace(re, '<mark>$1</mark>');
      while (span.firstChild) t.parentNode.insertBefore(span.firstChild, t);
      t.parentNode.removeChild(t);
    });
  }
  function initFaq() {
    var items = $$('[data-faq] .faq-item'), input = $('[data-faq-search]'), empty = $('[data-faq-empty]');
    if (!items.length) return;
    var tabs = $('[data-faq-topics]'), pill = $('[data-faq-pill]'), topics = $$('[data-topic]', tabs), topic = 'all';
    var anim = hasGsap && !reduce;
    function setOpen(it, on, instant) {
      var a = $('.faq-a', it), q = $('.faq-q', it);
      if (on === it.classList.contains('is-open')) return;
      it.classList.toggle('is-open', on);
      q.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (anim && !instant) G.fromTo(a, { height: on ? 0 : a.offsetHeight }, { height: on ? 'auto' : 0, duration: 0.5, ease: 'expo.out', onComplete: function () { if (hasGsap) ScrollTrigger.refresh(); } });
      else if (hasGsap) G.set(a, { clearProps: 'height' });
    }
    function movePill(instant) {
      var b = $('[aria-pressed="true"]', tabs);
      if (!pill || !b) return;
      if (instant) pill.style.transition = 'none';
      pill.style.width = b.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + b.offsetLeft + 'px)';
      if (instant) { void pill.offsetWidth; pill.style.transition = ''; }
    }
    items.forEach(function (it) {
      var q = $('.faq-q', it);
      it._q = $('.faq-t', it).textContent; it._a = $('.faq-a', it).textContent; it._aHTML = $('.faq-a', it).innerHTML;
      it._topics = (it.getAttribute('data-topic') || '').split(/\s+/);
      q.addEventListener('click', function () {
        var on = !it.classList.contains('is-open');
        items.forEach(function (o) { if (o !== it) setOpen(o, false); });
        setOpen(it, on);
      });
    });
    function filter(collapse) {
      var t = input ? input.value.trim() : '', shown = [], re = t ? new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig') : null;
      items.forEach(function (it) {
        var okTopic = topic === 'all' || it._topics.indexOf(topic) !== -1;
        var okText = !t || (it._q + ' ' + it._a).toLowerCase().indexOf(t.toLowerCase()) !== -1;
        it.hidden = !(okTopic && okText);
        if (it.hidden || collapse) setOpen(it, false, true);
        if (!it.hidden) shown.push(it);
        $('.faq-t', it).innerHTML = re ? esc(it._q).replace(re, '<mark>$1</mark>') : esc(it._q);
        // answers keep their source links: marks go into the text only
        var a = $('.faq-a', it);
        a.innerHTML = it._aHTML;
        if (re) markText(a, re);
      });
      if (anim && collapse) G.from(shown, { y: 16, opacity: 0, stagger: 0.04, duration: 0.45, ease: 'expo.out' });
      if (empty) empty.hidden = shown.length > 0;
      if (hasGsap) ScrollTrigger.refresh();
    }
    topics.forEach(function (b) {
      b.addEventListener('click', function () {
        topic = b.getAttribute('data-topic');
        topics.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        movePill(false);
        if (b.scrollIntoView && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - 40, behavior: reduce ? 'auto' : 'smooth' });
        filter(true);
      });
    });
    if (input) input.addEventListener('input', function () { filter(false); });
    var pillSoon = near(tabs, function () { movePill(true); });
    pillSoon();
    window.addEventListener('resize', pillSoon);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(pillSoon);
  }

  /* ================================================================= *
   * Custom dropdowns — every native <select> becomes a styled listbox
   * (button + floating panel). The native select stays in the form as the
   * source of truth: picking an option sets it and fires "change", and code
   * that sets select.value repaints the button. Long lists get a filter
   * box. Keyboard: arrows, Home/End, Enter, Esc, Tab, type-ahead. The panel
   * lives on <body> (position: fixed) so no parent's overflow can clip it,
   * and it opens upwards when there's no room below.
   * ================================================================= */
  /* Country flags: small SVG images from flagcdn.com (every system draws
     them; emoji flags don't exist on Windows). ~1 KB each, loaded only
     for the button and for list rows as the list is opened. */
  function flagHTML(iso, eager) {
    if (!iso) return '';
    var c = iso.toLowerCase();
    return '<img class="dd-flag" src="https://flagcdn.com/' + c + '.svg" width="22" height="16" alt="" aria-hidden="true" decoding="async"' + (eager ? '' : ' loading="lazy"') + '>';
  }
  var ddOpen = null, ddSeq = 0;
  function initDropdowns() {
    // data-defer-dd: another script fills the options first, then calls TC.enhanceSelect
    $$('select:not([data-native]):not([data-defer-dd])').forEach(enhanceSelect);
    // Only a new width (rotation, window resize) closes an open list. A phone's
    // keyboard changes the height alone: closing on that shut the list the
    // moment it opened, so the country code could not be changed.
    var width = window.innerWidth;
    window.addEventListener('resize', function () {
      var turned = window.innerWidth !== width; width = window.innerWidth;
      if (ddOpen) { if (turned) ddOpen.close(false); else ddOpen.place(); }
    });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { if (ddOpen) ddOpen.place(); });
    window.addEventListener('scroll', function () { if (ddOpen) ddOpen.place(true); }, { passive: true });
    document.addEventListener('pointerdown', function (e) { if (ddOpen && !e.target.closest('.dd-panel, .dd-btn')) ddOpen.close(false); });
  }
  // A list whose options have changed (the call times, reach.js) is built again
  // from a clean copy of the select, as the enhanced one keeps its first options.
  function refreshSelect(sel) {
    var wrap = sel.closest('.dd'), btn = wrap && $('.dd-btn', wrap);
    if (!btn) return;   // not enhanced yet: start-up will use the new options
    var panel = document.getElementById(btn.getAttribute('aria-controls')), fresh = sel.cloneNode(true), label = $('label[for="' + btn.id + '"]');
    fresh.value = sel.value;
    fresh.classList.remove('dd-native'); fresh.removeAttribute('aria-hidden'); fresh.removeAttribute('tabindex');
    if (panel) panel.closest('.dd-panel').remove();
    if (label) label.setAttribute('for', sel.id);
    wrap.parentNode.replaceChild(fresh, wrap);
    enhanceSelect(fresh);
  }
  function enhanceSelect(sel) {
    var id = 'dd' + (++ddSeq);
    var wrap = document.createElement('div');
    wrap.className = 'dd';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('dd-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');

    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'dd-btn'; btn.id = id + '-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', id + '-list');
    btn.innerHTML = '<span class="dd-val" id="' + id + '-val"></span><svg class="icon icon-sm dd-chev" aria-hidden="true"><use href="#i-down"/></svg>';
    wrap.insertBefore(btn, sel);

    // label: <label for=…> moves to the button; a wrapping <label> already labels it
    var label = sel.id ? $('label[for="' + sel.id + '"]') : null, labelId = '';
    if (label) {
      label.id = label.id || id + '-label'; labelId = label.id;
      label.setAttribute('for', btn.id);
      btn.setAttribute('aria-labelledby', labelId + ' ' + id + '-val');
    } else if (sel.closest('label')) {
      // a wrapping <label>: name the button "label text + current value", like the case above,
      // so the accessible name contains the visible text (WCAG 2.5.3)
      var lab = sel.closest('label'), first = lab.firstChild;
      if (first && first.textContent.trim()) {
        if (first.nodeType === 3) { var lt = document.createElement('span'); lt.textContent = first.textContent; lab.replaceChild(lt, first); first = lt; }
        first.id = first.id || id + '-lt';
        btn.setAttribute('aria-labelledby', first.id + ' ' + id + '-val');
      } else btn.setAttribute('aria-label', 'Choose');
    }

    var opts = Array.prototype.slice.call(sel.options);
    var rich = sel.getAttribute('data-rich') === 'country', wide = !!sel.closest('.dir-f');
    if (rich) wrap.classList.add('dd-rich');
    var long = opts.length > 12;
    var hint = rich ? 'Search country or code' : 'Type to search';
    var panel = document.createElement('div');
    panel.className = 'dd-panel'; panel.hidden = true;
    panel.setAttribute('data-lenis-prevent', '');
    panel.innerHTML = (long ? '<div class="dd-search"><svg class="icon icon-sm" aria-hidden="true"><use href="#i-search"/></svg><input type="text" placeholder="' + hint + '" aria-label="Search options" autocomplete="off" spellcheck="false"></div>' : '') +
      '<ul class="dd-list" role="listbox" id="' + id + '-list" tabindex="-1"></ul><p class="dd-empty">No matches</p>';
    document.body.appendChild(panel);
    var list = $('.dd-list', panel), search = $('input', panel), host = search || list;
    if (labelId) list.setAttribute('aria-labelledby', labelId); else list.setAttribute('aria-label', btn.getAttribute('aria-label') || 'Options');
    if (search) { search.setAttribute('role', 'combobox'); search.setAttribute('aria-controls', list.id); search.setAttribute('aria-expanded', 'true'); }

    // <optgroup>s get a heading row (not an option) above their first option
    // Dec 2026 (performance): the rows are written as one piece of HTML (one
    // parse instead of one per row: the three form lists took ~40 ms, ~160 ms
    // on a slow phone, at start-up) and share two listeners on the list.
    var groups = [], rows = '';
    opts.forEach(function (o, i) {
      var g = o.parentNode.tagName === 'OPTGROUP' ? o.parentNode : null;
      if (g && o === g.querySelector('option')) {
        rows += '<li class="dd-group" role="presentation">' + esc(g.label) + '</li>';
        groups.push({ el: null, label: g.label, from: i, to: i + g.querySelectorAll('option').length - 1 });
      }
      rows += '<li id="' + id + '-o' + i + '" class="dd-opt' + (rich ? ' dd-opt-rich' : '') + '" role="option"' + (o.hasAttribute('data-placeholder') ? ' hidden' : '') + '>' + (rich
        ? flagHTML(o.getAttribute('data-iso')) + '<span class="dd-name">' + esc(o.text) + '</span><span class="dd-dial">' + esc(o.value) + '</span><svg class="icon icon-sm" aria-hidden="true"><use href="#i-check"/></svg>'
        : '<span>' + esc(o.text) + '</span><svg class="icon icon-sm" aria-hidden="true"><use href="#i-check"/></svg>') + '</li>';
    });
    list.insertAdjacentHTML('beforeend', rows);
    var items = $$('.dd-opt', list);
    $$('.dd-group', list).forEach(function (gh, k) { groups[k].el = gh; });
    items.forEach(function (li, i) { li._i = i; if (opts[i].hasAttribute('data-placeholder')) li._ph = true; });
    function rowOf(e) { var li = e.target.closest && e.target.closest('.dd-opt'); return li && li.parentNode === list ? li : null; }
    list.addEventListener('click', function (e) { var li = rowOf(e); if (li) { pick(li._i); close(true); } });
    list.addEventListener('pointermove', function (e) { var li = rowOf(e); if (li && active !== li._i) setActive(li._i, false); });

    var active = -1, isOpen = false, buf = '', bufT = 0;
    function sync() {
      var o = sel.options[sel.selectedIndex];
      if (rich && o) $('.dd-val', btn).innerHTML = flagHTML(o.getAttribute('data-iso'), true) + '<span>' + esc(o.value) + '</span>';
      else $('.dd-val', btn).textContent = o ? o.text : '';
      wrap.classList.toggle('is-placeholder', !!(o && o.hasAttribute('data-placeholder')));
      items.forEach(function (li, i) { li.setAttribute('aria-selected', i === sel.selectedIndex ? 'true' : 'false'); });
    }
    function pick(i) {
      if (sel.selectedIndex !== i) { sel.selectedIndex = i; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      sync();
    }
    function visible() { return items.map(function (li, i) { return li.hidden ? -1 : i; }).filter(function (i) { return i >= 0; }); }
    function setActive(i, scroll) {
      active = i;
      items.forEach(function (li, k) { li.classList.toggle('is-active', k === i); });
      [list, host].forEach(function (h) { if (i >= 0) h.setAttribute('aria-activedescendant', items[i].id); else h.removeAttribute('aria-activedescendant'); });
      if (scroll && i >= 0) {
        var li = items[i], top = li.offsetTop - list.offsetTop, bottom = top + li.offsetHeight;
        if (top < list.scrollTop) list.scrollTop = top;
        else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
      }
    }
    function place(onScroll) {
      var r = btn.getBoundingClientRect(), vh = window.innerHeight, vw = document.documentElement.clientWidth;
      if (onScroll && (r.bottom < 0 || r.top > vh)) { close(false); return; }
      // the part of the screen the keyboard leaves free
      var vv = window.visualViewport, seen = vv && vv.scale < 1.01, vt = seen ? vv.offsetTop : 0, vb = seen ? Math.min(vh, vt + vv.height) : vh;
      var top = Math.min(r.top, vb), bottom = Math.max(r.bottom, vt);
      var below = vb - bottom - 12, above = top - vt - 12, up = below < 220 && above > below;
      // country picker and the directory filters have long option names
      var w = Math.max(r.width, rich || wide ? Math.min(wide ? 340 : 330, vw - 16) : 256);
      panel.style.width = w + 'px';
      panel.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px';
      panel.style.maxHeight = Math.max(150, Math.min(long ? 340 : 320, up ? above : below)) + 'px';
      if (up) { panel.style.top = 'auto'; panel.style.bottom = (vh - top + 6) + 'px'; }
      else { panel.style.bottom = 'auto'; panel.style.top = (bottom + 6) + 'px'; }
      panel.classList.toggle('is-up', up);
    }
    function filter(q) {
      q = q.trim().toLowerCase();
      items.forEach(function (li, i) {
        var hay = (opts[i].text + ' ' + (rich ? opts[i].value + ' ' + opts[i].value.slice(1) + ' ' + (opts[i].getAttribute('data-iso') || '') : '')).toLowerCase();
        li.hidden = li._ph || (!!q && hay.indexOf(q) === -1);
      });
      var v = visible();
      // a group heading shows only while one of its options does
      groups.forEach(function (g) { g.el.hidden = !v.some(function (i) { return i >= g.from && i <= g.to; }); });
      panel.classList.toggle('is-empty', !v.length);
      setActive(v.length ? v[0] : -1, true);
    }
    function open() {
      if (ddOpen && ddOpen !== api) ddOpen.close(false);
      isOpen = true; ddOpen = api;
      if (search) { search.value = ''; filter(''); }
      panel.hidden = false;
      wrap.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      place();
      setActive(items[sel.selectedIndex] && !items[sel.selectedIndex].hidden ? sel.selectedIndex : (visible()[0] === undefined ? -1 : visible()[0]), true);
      // nothing chosen yet and a starting group is set (data-dd-start, e.g. the
      // UAE group for a +971 number): open with that group at the top
      var start = sel.getAttribute('data-dd-start'), sg = start && groups.filter(function (g) { return g.label === start; })[0];
      if (sg && (!sel.value || sel.options[sel.selectedIndex].hasAttribute('data-placeholder'))) {
        setActive(sg.from, false);
        list.scrollTop = sg.el.offsetTop - list.offsetTop;
      }
      // on a touch screen the list opens without the keyboard; tapping the
      // search box brings it up
      (window.matchMedia('(pointer: coarse)').matches ? list : host).focus({ preventScroll: true });
    }
    function close(focusBtn) {
      if (!isOpen) return;
      isOpen = false;
      if (ddOpen === api) ddOpen = null;
      panel.hidden = true;
      wrap.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      if (focusBtn) btn.focus({ preventScroll: true });
    }
    var api = { close: close, place: place };

    btn.addEventListener('click', function () { if (isOpen) close(true); else open(); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); }
    });
    panel.addEventListener('keydown', function (e) {
      var v = visible(), k = v.indexOf(active);
      if (e.key === 'ArrowDown') { e.preventDefault(); if (v.length) setActive(v[Math.min(v.length - 1, k + 1)], true); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (v.length) setActive(v[Math.max(0, k - 1)], true); }
      else if ((e.key === 'Home' || e.key === 'End') && e.target === list) { e.preventDefault(); if (v.length) setActive(e.key === 'Home' ? v[0] : v[v.length - 1], true); }
      else if (e.key === 'Enter' || (e.key === ' ' && e.target === list)) { e.preventDefault(); if (active >= 0) { pick(active); close(true); } }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (e.key === 'Tab') { e.preventDefault(); close(true); }
      else if (e.target === list && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // type-ahead
        clearTimeout(bufT); buf += e.key.toLowerCase(); bufT = setTimeout(function () { buf = ''; }, 600);
        var hit = v.filter(function (i) { return opts[i].text.toLowerCase().indexOf(buf) === 0; })[0];
        if (hit !== undefined) setActive(hit, true);
      }
    });
    panel.addEventListener('focusout', function (e) { if (isOpen && !panel.contains(e.relatedTarget) && e.relatedTarget !== btn && e.relatedTarget) close(false); });
    if (search) search.addEventListener('input', function () { filter(search.value); });

    // keep the button in step with the native select
    var desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    if (desc && desc.set) Object.defineProperty(sel, 'value', { configurable: true, get: function () { return desc.get.call(this); }, set: function (v) { desc.set.call(this, v); sync(); } });
    sel.addEventListener('change', sync);
    if (sel.form) sel.form.addEventListener('reset', function () { setTimeout(sync, 0); });
    sync();
  }

  /* ================================================================= *
   * Hero boarding pass: three picks are added to the enquiry, then the
   * visitor lands on step 2 of the form (their details).
   * ================================================================= */
  function initHeroPass() {
    var pass = $('[data-hero-pass]');
    if (!pass) return;
    var sels = $$('[data-pass]', pass);
    sels.forEach(function (s) { s.addEventListener('change', function () { ctx[s.getAttribute('data-pass')] = s.value; renderCarry(); }); });
    pass.addEventListener('submit', function (e) {
      e.preventDefault();
      sels.forEach(function (s) { ctx[s.getAttribute('data-pass')] = s.value; });
      renderCarry();
      if (wiz) wiz.go(ctx.study_level || ctx.intake || ctx.funding ? 2 : 1, true);
      goToForm('Eligibility check');
    });
  }

  /* Scholarships: hover, focus or tap a panel to open it. */
  function initGrants() {
    var box = $('[data-grants]');
    if (!box) return;
    var panels = $$('.gp', box);
    function open(p) { panels.forEach(function (o) { o.classList.toggle('is-active', o === p); }); }
    panels.forEach(function (p, i) {
      p.addEventListener('click', function () { open(p); });
      p.addEventListener('focus', function () { open(p); });
      if (fine) p.addEventListener('pointerenter', function () { open(p); });
      p.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        panels[(i + d + panels.length) % panels.length].focus();
      });
    });
  }

  /* ================================================================= *
   * Consultation form: two steps (your plans → your details). Without JS
   * both steps show one after the other.
   * ================================================================= */
  var wiz = null, bpPaint = function () {};

  /* Consultation boarding pass: the stub mirrors the form as it's filled in. */
  function initBoardingPass() {
    var form = $('form[data-lead-form]'), box = $('[data-bp]');
    if (!form || !box) return;
    var map = { name: '#f-name', state: '#f-state', shortlist: '#f-short', topic: '[data-destination-input]' };
    var dds = $$('[data-bp-k]', box);
    function text(k) {
      var el = $(map[k], form);
      if (!el) return '';
      // Topic: the hidden destination field set by the button the visitor came
      // from ("Education Loan (UK)"), shown without the country tag
      if (k === 'topic') { var v = el.value.trim(); return v && v !== 'General UK Inquiry' ? v.replace(/\s*\(UK\)$/, '') : ''; }
      if (el.tagName === 'SELECT') {
        var o = el.options[el.selectedIndex];
        return o && o.value && o.value !== 'General UK Inquiry' ? o.text : '';
      }
      // once the form is completed it is empty: the stub keeps the sender's name
      var sent = k === 'name' && !el.value.trim() && leadDone();
      return sent ? String(sent.name || '').trim() : el.value.trim();
    }
    function paint() {
      dds.forEach(function (dd) {
        var empty = dd.getAttribute('data-empty'), t = text(dd.getAttribute('data-bp-k')) || empty;
        if (dd.textContent === t) return;
        dd.textContent = t;
        dd.classList.toggle('is-empty', t === empty);
        if (!reduce) { dd.classList.remove('is-pop'); void dd.offsetWidth; dd.classList.add('is-pop'); }
      });
    }
    dds.forEach(function (dd) { dd.classList.toggle('is-empty', dd.textContent === dd.getAttribute('data-empty')); });
    form.addEventListener('input', paint);
    form.addEventListener('change', paint);
    form.addEventListener('reset', function () { setTimeout(paint, 0); });
    bpPaint = paint;
    paint();
  }

  function initWizard() {
    var form = $('form[data-lead-form]');
    if (!form || !$('[data-wiz="2"]', form)) return;
    var steps = $$('[data-wiz]', form), dots = $$('[data-wiz-dot]', form), bar = $('[data-wiz-bar]', form), cur = 1;
    function go(n, instant) {
      var from = steps[cur - 1], to = steps[n - 1], dir = n > cur ? 1 : -1;
      cur = n; wiz.step = n;
      dots.forEach(function (d) { var k = +d.getAttribute('data-wiz-dot'); d.classList.toggle('is-on', k === n); d.classList.toggle('is-done', k < n); });
      if (bar) bar.style.transform = 'scaleX(' + n / steps.length + ')';
      steps.forEach(function (s) { s.classList.toggle('is-on', s === to); });
      if (hasGsap && !reduce && !instant && from !== to) G.fromTo(to, { x: 40 * dir, opacity: 0 }, { x: 0, opacity: 1, duration: 0.55, ease: 'expo.out', clearProps: 'x,opacity' });
      if (hasGsap) ScrollTrigger.refresh();
    }
    function focusFirst() {
      var f = $('.wiz-step.is-on .dd-btn, .wiz-step.is-on input:not([type="hidden"]):not([tabindex="-1"])', form);
      if (f) f.focus({ preventScroll: true });
    }
    // Continue / Back: the new step's heading takes focus (screen readers hear
    // where they are) and the top of the form comes back into view if the
    // step change left it above or below the screen
    function enter(n) {
      go(n);
      var h = $('.wiz-step.is-on > legend', form);
      if (h) h.focus({ preventScroll: true });
      var top = form.getBoundingClientRect().top, head = $('[data-header]');
      var hh = head ? head.offsetHeight : 70;
      if (top < hh || top > window.innerHeight * 0.6) scrollToEl(form, -(hh + 12));
    }
    // step 1's required answers only (initForm adds the study-level check)
    wiz = { go: go, focus: focusFirst, step: 1, check: function () { return true; } };
    $('[data-wiz-next]', form).addEventListener('click', function () { if (wiz.check()) enter(2); });
    $('[data-wiz-back]', form).addEventListener('click', function () { enter(1); });
    $$('select[data-ctx]', form).forEach(function (s) { s.addEventListener('change', function () { ctx[s.getAttribute('data-ctx')] = s.value; }); });
    go(1, true);
  }

  /* ================================================================= *
   * Contact checks for step 2 of the form ("smart validation"):
   *   name  — letters, at least two characters
   *   phone — length (and leading digit where it is fixed) for the chosen
   *           country; a pasted country code or trunk 0 is stripped
   *   email — format, a "did you mean …?" for common domain typos, and a
   *           server check that the domain can actually receive mail
   * Fields are checked when you leave them, then live as you correct them.
   * ================================================================= */
  var PHONE_RULES = {
    '+91': [10, 10, /^[6-9]/, 'Indian mobile numbers start with 6, 7, 8 or 9.'],
    '+44': [9, 10, /^[1-37]/, 'UK numbers have 10 digits after +44 (mobiles start with 7).'], '+1': [10, 10, /^[2-9]/],
    '+971': [8, 9, /^[2-9]/], '+61': [9, 9, /^[2-478]/, 'Australian numbers start with 2, 3, 4, 7 or 8 (mobiles with 4).'], '+65': [8, 8, /^[689]/],
    '+60': [9, 10], '+64': [8, 10], '+353': [9, 9], '+49': [10, 11], '+33': [9, 9], '+966': [9, 9],
    '+974': [8, 8], '+965': [8, 8], '+968': [8, 8], '+92': [10, 10], '+94': [9, 9], '+977': [10, 10],
    '+880': [10, 10, /^1/, 'Bangladeshi mobile numbers start with 1.'], '+63': [10, 10], '+62': [9, 12], '+86': [11, 11, /^1/, 'Chinese mobile numbers start with 1.'], '+81': [10, 10], '+82': [9, 10],
    '+27': [9, 9], '+234': [10, 10], '+254': [9, 9], '+20': [10, 10], '+90': [10, 10], '+7': [10, 10],
    '+39': [9, 11], '+34': [9, 9], '+31': [9, 9], '+55': [10, 11], '+52': [10, 10], '+230': [7, 8]
  };
  function checkName(v) {
    v = v.trim();
    if (!v) return { ok: false, msg: 'Enter your full name.' };
    if (v.replace(/[^A-Za-zÀ-ɏऀ-ॿ]/g, '').length < 2) return { ok: false, msg: 'Enter your full name using letters.' };
    if (/\d/.test(v)) return { ok: false, msg: 'Names can’t contain numbers.' };
    return { ok: true };
  }
  function checkPhone(code, raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (!d) return { ok: false, msg: 'Enter your phone number.' };
    var cc = code.slice(1);
    if (d.length > 10 && d.indexOf(cc) === 0) d = d.slice(cc.length);   // typed the country code too
    if (d.charAt(0) === '0' && code !== '+39') d = d.slice(1);            // trunk 0
    var r = PHONE_RULES[code] || [6, 14];
    if (d.length < r[0] || d.length > r[1]) {
      var want = r[0] === r[1] ? r[0] + ' digits' : r[0] + '–' + r[1] + ' digits';
      return { ok: false, msg: 'Numbers for ' + code + ' have ' + want + ' — this has ' + d.length + '.' };
    }
    if (r[2] && !r[2].test(d)) return { ok: false, msg: r[3] || 'That doesn’t look like a valid ' + code + ' number.' };
    if (/^(\d)\1+$/.test(d) || d === '1234567890') return { ok: false, msg: 'Please enter a real phone number.' };
    return { ok: true, national: d };
  }
  var EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
  // throwaway inboxes and reserved example domains: a reply would never reach anyone
  var BLOCKED_DOMAINS = /^(?:example\.(?:com|org|net)|test\.com|(?:[a-z0-9-]+\.)?(?:mailinator|guerrillamail|10minutemail|tempmail|temp-mail|yopmail|trashmail|sharklasers|getnada|dispostable|maildrop|throwawaymail|fakeinbox|mintemail|moakt|emailondeck)\.[a-z.]+)$/;
  var MAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'yahoo.in', 'hotmail.com', 'outlook.com', 'outlook.in', 'live.com', 'icloud.com', 'rediffmail.com', 'protonmail.com', 'proton.me', 'aol.com', 'msn.com', 'ymail.com', 'zoho.com', 'hotmail.co.uk', 'yahoo.co.uk', 'me.com'];
  // edit distance where swapping two neighbouring letters counts as one typo
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[m][n];
  }
  function checkEmail(v) {
    v = v.trim();
    if (!v) return { ok: false, msg: 'Enter your email address.' };
    if (!EMAIL_RE.test(v) || /\.\./.test(v)) return { ok: false, msg: 'Enter an email like name@example.com.' };
    var at = v.lastIndexOf('@'), user = v.slice(0, at), dom = v.slice(at + 1).toLowerCase(), fix = '';
    if (BLOCKED_DOMAINS.test(dom)) return { ok: false, msg: 'Please use an email address you check — temporary or example addresses can’t receive our reply.' };
    if (MAIL_DOMAINS.indexOf(dom) === -1) {
      // fix a mistyped ".com" first, then look for a near-miss of a common provider
      var tld = dom.replace(/\.(con|cmo|ocm|cpm|vom|xom|comm|om|cm|co)$/, '.com');
      if (/\.co$/.test(dom) && !/^(gmail|yahoo|hotmail|outlook|icloud|rediffmail)\.co$/.test(dom)) tld = dom;   // .co is a real TLD
      var best = '', bd = 3;
      MAIL_DOMAINS.forEach(function (d) { var k = lev(tld, d); if (k < bd) { bd = k; best = d; } });
      if (best && bd <= 2 && best !== dom) fix = best;
      else if (tld !== dom) fix = tld;
    }    return { ok: true, domain: dom, suggest: fix ? user + '@' + fix : '' };
  }
  // Can this domain receive mail? Asked of our own function (it does the DNS
  // lookup), cached per domain. null = couldn't tell, which never blocks.
  var mxCache = {};
  function checkMailDomain(dom) {
    if (dom in mxCache) return Promise.resolve(mxCache[dom]);
    if (MAIL_DOMAINS.indexOf(dom) !== -1) return Promise.resolve(mxCache[dom] = true);
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 3500);
    return fetch(ENQUIRY_ENDPOINT + '?mx=' + encodeURIComponent(dom), { signal: ctl ? ctl.signal : undefined, headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { var v = j && typeof j.mx === 'boolean' ? j.mx : null; if (v !== null) mxCache[dom] = v; return v; })
      .catch(function () { return null; })
      .then(function (v) { clearTimeout(t); return v; });
  }

  var verify = null;
  function initVerify() {
    var form = $('form[data-lead-form]');
    if (!form || !$('#f-email', form)) return;
    var name = $('#f-name', form), phone = $('#f-phone', form), code = $('#f-code', form), email = $('#f-email', form);
    var touched = {}, emailState = { value: '', ok: false, mx: null, pending: null }, emailT = 0;

    function show(input, ok, msg, html) {
      var fl = input.closest('.fl'), box = fl.closest('[data-field]') || fl, m = $('.fl-msg', box);
      fl.classList.toggle('is-invalid', ok === false);
      fl.classList.toggle('is-valid', ok === true);
      input.setAttribute('aria-invalid', ok === false ? 'true' : 'false');
      if (!m) return;
      if (html) m.innerHTML = html; else m.textContent = msg || '';
      m.classList.toggle('is-error', ok === false);
      m.classList.toggle('is-hint', ok !== false && !!(msg || html));
    }
    function runName() { var r = checkName(name.value); show(name, r.ok, r.ok ? '' : r.msg); return r.ok; }
    function runPhone() {
      var r = checkPhone(code.value, phone.value);
      show(phone, r.ok, r.ok ? '' : r.msg);
      if (r.ok) phone._national = r.national;
      return r.ok;
    }
    function runEmail(withDomain) {
      var v = email.value.trim(), r = checkEmail(v);
      if (!r.ok) { emailState = { value: v, ok: false }; show(email, false, r.msg); return Promise.resolve(false); }
      var hint = r.suggest ? 'Did you mean <button type="button" class="fl-fix" data-fix="' + esc(r.suggest) + '">' + esc(r.suggest) + '</button>?' : '';
      show(email, true, '', hint);
      if (!withDomain) return Promise.resolve(true);
      email.closest('.fl').classList.add('is-checking');
      return checkMailDomain(r.domain).then(function (mx) {
        email.closest('.fl').classList.remove('is-checking');
        if (email.value.trim() !== v) return checkEmail(email.value).ok;   // they kept typing
        if (mx === false) { show(email, false, '', '<b>' + esc(r.domain) + '</b> can’t receive email. Check the spelling.' + (hint ? ' ' + hint : '')); return false; }
        return true;
      });
    }
    form.addEventListener('click', function (e) {
      var b = e.target.closest('.fl-fix');
      if (!b) return;
      email.value = b.getAttribute('data-fix');
      email.dispatchEvent(new Event('input', { bubbles: true }));
      runEmail(true);
      email.focus();
    });
    name.addEventListener('blur', function () { if (name.value.trim()) { touched.name = 1; runName(); } });
    phone.addEventListener('blur', function () { if (phone.value.trim()) { touched.phone = 1; runPhone(); } });
    email.addEventListener('blur', function () { if (email.value.trim()) { touched.email = 1; runEmail(true); } });
    name.addEventListener('input', function () { if (touched.name) runName(); });
    // keep only what a phone number can contain
    phone.addEventListener('input', function () {
      var c = phone.value.replace(/[^\d\s()+-]/g, '');
      if (c !== phone.value) phone.value = c;
      if (touched.phone) runPhone();
    });
    code.addEventListener('change', function () { if (touched.phone || phone.value.trim()) runPhone(); });
    email.addEventListener('input', function () {
      if (!touched.email) return;
      clearTimeout(emailT);
      runEmail(false);
      emailT = setTimeout(function () { runEmail(true); }, 700);
    });

    verify = {
      // every contact check, including the mail-domain lookup; focuses the first problem
      contact: function () {
        touched.name = touched.phone = touched.email = 1;
        var a = runName(), b = runPhone();
        return runEmail(true).then(function (c) {
          var bad = !a ? name : !b ? phone : !c ? email : null;
          if (bad) {
            bad.focus({ preventScroll: false });
            var fl = bad.closest('.fl');
            if (hasGsap && !reduce) G.fromTo(fl, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, .3)' });
          }
          return !bad;
        });
      },
      phone: function () { return code.value + ' ' + (phone._national || phone.value.replace(/\D/g, '')); },
      reset: function () {
        touched = {};
        [name, phone, email].forEach(function (i) { show(i, null, ''); });
      }
    };
  }

  /* ================================================================= *
   * Lead form + "go to form" links.
   * ================================================================= */
  function setInterest(intent) {
    // the hidden destination field (Finland's "Interested in"): the topic of the
    // button that brought the visitor here, always tagged with the country
    if (intent) $$('[data-destination-input]').forEach(function (i) { i.value = /\bUK\b/.test(intent) ? intent : intent + ' (UK)'; });
    var sel = $('[data-interest]');
    if (sel && intent && Array.prototype.some.call(sel.options, function (o) { return (o.value || o.text) === intent; })) sel.value = intent;
    // the ticket above the form shows the topic (a hidden field fires no input event)
    bpPaint();
  }
  /* Campaign attribution: remember UTM tags from the landing URL for the visit.
     sessionStorage belongs to one tab, and a link that opens a new one starts
     it empty (rel="noopener"): directoryUrl() hands the tags on. */
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'gclid'];
  function utm() {
    var out = {};
    try {
      var p = new URLSearchParams(location.search), stored = JSON.parse(sessionStorage.getItem('tcUtm') || '{}');
      UTM_KEYS.forEach(function (k) { if (p.get(k)) stored[k] = p.get(k).slice(0, 100); });
      sessionStorage.setItem('tcUtm', JSON.stringify(stored));
      out = stored;
    } catch (e) { /* storage unavailable */ }
    return out;
  }
  /* The universities directory, told which version of the home page sent the
     visitor (flag.js reads ?region) and which campaign, so that its way back to
     the form is the right office's and the lead keeps its source. */
  function directoryUrl(query) {
    var tags = utm(), q = (query ? query + '&' : '') + 'region=' + (UAE ? 'ae' : 'in');
    Object.keys(tags).forEach(function (k) { q += '&' + k + '=' + encodeURIComponent(tags[k]); });
    return './universities.html?' + q;
  }
  function initDirectoryLinks() {
    if (!$('form[data-lead-form]')) return;   // the home page's links only
    $$('a[href*="universities"]').forEach(function (a) {
      if (/^(\.\/universities\.html|\/universities)$/.test(a.getAttribute('href'))) a.setAttribute('href', directoryUrl());
    });
  }
  /* A lead form that has been sent stays "completed" in this browser for 30
     days, so the same person isn't asked to fill it in again. */
  var LEAD_DONE_KEY = 'tc_uk_lead_done';
  function leadDone() {
    try {
      var d = JSON.parse(localStorage.getItem(LEAD_DONE_KEY) || 'null');
      return d && Date.now() - d.at < 30 * 864e5 ? d : null;
    } catch (e) { return null; }
  }
  /* The consultation form lives on the home page only. Elsewhere
     (universities.html) "go to form" carries the shortlist and the chosen
     topic over to it: saved for the next page, with a URL fallback when
     storage is blocked. The home page picks them up in initForm(). */
  var HANDOFF = 'tcHandoff';
  function handOffToHome(intent) {
    // cta: the form's cta_source on the home page shows the lead came from here
    var data = { shortlist: ctx.shortlist.slice(), intent: intent || '', cta: 'directory' }, q = '';
    try { localStorage.setItem(HANDOFF, JSON.stringify(data)); }
    catch (e) { q = '?handoff=' + encodeURIComponent(JSON.stringify(data)); }
    var url = HOME + q + '#contact';
    // fade this page out first; the home page fades in already on the form
    if (reduce) { location.href = url; return; }
    root.classList.add('leaving');
    setTimeout(function () { location.href = url; }, 140);
  }
  function goToForm(intent) {
    if (!$('form[data-lead-form]')) { handOffToHome(intent); return; }
    setInterest(intent);
    var target = $('#contact'), card = $('[data-form-card]');
    scrollToEl(target, -40);
    setTimeout(function () {
      if (hasGsap && !reduce) G.fromTo(card, { scale: 0.97 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1, .5)' });
      if (fine && wiz) wiz.focus();
    }, reduce ? 0 : 650);
    try { history.replaceState(null, '', '#contact'); } catch (e) { /* file:// */ }
  }
  /* Arriving with a #section in the address (e.g. index.html#contact from
     another page): land on it and STAY on it while the page finishes
     setting up. Pinned sections, fonts and images add height for a few
     seconds after load; a single jump was left up to ~2,000px short. So it
     re-aligns on every layout refresh until the page settles or the visitor
     scrolls themselves. Called at the end of start-up. */
  function arriveAtHash() {
    var id = location.hash;
    if (!id || id.length < 2) return;
    var target = null;
    try { target = document.querySelector(id); } catch (e) { return; }
    if (!target) return;
    var off = id === '#contact' ? -40 : -70, done = false, t0 = Date.now(), last = 0;
    function jump() {
      if (done) return;
      last = Date.now();
      if (lenis && lenis.resize) lenis.resize();
      var y = target.getBoundingClientRect().top + window.pageYOffset + off;
      // (at once while the page is still hidden: html has smooth scrolling, and
      // the page used to appear while it was still on its way down)
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo({ top: y, behavior: root.classList.contains('arriving') ? 'instant' : 'auto' });
    }
    function stop() {
      if (done) return;
      done = true;
      if (hasGsap) ScrollTrigger.removeEventListener('refresh', jump);
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.removeEventListener(ev, userMoved, true); });
    }
    // the visitor taking over ends the re-aligning
    function userMoved() { if (Date.now() - t0 > 300) stop(); }
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, userMoved, { capture: true, passive: true }); });
    if (hasGsap) { ScrollTrigger.addEventListener('refresh', jump); ScrollTrigger.refresh(); }
    jump();
    onLoad(function () { setTimeout(jump, 0); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(jump, 0); });
    [400, 1000, 2000].forEach(function (ms) { setTimeout(jump, ms); });
    // the page was kept invisible (flag.js .arriving): show it once it sits on the target
    setTimeout(function () { jump(); root.classList.remove('arriving'); }, 120);
    // The sections above can still get their final height after the last of those
    // jumps (prerenderSections), or while one is gliding: then the page came to
    // rest up to a few hundred px off. So for as long as that goes on, a page
    // that stands still off its target is put back on it. After 4 s only when
    // the target itself has moved (else it was the visitor, on the scrollbar).
    var was = -1, at = 0;
    (function check() {
      if (done) return;
      var top = target.getBoundingClientRect().top, y = window.pageYOffset, age = Date.now() - t0, there = Math.abs(top + off) <= 2;
      if (there) at = top + y;
      else if (y === was && Date.now() - last > 900 && (age < 4000 || Math.abs(top + y - at) > 2)) { at = top + y; jump(); }
      was = y;
      if (age > 9000 || (age > 4000 && warmed && there)) { stop(); return; }
      setTimeout(check, 250);
    })();
    if (id === '#contact' && fine && wiz) setTimeout(function () { if (!done || Date.now() - t0 < 4100) wiz.focus({ preventScroll: true }); }, 600);
  }
  function initGoto() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-goto]');
      if (!a) return;
      e.preventDefault();
      goToForm(a.getAttribute('data-intent'));
    });
  }
  /* The form's shortlist: one chip per hearted university. The posted
     `shortlist` field always equals the chips ("A, B, C"); × removes a
     university everywhere (cards, details sheet, floating button). As on the
     Finland form, the box only shows once something is shortlisted. */
  function renderCarry() {
    var form = $('form[data-lead-form]');
    if (!form) return;
    ['study_level', 'intake', 'funding'].forEach(function (k) { var f = $('[data-ctx="' + k + '"]', form); if (f && ctx[k] && f.value !== ctx[k]) f.value = ctx[k]; });
    var sl = $('[data-ctx="shortlist"]', form);
    if (sl) sl.value = ctx.shortlist.join(', ');
    var box = $('[data-carry]', form), list = $('[data-carry-list]', form);
    if (!box || !list) { bpPaint(); return; }
    // removing a chip by keyboard keeps your place: focus moves to the next chip
    var chips = $$('.carry-chip', list), had = chips.indexOf(document.activeElement);
    list.innerHTML = '';
    ctx.shortlist.forEach(function (u) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'carry-chip';
      b.setAttribute('aria-label', 'Remove ' + u + ' from shortlist');
      b.innerHTML = '<svg class="icon icon-sm carry-heart" aria-hidden="true"><use href="#i-heart"/></svg><span>' + esc(u) + '</span><svg class="icon icon-sm carry-x" aria-hidden="true"><use href="#i-x"/></svg>';
      b.addEventListener('click', function () { setShort(u, false); });
      li.appendChild(b);
      list.appendChild(li);
    });
    var n = ctx.shortlist.length;
    box.hidden = !n;
    $('[data-carry-n]', box).textContent = n ? '(' + n + ')' : '';
    if (had !== -1) {
      var next = $$('.carry-chip', list)[Math.min(had, n - 1)] || $('[data-wiz-next]', form);
      if (next) next.focus({ preventScroll: true });
    }
    bpPaint();
  }
  /* Analytics events go through window.tcTrack (assets/js/analytics.js, which
     adds the country and sends to GA4 only after consent; with no GA_ID it just
     records them in window.dataLayer). Fallback: straight onto dataLayer.
     analytics.js fires whatsapp_click, phone_click and form_start itself; this
     file sends shortlist_add, generate_lead and chat_lead (atlas.js sends
     form_step_2). Never personal data: no names, emails, phones, state or free text. */
  function pushEvent(event, params) {
    if (window.tcTrack) { window.tcTrack(event, params || {}); return; }
    window.dataLayer = window.dataLayer || [];
    var e = { event: event };
    if (params) Object.keys(params).forEach(function (k) { e[k] = params[k]; });
    window.dataLayer.push(e);
  }

  /* "Where do you live?": with a UAE (+971) phone code the list opens at the
     United Arab Emirates group. Nothing is preselected (the page doesn't
     detect the visitor's emirate). */
  function initLiveIn() {
    var code = $('#f-code'), live = $('#f-state');
    if (!code || !live) return;
    function sync() {
      if (code.value === '+971') live.setAttribute('data-dd-start', 'United Arab Emirates');
      else live.removeAttribute('data-dd-start');
    }
    code.addEventListener('change', sync);
    if (code.form) code.form.addEventListener('reset', function () { setTimeout(sync, 0); });
    sync();
  }

  function initForm() {
    var form = $('form[data-lead-form]');
    if (!form) return;
    var body = $('[data-form-body]', form), done = $('[data-form-done]', form), btn = $('[data-submit]', form), btnHTML = btn.innerHTML, err = $('[data-form-err]', form);
    function fail(msg, input) {
      err.textContent = msg; err.classList.add('is-on');
      if (input) {
        var fl = input.closest('.fl'); fl.classList.add('is-invalid'); input.focus();
        if (hasGsap && !reduce) G.fromTo(fl, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, .3)' });
      }
    }
    $$('input, textarea', form).forEach(function (i) { i.addEventListener('input', function () { var fl = i.closest('.fl'); if (fl) fl.classList.remove('is-invalid'); }); });

    // The form is one step (Nov 2026). Study level and start date (Dec 2026) are
    // optional, so the only checks are the contact checks below.

    // "Form completed": the panel replaces the form, by name and how they asked to be reached
    function showDone(d, animate) {
      var first = String(d.name || '').trim().split(/\s+/)[0];
      $('[data-done-name]', done).textContent = first ? ', ' + first : '';
      if (window.TC_reach) $('[data-done-how]', done).textContent = window.TC_reach.promise(d);   // reach.js
      $('[data-done-phone]', done).textContent = d.call_time === 'WhatsApp me' ? 'Look out for our WhatsApp message' : 'Keep your phone handy for our call';
      body.hidden = true; done.hidden = false;
      if (!animate) return;
      done.focus({ preventScroll: true });
      if (hasGsap && !reduce && window.DrawSVGPlugin) {
        G.timeline().from('[data-check-c]', { drawSVG: '0%', duration: 0.8, ease: 'power2.inOut' }).from('[data-check-p]', { drawSVG: '0%', duration: 0.5, ease: 'power2.out' }).from($$('.done-kick, h3, p, .done-next, .done-row, .done-again', done), { y: 20, opacity: 0, stagger: 0.08, duration: 0.5 }, '-=0.3');
      }
      confetti($('[data-confetti]', done));
    }
    var sent = leadDone();
    if (sent) showDone(sent, false);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (wiz && wiz.step === 1) { $('[data-wiz-next]', form).click(); return; }
      if (leadDone() || btn.disabled) return;
      err.classList.remove('is-on');
      // the contact checks, including the mail-domain lookup
      if (!verify) { if (reachOk()) send(); return; }
      btn.disabled = true; btn.innerHTML = '<span>Checking…</span>';
      verify.contact().then(function (ok) {
        btn.disabled = false; btn.innerHTML = btnHTML;
        if (ok && reachOk()) send();
      });
    });
    // "How should our counsellor reach you?" (reach.js): the answer goes to the sheet's call time column
    var reach = { value: '' };
    function reachOk() { if (window.TC_reach) reach = window.TC_reach.check(); return !reach.bad; }
    function send() {
      var name = $('#f-name'), phone = $('#f-phone'), email = $('#f-email');
      function val(sel) { var el = $(sel, form); return el ? el.value.trim() : ''; }
      // Only what the Website Leads sheet records (Finland's field names, as
      // /api/enquiry expects). The server stamps the date/time and the lead
      // source; the hidden fields below are routing and attribution only.
      var data = {
        name: name.value.trim(),
        email: email.value.trim(),
        phone: verify ? verify.phone() : (val('#f-code') + ' ' + phone.value.trim()).trim(),
        state: val('#f-state'),
        call_time: reach.value,
        study_level: val('#f-level'),
        course: val('#f-course'),
        intake: val('#f-intake'),
        shortlist: val('#f-short'),
        destination: val('[data-destination-input]') || 'General UK Inquiry',
        form_location: val('[name="form_location"]'),
        cta_source: val('[name="cta_source"]') || 'direct',
        subject: val('[name="subject"]'),
        from_name: val('[name="from_name"]'),
        page: enquiryPage(),
        branch: UAE ? 'Dubai' : 'Chennai',
        botcheck: $('[name="botcheck"]', form).checked ? '1' : ''
      };
      var tags = utm();
      Object.keys(tags).forEach(function (k) { data[k] = tags[k]; });
      // kept in this browser, so a WhatsApp or Botim message sent later still has the context
      var about = window.TC_reach ? window.TC_reach.details() : {};
      about.shortlist = ctx.shortlist.slice();
      btn.disabled = true; btn.innerHTML = '<span>Submitting…</span>';
      fetch(ENQUIRY_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return { success: false }; }); })
        .then(function (res) {
          if (res && res.success) {
            var d = { name: data.name, call_time: data.call_time || '', at: Date.now(), ref: res.lead_id || '', about: about };
            try { localStorage.setItem(LEAD_DONE_KEY, JSON.stringify(d)); } catch (err2) { /* private mode */ }
            form.reset();
            showDone(d, true);
            // only after /api/enquiry confirmed the lead
            pushEvent('generate_lead', { form_location: data.form_location || 'Contact section', lead_id: res.lead_id || '' });
          } else fail((res && res.message) || 'Your details were not sent. Try again, or email info@tuteeconnect.com.');
        })
        .catch(function () { fail('Your details were not sent because the connection dropped. Check your internet and try again.'); })
        .then(function () { btn.disabled = false; btn.innerHTML = btnHTML; });
    }
    // "+ Submit another enquiry": forget the sent flag and bring back a fresh form
    $('[data-form-again]', form).addEventListener('click', function () {
      try { localStorage.removeItem(LEAD_DONE_KEY); } catch (e3) { /* private mode */ }
      form.reset();
      $$('select', form).forEach(function (s) { s.dispatchEvent(new Event('change', { bubbles: true })); });
      if (verify) verify.reset();
      done.hidden = true; body.hidden = false;
      if (wiz) wiz.go(1, true); renderCarry(); if (wiz) wiz.focus();
    });
    // shortlist + topic handed over from universities.html (see handOffToHome)
    var hand = null;
    try { hand = JSON.parse(localStorage.getItem(HANDOFF) || 'null'); localStorage.removeItem(HANDOFF); } catch (e2) { /* storage unavailable */ }
    if (!hand) {
      try {
        var qs = new URLSearchParams(location.search).get('handoff');
        if (qs) { hand = JSON.parse(qs); history.replaceState(null, '', location.pathname + location.hash); }
      } catch (e3) { /* old browser / bad data */ }
    }
    if (hand && hand.cta) $$('input[name="cta_source"]', form).forEach(function (i) { i.value = String(hand.cta).slice(0, 60); });
    if (hand && hand.shortlist) {
      hand.shortlist.forEach(function (u) { if (u && typeof u === 'string' && ctx.shortlist.indexOf(u) === -1) ctx.shortlist.push(u); });
      saveShortlist();
      setInterest(hand.intent || (ctx.shortlist.length ? 'University Selection' : ''));
      paintShortlist();
    }
    renderCarry();
  }

  /* ================================================================= *
   * Tutee AI — answers questions from this page's own content.
   *
   *  1. KB: curated answers written from the page copy (each with the
   *     section it comes from, so "Show me" can scroll there).
   *  2. Universities: names and cities are looked up in the same data the
   *     map / directory use.
   *  3. Page search: anything else is matched against the page text itself
   *     (FAQs, service details, steps, cards…), and the most relevant
   *     sentences are quoted.
   *  Only when none of these finds the answer does it point to an advisor;
   *  when a question asks for figures the page deliberately leaves out
   *  (fees, scores, deadlines…) it answers what the page says and adds that
   *  an advisor confirms the exact details. It never asks for personal data.
   * ================================================================= */
  var WA_URL = UAE ? 'https://wa.me/971502088099' : 'https://wa.me/917358364959';
  var WELCOME = "Hi! 👋 I'm **Tutee AI**.\n\nAsk me anything about this page — studying in the UK, the Student visa, the Graduate Route, scholarships and loans, universities, bringing your family, or how Tutee Connect helps.\n\nWant a counsellor to call you? Type **Request a callback**.";
  var STOP = ('a an the and or but if of to in on at for with by from is are was were be been am do does did can could would should will shall may might ' +
    'i me my we our you your it its this that these those there here what which who whom how when where whats hows tell about please ' +
    'get got give know want need like also just any some more most much many very really uk tutee connect').split(' ');
  var STOPSET = {}; STOP.forEach(function (w) { STOPSET[w] = 1; });
  // words people use for the same thing on the page
  var SYN = {
    fee: 'cost', fees: 'cost', price: 'cost', expensive: 'cost', afford: 'cost', budget: 'cost', tuition: 'cost tuition', money: 'cost', charges: 'cost', charge: 'cost',
    psw: 'graduate route', poststudy: 'graduate route', 'post-study': 'graduate route', postwork: 'graduate route',
    pr: 'settlement ilr', ilr: 'settlement ilr', permanent: 'settlement', residency: 'settlement', citizenship: 'settlement',
    wife: 'family dependant partner', husband: 'family dependant partner', spouse: 'family dependant partner', partner: 'family dependant partner', kids: 'family dependant children', children: 'family dependant children', child: 'family dependant children', dependent: 'dependant family', dependents: 'dependant family', dependants: 'dependant family',
    job: 'work', jobs: 'work', employment: 'work', working: 'work', parttime: 'part-time work',
    ielts: 'english test ielts', pte: 'english test pte', toefl: 'english test', duolingo: 'english test', languagecert: 'english test languagecert', english: 'english test',
    sop: 'personal statement', lor: 'references', statement: 'personal statement',
    loan: 'loan', loans: 'loan', bank: 'loan', finance: 'loan funding', financing: 'loan funding', collateral: 'loan collateral',
    scholarship: 'scholarship', scholarships: 'scholarship', grant: 'scholarship grant', grants: 'scholarship grant', bursary: 'scholarship bursary', bursaries: 'scholarship bursary', waiver: 'waiver scholarship',
    hostel: 'accommodation', housing: 'accommodation', stay: 'accommodation', rent: 'accommodation',
    phone: 'contact', number: 'contact', call: 'contact', email: 'contact', mail: 'contact', whatsapp: 'contact', botim: 'contact', reach: 'contact',
    masters: 'master', msc: 'master', ma: 'master', mres: 'research phd', doctorate: 'phd', bachelors: 'undergraduate', ug: 'undergraduate', pg: 'postgraduate',
    refused: 'refusal', rejected: 'refusal', rejection: 'refusal', denied: 'refusal'
  };
  function stem(w) { return w.length > 4 ? w.replace(/(ings|ing|ies|es|s)$/, function (m) { return m === 'ies' ? 'y' : ''; }) : w; }
  function tokens(text) {
    var out = [];
    String(text).toLowerCase().replace(/[’']/g, '').replace(/part-time/g, 'parttime').replace(/[^a-z0-9+ ]+/g, ' ').split(/\s+/).forEach(function (w) {
      if (!w || STOPSET[w]) return;
      var sw = SYN[w] || SYN[stem(w)];
      (sw ? (w + ' ' + sw) : w).split(' ').forEach(function (x) { if (x && !STOPSET[x]) { x = stem(x); if (out.indexOf(x) === -1) out.push(x); } });
    });
    return out;
  }

  // ---- 1. curated answers (wording taken from the page) -------------------
  var KB = [
    { id: 'shortlist', k: 'shortlist shortlisted heart save compare favourite', sec: '#universities',
      a: 'Tap a city on the map (or open the universities page), open any university to see its details, and tap the **heart** to shortlist it. Then tap **Apply for free consultation** on the shortlist bar at the bottom — your shortlist follows you to the free consultation form and is sent with your enquiry, so your counsellor can check your chances for each one.' },
    { id: 'career', k: 'career consultation counselling counseling guidance pathway pathways', sec: '#services',
      a: 'Our **Career Consultation is free of cost**. It builds your self-awareness about your profile and shows the pathways for career advancement in the UK, and our consultants stay with you through each phase of the application. We also brief you on the UK — one-year Master\'s degrees, the Graduate Route and the pathway onward to the Skilled Worker visa and settlement.' },
    { id: 'select', k: 'choose select selection pick suit suitable match course courses college shortlisting', sec: '#services',
      a: 'Our **University & Course Shortlisting** service: based on your interests and previous academics, our process experts suggest the most suitable **courses and universities** across England, Scotland, Wales and Northern Ireland.\n\nWe explain module structures, credit requirements, placement years and post-graduation scope, so you can make the right decision.' },
    { id: 'services', k: 'services service offer offering provide what-we-do end-to-end', sec: '#services',
      a: 'Tutee Connect offers **nine services**, end to end:\n• Career Consultation (the first consultation is free)\n• Language Test — UKVI English tests, and checks for Class 12 / IB English waivers first\n• University & Course Shortlisting — courses and universities matched to your profile\n• Documentation — Personal Statements, references, transcripts\n• Student Visa & credibility-interview prep\n• E2E Settlement — Graduate Route, Skilled Worker, ILR\n• Financial Aid — loans and UK scholarships\n• Post-Landing support\n• Family Migration' },
    { id: 'consult', k: 'consultation free evaluation profile assess eligible eligibility book booking appointment counsellor advisor route map apply start form', sec: '#contact', form: true,
      a: 'Your **free consultation** includes:\n• **Profile evaluation** — your marks, tests and goals, checked against the university and Student visa requirements\n• **University shortlist** — courses that fit your profile\n• **Visa route map** — every step from your CAS to the credibility interview\n• **Funding options** — scholarships, bursaries and education-loan partners\n\nThe form is one short step: your **name, phone and email**, plus (optional) your course, where you live, a good time to call and any shortlisted universities. It\'s free with no obligation, and a counsellor calls or WhatsApps you within 24 hours.' },
    { id: 'require', k: 'requirement requirements documents need eligible eligibility admission criteria passport transcripts apply application qualify', sec: '#faq',
      a: 'Generally you need a **valid passport**, strong **academic transcripts**, proof of **English language proficiency** (IELTS, PTE or an accepted equivalent), **academic references** and a compelling **Personal Statement**. Some postgraduate courses — MBAs in particular — may also ask for a **GMAT** score or work experience.' },
    { id: 'visa', k: 'visa student-visa student cas biometrics credibility interview ukvi immigration health surcharge', sec: '#faq',
      a: 'Once you accept an offer, your university issues a **CAS** (Confirmation of Acceptance for Studies). You then apply online to UKVI for the **Student visa**, pay the visa fee and the Immigration Health Surcharge (IHS), show the required funds, and give your **biometrics** at a VFS centre — plus a **credibility interview** if one is requested. Your visa is then issued as a digital **eVisa**.\n\nWe guide every step, including one-on-one **mock interviews**. The visa decision itself always rests with UKVI.' },
    { id: 'refusal', k: 'refusal refusals refused previous reject rejected handled handle complicated difficult gap backlog low marks', sec: '#contact',
      a: 'A previous refusal does not rule out a new application, but it must be declared and the reasons addressed. Every document is reviewed several times before submission, and one-on-one **mock credibility interviews** help you explain your plans clearly. The decision always rests with UKVI.' },
    { id: 'success', k: 'success rate 99 percent record result track approval chances students helped guided many how-many guarantee', sec: '#contact', form: true,
      a: 'We don\'t publish a visa success-rate figure, and no adviser can guarantee a visa: the decision is always made by UKVI. What we do is help you build a genuine, well-documented application — the right course, accurate financial documents and one-on-one **mock credibility interviews** — and your counsellor tells you honestly where your profile stands at your free consultation.' },
    { id: 'graduate', k: 'graduate route after graduation graduating post-study stay two years 18 months psw', sec: '#relocate',
      a: 'The **Graduate Route** lets you stay and work — or look for work — in the UK after your degree: **two years** if you apply on or before 31 December 2026, or **18 months** if you apply from 1 January 2027 (**three years after a PhD**). It cannot be extended, and no sponsor is required, which makes it the ideal bridge into a **Skilled Worker visa**.' },
    { id: 'settle', k: 'settlement settle ilr indefinite leave remain permanent skilled worker long term career pathway', sec: '#relocate',
      a: 'The pathway to settling in the UK has four steps:\n1. **UK Student Visa** — complete your programme (we help you choose courses that lead into the Graduate Route)\n2. **Graduate Route** — two years if you apply by 31 December 2026, 18 months from 1 January 2027 (three after a PhD), no sponsor\n3. **Skilled Worker visa** — employer-sponsored, for long-term work\n4. **Indefinite Leave to Remain** — current GOV.UK guidance allows an application after five years on a qualifying work visa, but the government announced a longer, earned settlement model on 2 November 2026, so the period depends on the rules when you apply' },
    { id: 'family', k: 'family dependant partner children bring relocate spouse together mres phd research', sec: '#relocate',
      a: 'We help **PhD and research-degree students** relocate to the UK with their families. If your course starts on or after 1 January 2024, you can bring dependants — a partner and children under 18 — on a Student visa only on a **PhD or other doctorate**, a **research-based higher degree** or a **government-sponsored** course (GOV.UK, checked November 2026).\n\nOnce you move onto the Graduate Route and then a **Skilled Worker visa**, your partner and children can join you, and Skilled Worker dependants have **full work rights**. We prepare the dependant visa applications, documents and interview prep.' },
    { id: 'loan', k: 'loan collateral non-collateral bank banks funding finance lender lenders partners emi nbfc', sec: '#financial-aid',
      a: 'We work with **partner lenders** — national banks and private finance companies — for both **collateral and non-collateral education loans** that can cover **tuition and accommodation**.\n\nLending partners: {LENDERS}.' },
    { id: 'scholar', k: 'scholarship grant bursary merit waiver funding aid', sec: '#scholarships',
      a: 'We help you find and apply for international student **scholarships, departmental grants and bursaries**:\n• **Merit-based scholarships** directly from prestigious UK universities, for strong academic profiles\n• **Full & partial grants** — institutional bursaries and department-specific scholarships, some of which can cover part or all of your tuition\n• **Application support** — scholarship essays and the supplementary documents for financial aid' },
    { id: 'cost', k: 'cost tuition living expense afford budget cheap', sec: '#contact', form: true, specific: true,
      a: 'This page doesn\'t quote figures — they depend on the university, course and city. The main parts are **tuition fees**, **living costs**, the **visa application fee** and the **Immigration Health Surcharge**; for the visa you must also show living-cost funds held for 28 consecutive days (GOV.UK sets the monthly amount, higher in London). Your counsellor prepares a **personal budget in INR or AED** during your free consultation.\n\nWhat the page also covers: **scholarships and grants** (some of which can cover part or all of tuition) and **collateral and non-collateral education loans** that can cover tuition and accommodation.' },
    { id: 'english', k: 'english test ielts pte languagecert selt toefl duolingo language exam gmat score band waiver waive exempt', sec: '#services',
      a: '**You may not need IELTS at all:** many UK universities waive IELTS or PTE for CBSE/ISC Class 12 English (often 70–75%+) or for IB and IGCSE students, so we check the waiver for each of your universities before recommending any test prep.\n\nIf you do need a test, we prepare you for the UK English tests — **IELTS for UKVI**, **PTE Academic UKVI** and **LanguageCert Academic SELT** — plus admission tests such as the **GMAT** where a course needs one. That includes expert training, **free study materials** and several **mock tests**, and we then book your official UKVI-approved SELT.' },
    { id: 'docs', k: 'personal statement documents documentation references lor sop transcripts essay', sec: '#services',
      a: 'We share samples, clear requirements and the formatting for every crucial document — **Personal Statement, academic references and transcripts** — and review everything **multiple times** at the pre-apply stage, so nothing holds up your university or visa application.' },
    { id: 'accom', k: 'accommodation housing pre-departure briefing arrive arrival land landing post-landing gp national insurance brp evisa', sec: '#faq',
      a: 'Yes. Before you fly we help you book **accommodation**, set a monthly living budget and sort out a UK bank account, SIM card and travel insurance.\n\nAfter you land, your consultant helps with **accommodation, your eVisa, GP registration (NHS), National Insurance number, a UK bank account** and finding permitted **part-time work**.' },
    { id: 'work', k: 'work part-time job while studying earn hours', sec: '#journey', specific: true,
      a: 'Yes. On a Student visa at degree level you can usually work up to **20 hours a week in term time** and **full time in official holidays**. After you land, our **post-landing support** helps you find permitted part-time work (it\'s part of step 6 of your journey). After graduation, the **Graduate Route** lets you work in the UK for two years if you apply by 31 December 2026, or 18 months from 1 January 2027 (three after a PhD), with no sponsor needed.\n\nYour exact conditions are printed on your visa and depend on your course level, so an advisor confirms them for your case.' },
    { id: 'journey', k: 'journey steps stages timeline step roadmap', sec: '#journey',
      a: 'Your UK journey in 8 steps:\n**Before you fly** — 1. Free profile evaluation · 2. English test · 3. University offer · 4. Documents & CAS · 5. Student visa\n**When you land** — 6. Accommodation, eVisa, GP, NI number, bank account and part-time work\n**After graduation** — 7. Graduate Route · 8. Settlement (Skilled Worker, then ILR, with your family alongside you)' },
    { id: 'whyuk', k: 'why britain study united kingdom benefit benefits advantage advantages', sec: '#why-uk',
      a: 'Why the UK:\n• **One-year Master\'s degrees** — finish faster than most countries\n• **Graduate Route** work visa after you graduate: two years if you apply by 31 December 2026, 18 months from 1 January 2027 (three after a PhD)\n• **4 nations** to choose from — England, Scotland, Wales and Northern Ireland\n• Globally recognised universities, international exposure and real career opportunities' },
    { id: 'master', k: 'master duration one year 1 long length postgraduate', sec: '#why-uk', specific: true,
      a: 'UK **Master\'s degrees are typically one year** — you finish faster than in most countries — and the Graduate Route follows. UK MBAs are listed as an option too, and some ask for work experience or a GMAT.' },
    { id: 'unis', k: 'university universities college institutions top ranked list tie-ups', sec: '#universities',
      a: 'On the map you can explore top-ranked universities in London, Oxford, Cambridge, Edinburgh, Manchester, Coventry, Bristol, Glasgow and Durham, and the universities page lists **all 499 UK institutions** (24 in the Russell Group) with search and filters.\n\nOpen any university for its details, heart it to shortlist, then apply for a free consultation with your shortlist attached.' },
    { id: 'russell', k: 'russell group', sec: '#universities',
      a: 'The **Russell Group** is a group of **24 leading research-intensive UK universities**. All the top-ranked universities on our map — Oxford, Cambridge, Imperial, UCL, LSE, Edinburgh, King\'s, Manchester, Bristol, Warwick, Glasgow and Durham — are Russell Group members.' },
    { id: 'intake', k: 'intake intakes when start starting deadline deadlines semester session admission dates', sec: '#contact', form: true, specific: true,
      a: 'Intake months and application deadlines differ by university and course, so your counsellor confirms them for your shortlist. Undergraduate applications go through **UCAS**, and you can apply for the **Student visa** from outside the UK up to **6 months before your course starts** (GOV.UK, checked November 2026). See the FAQ on this page, or tell us your universities in the free consultation form.' },
    { id: 'levels', k: 'undergraduate bachelor bachelors postgraduate master masters mba phd doctorate research level levels degree pursue', sec: '#services',
      a: 'Yes — we guide students for **Undergraduate**, **Master\'s**, **MBA** and **PhD / research** study in the UK. UK Master\'s degrees are typically **one year**, some MBAs ask for work experience or a **GMAT**, and **PhD / research** students (with MRes students) can also bring their family. Mention your level in the free consultation and your counsellor builds the shortlist around it.' },
    { id: 'contact', k: 'contact phone number call email whatsapp botim website talk speak reach advisor human office', sec: '.site-footer',
      a: 'You can reach Tutee Connect on:\n' + (UAE ? '• **Call / WhatsApp / Botim (Dubai):** +971 50 208 8099' : '• **Call / WhatsApp (Chennai):** +91 73583 64959') + '\n• **Email:** info@tuteeconnect.com\n• **Website:** www.tuteeconnect.com\n\n' + (UAE ? 'Your office is in **Dubai** (Meydan Grandstand)' : 'Your office is in **Chennai** (Virugambakkam)') + '. We reply within 24 hours.' },
    { id: 'office', k: 'office address location visit branch located headquarters walk', sec: '.site-footer',
      a: (UAE
        ? 'Our **Dubai** office is Tutee Connect LLC FZ, Meydan Grandstand, Dubai, UAE — call, WhatsApp or Botim **+971 50 208 8099**.'
        : 'Our **Chennai** office is on the 1st Floor, ALA Corner Complex, Virugambakkam, Chennai, Tamil Nadu — call or WhatsApp **+91 73583 64959**.')
        + '\n\nBook a free consultation and we\'ll arrange a meeting.' },
    { id: 'about', k: 'tutee connect company who are you about experience students guided trust helped many help', sec: '#welcome',
      a: '**Tutee Connect** gives study-abroad and immigration advice for students who want to study, work and settle overseas. For the UK: one expert team from your first consultation to settlement, with your counsellors in **' + (UAE ? 'Dubai** for students across all seven emirates.' : 'Chennai**.') },
    { id: 'reviews', k: 'review reviews testimonial stories feedback experience students say genuine', sec: '#contact',
      a: 'We’re still collecting verified reviews from our students, and we’ll only publish ones they’ve agreed to share. Until then, book a **free consultation** and judge the advice for yourself.' },
    { id: 'skilled', k: 'skilled worker visa sponsor sponsorship employer work permit', sec: '#relocate',
      a: 'The **Skilled Worker visa** is an **employer-sponsored** visa for long-term work in the UK — step 3 of the pathway after your Student visa and the Graduate Route. Our team helps you move onto it with the right employer sponsorship, and your partner and children can join you with **full work rights**. Current GOV.UK guidance allows an **Indefinite Leave to Remain** application after five years on a qualifying work visa, but the government announced a longer, **earned settlement** model on 2 November 2026, so the qualifying period depends on the rules when you apply.' },
    { id: 'mock', k: 'mock interview interviews credibility practice prepare preparation question questions', sec: '#services',
      a: 'Yes — we run rigorous **one-on-one mock credibility interviews** so you can explain your course, university choice, finances and career goals clearly to UKVI officers. Practice helps you answer with confidence; the visa decision itself always rests with UKVI.' },
    { id: 'merit', k: 'merit merit-based academic excellence topper high marks', sec: '#scholarships',
      a: '**Merit-based scholarships**: we help students with strong academic backgrounds identify and apply for merit scholarships directly from prestigious UK universities — university merit awards and departmental scholarships, with the deadlines tracked for you.' },
    { id: 'grants', k: 'full partial grant grants institutional bursary bursaries department-specific cover tuition', sec: '#scholarships',
      a: '**Full & partial grants**: our experts analyse your profile to match you with **institutional bursaries** and **department-specific scholarships**, some of which can cover **part or all of your tuition**.' },
    { id: 'essay', k: 'essay essays scholarship application support narrative supplementary paperwork', sec: '#scholarships',
      a: '**Application support**: building a compelling narrative is key. We help you craft **scholarship essays** and prepare the **supplementary documents** and financial-aid paperwork.' },
    { id: 'processing', k: 'processing time how long take takes waiting duration quick fast decision', sec: '#faq', specific: true,
      a: 'Visa processing times aren\'t listed on this page — they depend on where and when you apply. What the page covers is the process: after your **CAS**, you apply online, pay the visa fee and the **Immigration Health Surcharge**, show the required funds and attend **biometrics** (plus a credibility interview if requested). Your counsellor gives you the current timeline for your application.' },
    { id: 'news', k: 'news latest update updates headlines happening recent current', sec: '#uk-news',
      a: '{NEWS}' },
    { id: 'directory', k: 'directory filter filters search universities page all 499 institutions find compare', sec: '#universities',
      a: 'The **universities page** lists **all 499 UK institutions**. You can search by name, city or subject and filter by **course** (15 course areas), **area** (nation or city) and **university type** (Russell Group, Public, Specialist, Private, College), or sort them A–Z. Open any university for its details and heart it to shortlist.' },
    { id: 'dest', k: 'other countries destinations usa canada australia ireland germany singapore abroad', sec: '.site-footer',
      a: 'Besides the UK, Tutee Connect covers **Singapore, the USA, Canada, Australia, New Zealand, Ireland, Germany, France, Finland, Poland, Malaysia, the UAE and Mauritius** — see "Destinations" at the bottom of the page.' }
  ];
  // questions that ask for figures this page deliberately leaves out
  var SPECIFIC = /\b(how much|cost|fees?|price|amount|charges?|salary|stipend|band|score|marks? required|minimum|cut.?off|deadline|last date|how many hours|hours per week|percentage|gpa|cgpa|interest rate)\b/i;
  var ADVISOR_NOTE = 'For the exact figures for your case, an advisor can confirm them in your free consultation.';

  /* Facts read live from the page, so answers follow the content: the lender
     logos, the news strip and the footer contacts. */
  function lenders() {
    var seen = {}, out = [];
    $$('.logo-track img').forEach(function (i) { var a = (i.alt || '').trim(); if (a && !seen[a]) { seen[a] = 1; out.push(a); } });
    return out;
  }
  function newsText() {
    var cards = $$('a.news-card');
    if (!cards.length) return 'The **UK study news** strip on this page shows the latest headlines about UK universities, international students and visas from sources such as GOV.UK, BBC News and The Guardian. Scroll to it to read the current stories.';
    return 'Latest **UK study news** on this page:\n' + cards.slice(0, 4).map(function (a) {
      var h = $('.news-h', a), src = $('.news-src', a);
      return '• ' + (h ? h.textContent.trim() : '') + (src ? ' — ' + src.textContent.trim() : '');
    }).join('\n') + '\n\nTap a story in the strip to read it on the source\'s site.';
  }
  function kbIndex() {
    KB.forEach(function (e) {
      if (!e._tpl) e._tpl = e.a;
      e.a = e._tpl.replace('{LENDERS}', lenders().join(', ') || 'major Indian banks and NBFCs').replace('{NEWS}', newsText());
      e._k = tokens(e.k); e._t = tokens(e.a);
    });
  }
  function scoreKB(qt) {
    return KB.map(function (e) {
      var s = 0;
      qt.forEach(function (t) { if (e._k.indexOf(t) !== -1) s += WEAK[t] ? 1 : 2; else if (e._t.indexOf(t) !== -1) s += 0.5; });
      return { e: e, s: s };
    }).sort(function (a, b) { return b.s - a.s; });
  }

  // ---- 2. universities ----------------------------------------------------
  var GENERIC = { university: 1, univ: 1, of: 1, the: 1, college: 1, and: 1, school: 1, institute: 1, london: 1, for: 1, at: 1, arts: 1, uk: 1, royal: 1, city: 1, science: 1, technology: 1 };
  var ALIAS = { lse: 'London School of Economics and Political Science', 'london school of economics': 'London School of Economics and Political Science', ucl: 'University College London', 'university college london': 'University College London', kcl: "King's College London", kings: "King's College London", 'kings college': "King's College London", imperial: 'Imperial College London' };
  // names whose only distinctive word is an ordinary word ('University of Law') must be typed in full
  var COMMON = { law: 1, open: 1, west: 1, east: 1, north: 1, south: 1, central: 1, creative: 1, music: 1, design: 1, business: 1, sport: 1, film: 1, art: 1, drama: 1, health: 1, agriculture: 1, english: 1, global: 1, international: 1, new: 1, metropolitan: 1, buckingham: 0 };
  var uniLoad = null;
  function loadUniData() {
    if (window.UK_UNIVERSITIES && window.UK_UNIVERSITIES.length) return Promise.resolve();
    if (uniLoad) return uniLoad;
    uniLoad = new Promise(function (res) {
      var sc = document.createElement('script');
      sc.src = './assets/js/universities-data.js';
      sc.onload = sc.onerror = function () { subjects = null; vocabCache = null; rawDict = null; res(); };
      document.head.appendChild(sc);
    });
    return uniLoad;
  }
  function uniData() {
    if (window.UK_UNIVERSITIES && window.UK_UNIVERSITIES.length) return window.UK_UNIVERSITIES;
    var out = [];
    CITIES.forEach(function (c) { c.unis.forEach(function (u) { out.push(uniInfo(u)); }); });
    return out;
  }
  function findUni(q) {
    var low = ' ' + q.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ') + ' ', data = uniData(), best = null, bestLen = 0;
    Object.keys(ALIAS).forEach(function (a) { if (low.indexOf(' ' + a + ' ') !== -1) { var u = data.filter(function (x) { return x.name === ALIAS[a]; })[0]; if (u && 99 > bestLen) { best = u; bestLen = 99; } } });
    if (best) return best;
    data.forEach(function (u) {
      var words = u.name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && !GENERIC[w]; });
      var full = u.name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
      // the full name typed out beats a partial match ("Queen Mary University of London", not "University of London")
      var whole = low.indexOf(' ' + full + ' ') !== -1;
      if (!words.length) { if (whole && full.length > bestLen) { best = u; bestLen = full.length; } return; }
      if (words.length === 1 && COMMON[words[0]] && !whole) return;
      var all = words.every(function (w) { return low.indexOf(' ' + w + ' ') !== -1; });
      var len = whole ? full.length : words.join(' ').length;
      if (all && len > bestLen) { best = u; bestLen = len; }
    });
    return best;
  }
  var PLACES = ['london', 'oxford', 'cambridge', 'edinburgh', 'manchester', 'coventry', 'bristol', 'glasgow', 'durham', 'birmingham', 'leeds', 'sheffield', 'liverpool', 'nottingham', 'cardiff', 'belfast', 'newcastle', 'aberdeen', 'dundee', 'southampton', 'york', 'bath', 'exeter', 'leicester', 'scotland', 'wales', 'england', 'northern ireland'];
  function findPlace(q) {
    var low = q.toLowerCase();
    for (var i = PLACES.length - 1; i >= 0; i--) if (new RegExp('\\b' + PLACES[i] + '\\b').test(low)) return PLACES[i];
    return null;
  }
  /* places people name in a "near …" question and the city they're in on the
     university list: [words for reading typos, pattern, city] */
  var NEAR = /\b(near|nearby|close to|closest to|nearest|next to|walking distance|close by|around|distance from)\b/i;
  var LANDMARKS = [
    ['westminster parliament palace buckingham canary wharf trafalgar piccadilly camden shoreditch covent heathrow wembley greenwich kensington',
      /\bbig\s?be+n+\b|\blondon\s?ey\w*|\bbuck\w*\s+pal\w*|\bwestminster\b|\bhouses? of parliament\b|\btower (bridge|of london)\b|\bthe shard\b|\bcanary wharf\b|\btrafalgar\b|\bpiccadilly circus\b|\bhyde park\b|\bcamden\b|\bshoreditch\b|\bcovent garden\b|\bking.?s cross\b|\boxford (street|circus)\b|\bheathrow\b|\bwembley\b|\bgreenwich\b|\bkensington\b|\bbritish museum\b/i, 'London'],
    ['trafford etihad', /\bold\s?traf+ord\b|\betihad\b|\bpiccadilly gardens\b/i, 'Manchester'],
    ['castle holyrood', /\bedinburgh castle\b|\broyal mile\b|\bholyrood\b|\barthur.?s seat\b|\bprinces street\b/i, 'Edinburgh'],
    ['anfield cavern goodison', /\banfield\b|\balbert dock\b|\bcavern club\b|\bgoodison\b/i, 'Liverpool'],
    ['bullring edgbaston cadbury', /\bbull\s?ring\b|\bedgbaston\b|\bvilla park\b|\bcadbury world\b/i, 'Birmingham'],
    ['kelvingrove ibrox celtic', /\bkelvingrove\b|\bgeorge square\b|\bibrox\b|\bceltic park\b/i, 'Glasgow'],
    ['principality millennium', /\b(principality|millennium) stadium\b|\bcardiff (castle|bay)\b/i, 'Cardiff'],
    ['titanic', /\btitanic\b/i, 'Belfast'],
    ['clifton suspension', /\bclifton\b/i, 'Bristol'],
    ['roman baths', /\broman baths?\b/i, 'Bath'],
    ['minster shambles', /\byork minster\b|\bthe shambles\b/i, 'York']
  ];
  // a town on the university list named after "near" ("near Lancaster")
  function nearTown(q) {
    var towns = {};
    uniData().forEach(function (u) { var c = String(u.location || '').split(',')[0].trim().toLowerCase(); if (c.length > 2) towns[c] = 1; });
    return Object.keys(towns).sort(function (a, b) { return b.length - a.length; }).filter(function (t) {
      return new RegExp(NEAR.source + '\\s+(the\\s+)?((city|town) of\\s+)?' + t.replace(/[^a-z ]/g, '.') + '\\b', 'i').test(q);
    })[0] || null;
  }
  // "universities near Big Ben": the city the place is in, never a generic answer
  function nearAnswer(q) {
    if (!NEAR.test(q)) return null;
    var spot = LANDMARKS.filter(function (l) { return l[1].test(q); })[0];
    if (!spot && findPlace(q)) return null;   // "near Oxford" is the usual city answer
    var town = spot ? spot[2].toLowerCase() : nearTown(q), list = town ? unisIn(town) : [];
    if (!town && findUni(q)) return null;   // "near UCL" is about UCL
    if (list.length) {
      var a = listAnswer(list, 'Universities in ' + cap(town), town);
      a.text = (spot ? 'That\'s in **' + spot[2] + '**, so here are the universities there. ' : '') + 'This goes by city, not travel time — your counsellor can help with commutes from where you\'ll live.\n\n' + a.text;
      a.place = town;
      return a;
    }
    if (/\b(universit\w*|unis?|colleges?|institutions?|campus\w*|study)\b/i.test(q) && !/\b(rent|cost|costs|price|fees?|accommodation|housing|living)\b/i.test(q))
      return { text: 'I can match universities to a UK city or town, or to a well-known place in one (Big Ben, the Royal Mile or Old Trafford, say), but I didn\'t recognise the place in your question — and I can\'t work out distances. Tell me the city, e.g. ' + askLink('universities in Manchester', 'Universities in Manchester') + ', or ask a counsellor.', topic: 'near' };
    return null;
  }
  // a start month ("programmes in the January intake"): the page lists no dates, so say what's usual and hand over
  var INTAKE_MONTH = /\b(jan\w*|feb\w*|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i;
  var MONTH_NAMES = { jan: 'January', feb: 'February', mar: 'March', apr: 'April', may: 'May', jun: 'June', jul: 'July', aug: 'August', sep: 'September', oct: 'October', nov: 'November', dec: 'December' };
  function intakeAnswer(q) {
    var m = INTAKE_MONTH.exec(q);
    if (/\b(work\w*|jobs?|hours)\b/i.test(q)) return null;
    // "when is the intake?" with no month: the usual starts
    if (!m && /\b(intakes?|start dates?)\b/i.test(q)) return { text: 'Most UK courses start in **September** (some in October), the main intake. Many universities also have a **January** intake, mostly for postgraduate taught courses, and a few have a **May** start. Application deadlines differ by university and course.\n\nTell us which universities you\'re considering in the free consultation form and your counsellor will confirm the intakes and deadlines that fit your plans.', sec: '#contact', form: true, topic: 'intake' };
    if (!m || !/\b(intakes?|start\w*|begin\w*|commenc\w*|batch|session|programmes?|programs?|courses?|admissions?|join\w*)\b/i.test(q)) return null;
    // "may" is also an everyday word: only a month next to "in", "from" or "the"
    if (/^may$/i.test(m[1]) && !/\b(in|from|for|the)\s+may\b/i.test(q)) return null;
    var mon = MONTH_NAMES[m[1].slice(0, 3).toLowerCase()], text;
    if (mon === 'September' || mon === 'October') text = '**September** (some courses start in October) is the main UK intake: most undergraduate and postgraduate courses start then. Application deadlines differ by university and course.';
    else if (mon === 'January' || mon === 'February') text = 'Many UK universities have a **January** intake as well as the main September one, mostly for **postgraduate taught (master\'s)** courses and some foundation and pathway programmes. Fewer courses start in January than in September, and which ones do changes every year, so I can\'t give you a reliable list here.';
    else if (mon === 'April' || mon === 'May' || mon === 'June') text = 'A few UK universities have a **May** intake, for a small set of mainly postgraduate courses. Most courses start in **September**, with a smaller **January** intake. Which courses run in May changes every year, so I can\'t give you a reliable list here.';
    else text = 'UK courses mainly start in **September**, with a smaller **January** intake and a few **May** starts. A **' + mon + '** start is rare, so check with a counsellor before you plan around it.';
    return { text: text + '\n\nTell us which universities you\'re considering in the free consultation form and your counsellor will confirm the ' + (/^(January|February|April|May|June)$/.test(mon) ? mon + ' ' : '') + 'courses and deadlines for your subject.', sec: '#contact', form: true, topic: 'intake' };
  }
  function unisIn(place) {
    var p = place.toLowerCase();
    return uniData().filter(function (u) {
      var parts = String(u.location || '').toLowerCase().split(',').map(function (x) { return x.trim(); });
      return parts.indexOf(p) !== -1;
    }).sort(function (a, b) { return (a.ranked ? a.rank : 1e9) - (b.ranked ? b.rank : 1e9); });
  }
  function uniAnswer(u) {
    var parts = String(u.location || '').split(',');
    var lines = ['**' + u.name + '**' + (u.location ? ' — ' + u.location : '')];
    if (u.type) lines.push('• Type: ' + (TYPE_INFO[u.type] || u.type));
    if (u.programs) lines.push('• Known for: ' + u.programs);
    lines.push('\nWe help with course and entry-requirement checks, your Personal Statement and documents, scholarships and loans, and your CAS and Student visa. Exact entry requirements depend on the course — an advisor confirms them for your profile.');
    return { text: lines.join('\n'), uni: u, city: parts[0] };
  }

  // subjects come from the universities' "known for" lists
  var subjects = null;
  function findSubject(q, loose) {
    if (!loose && !/\b(univ\w*|colleges?|best|top|good|study|studying|where|which|known)\b/i.test(q)) return null;
    if (!subjects) {
      var seen = {};
      uniData().forEach(function (u) { String(u.programs || '').split(',').forEach(function (p) { p = p.trim().toLowerCase(); if (p.length > 2) seen[p] = 1; }); });
      subjects = Object.keys(seen).sort(function (a, b) { return b.length - a.length; });
    }
    var low = ' ' + q.toLowerCase().replace(/[^a-z ]+/g, ' ') + ' ';
    for (var i = 0; i < subjects.length; i++) if (low.indexOf(' ' + subjects[i] + ' ') !== -1) return subjects[i];
    return null;
  }

  // generic words that alone don't identify a topic
  var WEAK = {}; ['offer', 'provide', 'service', 'help', 'support', 'available', 'apply', 'start', 'list', 'top', 'process', 'student', 'study', 'course', 'college', 'university', 'universiti', 'good', 'best', 'free'].forEach(function (w) { WEAK[stem(w)] = 1; });
  var vocabCache = null;
  function pageVocab() {
    if (vocabCache) return vocabCache;
    var v = {};
    function addAll(arr) { arr.forEach(function (t) { v[t] = 1; }); }
    KB.forEach(function (e) { addAll(e._k); addAll(e._t); });
    if (!passages) passages = harvest();
    passages.forEach(function (p) { addAll(p._t); });
    uniData().forEach(function (u) { addAll(tokens(u.name + ' ' + (u.location || '') + ' ' + (u.programs || '') + ' ' + (u.type || ''))); });
    vocabCache = v;
    return v;
  }

  // ---- 3. page search -----------------------------------------------------
  var passages = null;
  function harvest() {
    var out = [];
    function add(title, text, el) { text = String(text || '').replace(/\s+/g, ' ').trim(); if (text.length > 30) out.push({ title: title, text: text, el: el, _t: tokens(title + ' ' + text) }); }
    $$('.faq-item').forEach(function (it) { add($('.faq-t', it).textContent, $('.faq-a p', it).textContent, it); });
    var tpl = $('template[data-svc-data]');
    if (tpl) Array.prototype.forEach.call(tpl.content.children, function (d) { add($('h3', d).textContent, d.textContent.replace($('h3', d).textContent, ''), $('#services')); });
    // services written straight into the page (home page directory)
    $$('[data-svc-item]').forEach(function (it) { var n = $('.svc-name', it), t = $('.svc-text', it); if (n && t) add(n.firstChild.textContent, t.textContent, it); });
    $$('.step-card, .why-stat, .gp, .rung, .proof, .family-copy, .loans-grid, .quote, .tilt-card, .perks-row li, .welcome-copy, .hero-copy, .grants-intro, .settle-head, .why-copy').forEach(function (el) {
      var h = $('h2, h3, b', el); add(h ? h.textContent : '', el.textContent, el);
    });
    $$('section[data-section]').forEach(function (s) { var h = $('h2', s), l = $('.lead', s); if (h && l) add(h.textContent, l.textContent, s); });
    return out;
  }
  function searchPage(qt) {
    if (!passages) passages = harvest();
    var N = passages.length || 1, df = {};
    passages.forEach(function (p) { var seen = {}; p._t.forEach(function (t) { if (!seen[t]) { seen[t] = 1; df[t] = (df[t] || 0) + 1; } }); });
    var best = null;
    passages.forEach(function (p) {
      var s = 0, hit = 0;
      qt.forEach(function (t) { if (p._t.indexOf(t) !== -1) { hit++; s += Math.log(1 + N / (df[t] || 1)); } });
      if (hit && (!best || s > best.s)) best = { p: p, s: s, hit: hit };
    });
    if (!best) return null;
    var need = Math.min(2, qt.length);
    if (best.hit < need) return null;
    // quote the most relevant sentences
    var sents = best.p.text.match(/[^.!?]+[.!?]*/g) || [best.p.text], scored = sents.map(function (x, i) { var t = tokens(x); return { x: x, i: i, s: qt.filter(function (q) { return t.indexOf(q) !== -1; }).length }; });
    var top = scored.filter(function (o) { return o.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3).sort(function (a, b) { return a.i - b.i; }).map(function (o) { return o.x; });
    if (!top.length) top = sents.slice(0, 2);
    return { title: best.p.title, text: top.join(' '), el: best.p.el };
  }

  // ---- 4. the conversation ------------------------------------------------
  /* What the chat is currently about, so a follow-up carries on from the last
     answer: "where is it?", "which of these are Russell Group?", "what about
     Glasgow?", "compare the top two", "tell me more". */
  var chatCtx = { uni: null, list: null, label: '', more: null, place: null, subject: null, topic: null, deeper: 0 };
  var answered = 0;
  function cap(s) { return String(s).replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }
  // [label](ask:…) renders as a link that asks Tutee AI the question
  function askLink(label, question) {
    return '[' + String(label).replace(/[\[\]]/g, '') + '](ask:' + encodeURIComponent(question || label).replace(/\(/g, '%28').replace(/\)/g, '%29') + ')';
  }
  function byRank(a, b) { return (a.ranked ? a.rank : 1e9) - (b.ranked ? b.rank : 1e9); }
  function inPlace(place) {
    var p = place.toLowerCase();
    return function (u) { return String(u.location || '').toLowerCase().split(',').map(function (x) { return x.trim(); }).indexOf(p) !== -1; };
  }
  function knownFor(u, subj) { return String(u.programs || '').toLowerCase().split(',').some(function (p) { return p.trim().indexOf(subj) !== -1; }); }
  function listAnswer(list, label, more) {
    var shown = list.slice(0, 6).map(function (u) { return '- ' + askLink(u.name, 'Tell me about ' + u.name); }).join('\n');
    return {
      text: '**' + label + '** on this site:\n' + shown + (list.length > 6 ? '\n\nAnd ' + (list.length - 6) + ' more on the universities page.' : '') + '\n\nTap a university to ask about it.',
      list: list, label: label, more: (list.length > 6 || !window.UK_UNIVERSITIES) ? more : null
    };
  }

  // a question about one side of a university: its ranking, place, subjects, type or entry
  var FACET = /\b(rank|ranked|ranking|rankings|position|where|located|location|city|campus|known for|good for|famous|strong in|courses?|subjects?|programmes?|programs?|russell|type|kind of|public|private|apply|entry|requirements?|admissions?|scholarships?|bursar\w*|grants?|funding)\b/i;
  var BACKREF = /\b(it|its|it's|this (university|uni|one|place|college)|that (university|uni|one|college)|the (university|uni)|there)\b/i;
  function facetAnswer(u, q) {
    var n = '**' + u.name + '**', city = String(u.location || '').split(',')[0].trim(), t;
    if (/\b(scholarships?|bursar\w*|grants?|funding)\b/i.test(q)) {
      t = 'For ' + n + ', we look for its merit-based scholarships, departmental grants and bursaries that fit your course. In general:\n\n' + kbById('scholar').a;
    } else if (/\b(rank|ranked|ranking|rankings|position)\b/i.test(q)) {
      // the data's `rank` is an internal order, not a published league table: never quoted
      t = 'This site doesn\'t show league-table positions for ' + n + ': each published UK ranking measures different things, and positions change from year to year. An advisor can tell you how it compares for your course.';
    } else if (/\b(where|located|location|city|campus)\b/i.test(q)) {
      var others = city ? uniData().filter(inPlace(city)).length - 1 : 0;
      t = n + ' is in **' + (u.location || 'the UK') + '**.' + (others > 0 ? ' There ' + (others === 1 ? 'is 1 other institution' : 'are ' + others + ' other institutions') + ' in ' + city + ' on this site: ' + askLink('see them', 'Universities in ' + city) + '.' : '');
    } else if (/\b(known for|good for|famous|strong in|courses?|subjects?|programmes?|programs?)\b/i.test(q)) {
      t = u.programs ? n + ' is known for **' + u.programs + '**. Exact courses and entry requirements depend on the department; an advisor checks them for your profile.'
        : 'This site doesn\'t list subjects for ' + n + '. An advisor can check its courses for you.';
    } else if (/\b(russell|type|kind of|public|private)\b/i.test(q)) {
      t = n + ': ' + (TYPE_INFO[u.type] || u.type || 'its type isn\'t listed on this site') + '.';
    } else if (/\b(apply|entry|requirements?|admissions?)\b/i.test(q)) {
      t = 'Entry requirements for ' + n + ' depend on the course, so an advisor confirms them for your profile. In general:\n\n' + kbById('require').a;
    } else return null;
    return { text: t, uni: u, city: city };
  }

  // comparisons: two or more universities, or two or more places
  var COMPARE = /\b(vs\.?|versus|compare|comparison|compared|difference|differences|better|or)\b/i;
  function findUnis(q) {
    var seen = {}, out = [];
    q.split(/\s*(?:\bvs\.?|\bversus\b|\bor\b|\band\b|\bwith\b|\bto\b|,|&)\s*/i).forEach(function (part) {
      var u = part.trim() && findUni(part);
      if (u && !seen[u.name]) { seen[u.name] = 1; out.push(u); }
    });
    return out;
  }
  function findPlaces(q) {
    var low = q.toLowerCase();
    return PLACES.filter(function (p) { return new RegExp('\\b' + p + '\\b').test(low) && !(p === 'ireland' && /northern ireland/.test(low)); });
  }
  function compareUnis(list) {
    var t = '**' + list.map(function (u) { return u.name; }).join(' vs ') + '**\n' + list.map(function (u) {
      return '- **' + u.name + '**: ' + [u.location, u.type, u.programs ? 'known for ' + u.programs : ''].filter(Boolean).join(' · ');
    }).join('\n');
    t += '\n\nFees, entry requirements and your chances of an offer aren\'t listed here; an advisor compares them for your profile in the free consultation.';
    return { text: t, list: list, label: 'Those universities', form: true, compared: true };
  }
  function comparePlaces(places) {
    var t = '**' + places.map(cap).join(' vs ') + '**\n' + places.map(function (p) {
      var l = uniData().filter(inPlace(p)).sort(byRank), rg = l.filter(function (u) { return u.type === 'Russell Group'; }).length;
      return '- **' + cap(p) + '**: ' + l.length + ' institution' + (l.length === 1 ? '' : 's') + ' on this site' + (rg ? ', ' + rg + ' in the Russell Group' : '') +
        (l.length ? '. Including: ' + l.slice(0, 2).map(function (u) { return askLink(u.name, 'Tell me about ' + u.name); }).join(', ') : '');
    }).join('\n');
    return { text: t + '\n\nLiving costs and rents aren\'t listed on this page; your counsellor covers them for your city.', place: places[0], compared: true };
  }

  // "which of these are Russell Group / in London / for law", "the top three"
  var NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, ten: 10 };
  function refine(q) {
    var list = chatCtx.list;
    if (!list || !list.length || !/\b(these|those|them|which of|of them|among them|the top|top (\d+|two|three|four|five|ten)|same list)\b/i.test(q)) return null;
    var out = list.slice(), bits = [];
    if (/\brussell\b/i.test(q)) { out = out.filter(function (u) { return u.type === 'Russell Group'; }); bits.push('Russell Group'); }
    ['Specialist', 'Private', 'Public', 'College'].forEach(function (ty) {
      if (new RegExp('\\b' + ty + '\\b', 'i').test(q)) { out = out.filter(function (u) { return u.type === ty; }); bits.push(ty); }
    });
    var pl = findPlace(q); if (pl) { out = out.filter(inPlace(pl)); bits.push('in ' + cap(pl)); }
    var sub = findSubject(q, true); if (sub) { out = out.filter(function (u) { return knownFor(u, sub); }); bits.push('known for ' + sub); }
    out.sort(byRank);
    var m = q.match(/\btop (\d+|one|two|three|four|five|ten)\b/i), n = m ? (NUMW[m[1].toLowerCase()] || +m[1]) : 0;
    if (/\b(compare|vs\.?|versus|difference|better)\b/i.test(q)) {
      if (out.length > 1) return compareUnis(out.slice(0, n || 2));
      return { text: 'That list has ' + (out.length ? 'only one university, ' + askLink(out[0].name, 'Tell me about ' + out[0].name) : 'no universities') + ', so there\'s nothing to compare. Name two, for example ' + askLink('Oxford vs Cambridge') + '.' };
    }
    if (!n && /\b(best|highest|top)\b/i.test(q)) n = 3;
    if (!bits.length && !n) return null;
    if (!out.length) return { text: 'None of them are ' + bits.join(', ') + ' on this site. ' + askLink('Show all ' + bits.join(' ') + ' universities', 'Universities ' + bits.join(' ')) + ', or ask me something else.' };
    if (n) out = out.slice(0, n);
    return listAnswer(out, chatCtx.label + (bits.length ? ': ' + bits.join(', ') : '') + (n ? ' (top ' + n + ')' : ''), pl || sub || chatCtx.more);
  }

  // "tell me more": the next passage of the section the last answer came from
  function morePassage() {
    var e = chatCtx.topic && kbById(chatCtx.topic), root = e && e.sec ? $(e.sec) : null;
    if (!root) return null;
    if (!passages) passages = harvest();
    // passages of that section, closest to the topic first
    var cand = passages.filter(function (p) { return p.el && (p.el === root || root.contains(p.el)) && e.a.indexOf(p.text.slice(0, 40)) === -1; })
      .map(function (p) { return { p: p, s: e._k.filter(function (t) { return p._t.indexOf(t) !== -1; }).length }; })
      .filter(function (c) { return c.s >= 2; })   // only passages that are really about the topic
      .sort(function (a, b) { return b.s - a.s; });
    if (chatCtx.deeper >= cand.length) return null;
    var p = cand[chatCtx.deeper++].p, title = (p.title || '').trim(), body = p.text;
    if (title && body.indexOf(title) === 0) body = body.slice(title.length).trim();   // the title is often the passage's first line
    var sents = body.match(/[^.!?]+[.!?]*/g) || [body];
    return { text: (title ? '**' + title + '**\n' : '') + sents.slice(0, 3).join(' ').replace(/\s+/g, ' ').trim(), el: p.el, topic: e.id, keepDeeper: true };
  }

  /* Typos: a word that isn't on this page (or in its university list) is read
     as the closest word that is, one letter off for short words and two for
     long ones, and the answer says what it was read as. */
  var rawDict = null, rawKeys = null;
  function buildRawDict() {
    var f = {};
    function add(s, w) { String(s || '').toLowerCase().replace(/[’']/g, '').split(/[^a-z]+/).forEach(function (x) { if (x.length > 3) f[x] = (f[x] || 0) + (w || 1); }); }
    KB.forEach(function (e) { add(e.k, 3); add(e._tpl || e.a); });
    if (!passages) passages = harvest();
    passages.forEach(function (p) { add(p.title + ' ' + p.text); });
    uniData().forEach(function (u) { add(u.name + ' ' + u.location + ' ' + u.programs, 2); });
    PLACES.forEach(function (p) { add(p, 5); });
    LANDMARKS.forEach(function (l) { add(l[0], 4); });
    add('program programs programme programmes intake intakes january february september october', 4);
    Object.keys(SYN).forEach(function (k) { add(k, 3); });
    add('what where which when whats tell about compare versus better difference between best top universities university college colleges study studying course courses scholarship scholarships ranking ranked located known these those them more request callback counsellor counselor advisor hello thanks thank please', 5);
    rawDict = f; rawKeys = Object.keys(f);
  }
  function correctTypos(q) {
    if (!rawDict) buildRawDict();
    var fixes = [];
    var out = q.replace(/[A-Za-z][A-Za-z’']*/g, function (w) {
      var lw = w.toLowerCase().replace(/[’']/g, '');
      if (lw.length < 4 || STOPSET[lw] || rawDict[lw] || rawDict[lw.replace(/s$/, '')] || rawDict[lw + 's'] || SYN[lw]) return w;
      var max = lw.length >= 7 ? 2 : 1, best = null, bd = max + 1, bf = 0;
      rawKeys.forEach(function (k) {
        if (k.charAt(0) !== lw.charAt(0) || Math.abs(k.length - lw.length) > max) return;
        var d = lev(lw, k);
        if (d < bd || (d === bd && rawDict[k] > bf)) { bd = d; best = k; bf = rawDict[k]; }
      });
      if (!best || bd > max) return w;
      fixes.push([w, best]);
      return best;
    });
    return { q: out, fixes: fixes };
  }

  // suggested next questions under an answer
  var NEXT = {
    visa: ['How do mock interviews work?', 'What documents do I need?', 'What can I do after graduating?'],
    refusal: ['How do mock interviews work?', 'What documents do I need?'],
    mock: ['How does the Student visa work?', 'What documents do I need?'],
    processing: ['How does the Student visa work?', 'What documents do I need?'],
    graduate: ['What is the Skilled Worker visa?', 'How do I settle in the UK?', 'Can my family come with me?'],
    settle: ['What is the Skilled Worker visa?', 'Can my family come with me?'],
    skilled: ['How do I settle in the UK?', 'Can my family come with me?'],
    family: ['What is the Graduate Route?', 'What is the Skilled Worker visa?'],
    loan: ['What scholarships can I get?', 'What does the free consultation include?'],
    scholar: ['Tell me about merit-based scholarships', 'Full and partial grants', 'Help with scholarship essays'],
    merit: ['Full and partial grants', 'Tell me about education loans'],
    grants: ['Help with scholarship essays', 'Tell me about education loans'],
    essay: ['What scholarships can I get?', 'Tell me about education loans'],
    cost: ['What scholarships can I get?', 'Tell me about education loans'],
    english: ['What documents do I need?', 'How does the Student visa work?'],
    require: ['Which English tests do you prepare for?', 'Help with my Personal Statement'],
    docs: ['What documents do I need?', 'How does the Student visa work?'],
    journey: ['How does the Student visa work?', 'What happens after I land?', 'What is the Graduate Route?'],
    accom: ['Can I work part-time while studying?', 'What is the Graduate Route?'],
    work: ['What is the Graduate Route?', 'What is the Skilled Worker visa?'],
    whyuk: ['How long is a Master\'s in the UK?', 'What is the Graduate Route?', 'Universities in London'],
    master: ['What is the Graduate Route?', 'Best universities for business'],
    levels: ['How long is a Master\'s in the UK?', 'Can my family come with me?'],
    unis: ['Universities in London', 'How many are Russell Group?', 'Best universities for computer science'],
    russell: ['Russell Group universities in Scotland', 'Compare Oxford and Cambridge'],
    directory: ['Universities in London', 'Best universities for medicine'],
    shortlist: ['Universities in London', 'What does the free consultation include?'],
    services: ['Tell me about university shortlisting', 'How do mock interviews work?', 'What scholarships can I get?'],
    select: ['Universities in London', 'Best universities for business'],
    career: ['What does the free consultation include?', 'How do I settle in the UK?'],
    consult: ['What do I need to apply?', 'When are the UK intakes?'],
    success: ['What do your students say?', 'How does the Student visa work?'],
    about: ['What services do you offer?', 'Where are your offices?'],
    reviews: ['What services do you offer?', 'What does the free consultation include?'],
    intake: ['What do I need to apply?', 'What does the free consultation include?'],
    news: ['How does the Student visa work?', 'What is the Graduate Route?'],
    dest: ['Why study in the UK?'],
    contact: [], office: []
  };
  function nextFor(r) {
    if (r.lead) return [];
    if (r.unknown) return ['Request a callback', 'What services do you offer?'];
    var out = [];
    if (r.uni && !r.compared) {
      var u = r.uni;
      if (r.city && uniData().filter(inPlace(r.city)).length > 1) out.push('Universities in ' + r.city);
      if (u.ranked) {
        var nb = uniData().filter(function (x) { return x.ranked && x.name !== u.name; }).sort(function (a, b) { return Math.abs(a.rank - u.rank) - Math.abs(b.rank - u.rank) || a.rank - b.rank; })[0];
        if (nb) out.push('Compare it with ' + nb.name);
      }
      var p0 = String(u.programs || '').split(',')[0].trim();
      if (p0) out.push('Best universities for ' + p0.toLowerCase());
    } else if (r.list && r.list.length > 1 && !r.compared) {
      var rg = r.list.filter(function (x) { return x.type === 'Russell Group'; }).length;
      if (rg && rg < r.list.length) out.push('Which of these are Russell Group?');
      out.push('Compare the top two');
    } else if (r.compared && r.place) {
      out.push('Universities in ' + cap(r.place));
    } else if (r.compared && r.list) {
      var c0 = String(r.list[0].location || '').split(',')[0].trim(), s0 = String(r.list[0].programs || '').split(',')[0].trim();
      if (c0) out.push('Universities in ' + c0);
      if (s0) out.push('Best universities for ' + s0.toLowerCase());
    } else if (r.topic && NEXT[r.topic]) out = NEXT[r.topic].slice();
    if (r.topic && kbById(r.topic) && kbById(r.topic).sec && $(kbById(r.topic).sec) && out.length < 3) out.push('Tell me more');
    if (++answered % 3 === 0 || !out.length) out.push('Request a callback');
    return out.slice(0, 3);
  }
  function remember(r, q) {
    if (r.list) { chatCtx.list = r.list; chatCtx.label = r.label || 'Those universities'; chatCtx.more = r.more || chatCtx.more; }
    if (r.uni) chatCtx.uni = r.uni;
    else if (r.topic) chatCtx.uni = null;      // a new topic ends the university thread
    if ('subject' in r) chatCtx.subject = r.subject;
    else if (r.topic) chatCtx.subject = null;
    if (r.place) chatCtx.place = r.place;
    if (r.topic) { if (!r.keepDeeper) chatCtx.deeper = 0; chatCtx.topic = r.topic; }
  }

  // ---- answer -------------------------------------------------------------
  var SMALL = [
    [/^(hi|hello|hey|hii+|good (morning|afternoon|evening)|namaste)\b/i, 'Hello! 👋 What would you like to know about studying in the UK? You can ask about visas, universities, scholarships, loans, family relocation or our services.'],
    [/\b(thanks|thank you|thx|great|awesome|cool|ok(ay)?)\b[.!]*$/i, 'You\'re welcome! Anything else you\'d like to know?'],
    [/\b(bye|goodbye|see you)\b/i, 'Good luck with your UK plans! You can come back and ask anything any time.']
  ];
  function kbById(id) { for (var i = 0; i < KB.length; i++) if (KB[i].id === id) return KB[i]; return null; }
  function fromKB(id, extra) { var e = kbById(id); return { text: e.a + (extra || ''), sec: e.sec, form: e.form, topic: id }; }
  // Questions this site can't answer reliably (distances and travel times, whether your marks are enough, what can
  // still start next month, the best area to live, a university's exact English score): say so, then hand over.
  var NEEDS_COUNSELLOR = [
    [/\b(how far|distance (from|to|between)|how long (does it|will it|would it|to) (take|get|reach|travel|commute)|commut\w*|by (train|bus|metro|tram|mrt|subway|tube|car)|travel time|minutes? (from|to|away)|km (from|to|away)|close to the city|far from)\b/, null,
      'I can\'t give reliable distances or travel times: they depend on the exact campus and where you\'d live.'],
    [/\b(next|this|coming) (month|week|few weeks)\b|\bstart\w* (soon|immediately|asap|right away)\b|\b(still|currently) (open|accepting)\b/, null,
      'Which courses can still take you that soon depends on each university\'s current deadlines and places, which change all the time.'],
    [/\b\d{2}(\.\d+)? ?(%|percent)|\b(percentage|marks|cgpa|gpa|backlogs?|gap year|study gap|year gap|education gap)\b/, /\b(admission|admit|get in|get into|eligib\w*|accept\w*|apply|qualify|enough|chances?|possible)\b/,
      'Whether your marks are enough depends on the university, the course and the rest of your profile, so I won\'t guess.'],
    [/\b(best|good|safe|safest|cheap\w*|nice) (area|areas|suburbs?|neighbou?rhoods?|localit(y|ies)|places?|part of (the )?(city|town)) (to (live|stay)|for students?)\b|\bwhere (should|can|do) (i|students) (live|stay)\b/, null,
      'The best area to live depends on your campus, budget and lifestyle, and this site doesn\'t compare neighbourhoods.'],
    [/\b(ielts|pte|toefl|duolingo)\b.*\b(scores?|bands?|minimum)\b|\b(scores?|bands?|minimum)\b.*\b(ielts|pte|toefl|duolingo)\b/, null,
      'Each university sets its own minimum English test score, and it varies by course, so I won\'t quote one.'],
    [/\b(distance learning|distance education|online (course|courses|degree|degrees|study|studies|classes|programmes?|programs?)|study online|studying online|remote study)\b/, null,
      'A student visa is for full-time study on campus, and this site does not cover online or distance courses.']
  ];
  // "How do I apply?" (to a university, not for a visa, loan or scholarship): how applying works here, then hand over
  var APPLY_Q = /\b(how (do|can|should|would|will) (i|we|one|students?) apply|how to apply|application process|admission process|applying (to|for) (a |an |the )?(universit\w*|unis?|college\w*|courses?|programm?e?s?|admissions?)|apply (to|for) (a |an |the )?(universit\w*|unis?|college\w*|courses?|programm?e?s?|admissions?))\b/;
  // "How does it work?", "Where do I start?", "What is your process?": the eight steps of the journey.
  // A visa, loan, test or application question keeps its own answer.
  var HOW_Q = /^\s*(so |and |ok |okay )?how (does|do|will|would) (it|this|this all|all this|tutee connect|tutee|you|you guys|your service|your services|the process) work( with (you|tutee( connect)?))?\s*[?.!]*\s*$|\bhow (it|this) works\b|\b(your|the whole|the full|the overall) process\b|\bprocess with (you|tutee)\b|\bprocess to (study|go|move)\b|\bhelp (me )?with the (whole )?process\b|\bwhere (do|should|can) i (start|begin)\b|\bhow (do|can|should) i (start|begin|get started)\b|\b(get|getting) started\b|\bfirst step\b|\beight steps\b|\b8 steps\b|^\s*what are (the|your) (steps|stages)\s*[?.!]*\s*$/;
  function asksHowItWorks(q) { return HOW_Q.test(q) && !/\b(visas?|evisa|brp|cas|ucas|graduate route|skilled|ilr|settle\w*|loans?|scholarships?|ielts|pte|toefl|apply|application|admission)\b/.test(q); }
  // "How does the visa work?": the verb "work" is not about working hours, so it is left out of
  // the search ("How does part-time work work?" keeps its noun). A plain study visa gets the visa answer.
  var HOW_X_WORK = /^\s*(so |and |ok |okay )?how (does|do|will|would) (.+?) work\s*[?.!]*\s*$/i;
  function asksHowToApply(q) { return APPLY_Q.test(q) && !/\b(visa|pass|permit|stamp|loans?|scholarships?|bursar\w*|grants?|jobs?|work)\b/.test(q); }
  // "Can you guarantee…?" / "Will I definitely…?": no one can promise these outcomes, so the answer says so plainly
  // before any topic answer (a topic answer that opens "Yes." would read as a promise). Visa questions keep the
  // existing 'success' answer, which already says no adviser can guarantee a visa.
  function guaranteeReply(text) {
    var s = String(text || '').toLowerCase();
    if (!/\b(guarantee[ds]?|guaranteeing|assured?|promise[ds]?)\b|100 ?%|\b(definitely|surely|certainly)\s+(get|be|receive|land|obtain|secure|win)\b|\bfor sure\b/.test(s)) return null;
    var topics = [
      [/\b(settle\w*|pr|permanent(ly)?|citizenship|ilr|indefinite leave|long.term resid\w*)\b/, 'settlement', 'Settlement depends on the Immigration Rules in force when you apply, and the Home Office decides each application.'],
      [/\b(scholarships?|bursar(y|ies)|grants?|stipends?)\b/, 'a scholarship', 'Scholarships are awarded by universities and funding bodies, usually in competition with other applicants.'],
      [/\b(jobs?|employment|employed|placements?|hired|career)\b/, 'a job', 'Jobs depend on employers, your skills and the job market; we help with your CV and job search.'],
      [/\b(admissions?|admit\w*|offers?|get into|accepted|acceptance|seats?|a place)\b/, 'admission', 'Each university decides who it admits.'],
      [/\b(loans?)\b/, 'a loan', 'Each lender makes its own decision on a loan.']
    ];
    for (var i = 0; i < topics.length; i++) if (topics[i][0].test(s))
      return 'No, and no one can honestly guarantee ' + topics[i][1] + '. ' + topics[i][2] + ' What we do is help you prepare a strong, honest application, and your counsellor tells you plainly where your profile stands at your free consultation.';
    return null;
  }
  // "Which universities do you partner with?": "partner" is not a spouse here, and the directory is not a partner list.
  function extraReply(text) {
    var s = String(text || '').toLowerCase();
    // Phase 14: questions this page cannot answer (our own numbers, how details are shared, what our services cost,
    // off-topic): say so and route to a counsellor, never a guessed passage. No figures, no new claims.
    if (/\bhow many\b/.test(s) && /\b(you|you've|tutee)\b/.test(s) && /\b(students?|people|clients|applicants|families|placed|helped|sent|guided|counsell?ed|admissions?|visas?)\b/.test(s) && !/\b(family|spouse|partner|wife|husband|children|kids|dependants?|bring|come with|join)\b/.test(s))
      return 'We don\'t publish student numbers or success rates on this page, so I won\'t guess at them. A counsellor can tell you honestly how we work and what to expect for your profile on your free consultation.';
    if ((/\b(share|sell|pass|give|send|disclose|hand|forward)\w*\b[^?.]*\b(my|our)\s+(personal\s+)?(details|data|information|info|number|phone|email|contacts?)\b/.test(s) && /\b(you|tutee|your (company|team))\b/.test(s) && !/\b(counsell?or|advisor|adviser|callback|call back|call me|contact me)\b/.test(s)) || /\b(privacy (policy|notice)|personal data|data protection|gdpr|dpdp)\b/.test(s) || (/\bprivacy\b/.test(s) && /\b(my|data|details|information)\b/.test(s)) || /\bmy (personal )?(data|details|information|info)\b[^?.]*\b(safe|secure|protected|stored|kept|used|deleted|delete|removed?)\b/.test(s) || /\bwho (sees|can see|gets|will see|has access to) my\b/.test(s))
      return 'I can\'t answer questions about how your details are used or shared reliably from this page, so I won\'t guess. Please ask a counsellor directly.';
    if (/\bhow much (do|does|will|would) (you|you guys|tutee( connect)?|your (company|team|service|agency|consultancy)) (charge|cost|take)\b|\bdo you (charge|take (a )?(fee|commission))\b|\b(service|consultancy|consultant|agency|agent|counsell?ing|counsell?or) (fees?|charges?)\b/.test(s) || (/\b(your|tutee( connect)?'?s?) (fees?|charges?|price|pricing)\b/.test(s) && !/\b(tuition|visa|universit\w*|colleges?|living|rent|accommodation|insurance|application)\b/.test(s)))
      return 'This page doesn\'t list what our services cost, so I won\'t guess. Your first consultation is free, and a counsellor can explain any costs then. If you meant the cost of studying in the UK, ask me about tuition or living costs.';
    if (/\b(mars|jupiter|saturn|venus|pluto|outer space|world cup|ipl|premier league|bitcoin|crypto|cryptocurrenc\w*|stock market|share price|lottery|horoscope|recipes?|tell me a joke)\b/.test(s))
      return 'That\'s outside what I can help with. I answer questions about studying in the UK, such as universities, courses, visas and working while you study, using what\'s on this page.';
    if (/\b(partner\w*|tie.?ups?|affiliat\w*|official representatives?|collaborat\w*)\b/.test(s) && /\b(universit\w*|colleges?|institutions?|institutes?|schools?|unis?|providers?)\b/.test(s) && !/\b(spouse|wife|husband|children|kids|family|visa|dependants?)\b/.test(s))
      return 'Our directory lists UK institutions you can search by course, area and type. Being on it doesn\'t mean an institution is a Tutee Connect partner. Your counsellor can answer questions about any university on your shortlist.';
    return null;
  }
  function needsCounsellor(q) {
    for (var i = 0; i < NEEDS_COUNSELLOR.length; i++) { var n = NEEDS_COUNSELLOR[i]; if (n[0].test(q) && (!n[1] || n[1].test(q))) return n[2]; }
    return '';
  }
  // "universities near <a place we know>" is answered by its city instead
  function namesLandmark(q) { return /\b(near|nearby|nearest|close to|closest to|next to|around|walking distance)\b/.test(q) && LANDMARKS.some(function (l) { return l.some(function (x) { return x instanceof RegExp && x.test(q); }); }); }

  function answer(text) {
    var raw = String(text || '').trim(), r;
    kbIndex();   // picks up the live lender list and news headlines
    for (var i = 0; i < SMALL.length; i++) if (SMALL[i][0].test(raw) && tokens(raw).length <= 3) { r = { text: SMALL[i][1], small: true }; r.next = nextFor(r); return r; }
    var guar = guaranteeReply(raw);
    if (guar) { r = { text: guar, sec: '#contact', form: true, topic: 'counsellor' }; remember(r); r.next = nextFor(r); return r; }
    if (asksHowItWorks(raw.toLowerCase())) { r = fromKB('journey'); remember(r); r.next = nextFor(r); return r; }
    // "Which lenders do you partner with?" is a loan question, not about a spouse or partner
    if (/\bpartner\w*/i.test(raw) && /\b(lenders?|loans?|banks?|lending|financ\w*)\b/i.test(raw)) return answer('Which lenders do you work with for education loans?');
    var extra = extraReply(raw);
    if (extra) { r = { text: extra, sec: '#contact', form: true, topic: 'counsellor' }; remember(r); r.next = nextFor(r); return r; }
    var fix = correctTypos(raw.replace(/\bIT\b/g, 'computing'));   // "IT" only in capitals: "is it ranked?" is not about computing
    r = answerCore(fix.q);
    if (fix.fixes.length && !r.unknown) r.text = 'I read ' + fix.fixes.map(function (f) { return '“' + f[0] + '” as **' + f[1] + '**'; }).join(', ') + '.\n\n' + r.text;
    remember(r);
    r.next = nextFor(r);
    return r;
  }
  function answerCore(q) {
    var xw = HOW_X_WORK.exec(q);
    if (xw && !HOW_Q.test(q.toLowerCase())) {
      if (/\bvisas?\b/i.test(xw[3]) && !/\b(graduate|skilled|work\w*|family|dependants?|spouse|partner|visitor|tourist)\b/i.test(xw[3])) return fromKB('visa');
      q = q.replace(/\s+work\s*[?.!]*\s*$/i, '?');
    }
    var qt = tokens(q), specific = SPECIFIC.test(q);
    var unsure = !namesLandmark(q) && needsCounsellor(q.toLowerCase());
    if (unsure) return { text: unsure + '\n\nA counsellor can check it for your profile: ' + askLink('Request a callback') + ', or book a free consultation.', sec: '#contact', form: true, topic: 'counsellor' };
    if (asksHowToApply(q.toLowerCase())) return { text: 'How you apply depends on the level:\n• **Undergraduate (Bachelor\'s):** through **UCAS**, where one application covers up to five courses (deadlines in October for Oxford, Cambridge and Medicine; January for most courses)\n• **Master\'s and postgraduate:** directly through each university\'s portal, and we manage the submission for you\nOnce you accept an offer, the university issues your **CAS**, which you need for the **Student visa**.\n\nDeadlines and entry requirements differ by university and course, so your counsellor checks them for your shortlist: ' + askLink('Request a callback') + '.', sec: '#contact', form: true, topic: 'apply' };
    // who / what is Tutee Connect (the brand words are stop-words for search)
    if (/\b(who|what)\s+(are|r)\s+(you|u)\b|\b(what|who)\s+is\s+tutee|\babout\s+(tutee|your\s+company|you\s+guys)\b|\btutee\s*connect\b\s*\??$/i.test(q)) {
      return { text: (/\bwho\s+(are|r)\s+(you|u)\b/i.test(q) ? "I'm **Tutee AI**, the assistant for this page — I answer from everything on it.\n\n" : '') + kbById('about').a, sec: '#welcome', topic: 'about' };
    }
    // "tell me more" about the last answer
    if (/^(tell me |tell |say )?more( please)?[.?!]*$|^(go on|continue|elaborate|more details?|explain( more| further)?)[.?!]*$/i.test(q)) {
      if (chatCtx.uni) return uniAnswer(chatCtx.uni);
      var deeper = morePassage();
      if (deeper) return deeper;
      if (chatCtx.topic) return { text: 'That\'s everything this page says about it. A counsellor can go further for your case: ' + askLink('Request a callback') + '.', topic: chatCtx.topic, keepDeeper: true };
    }
    // a named lending partner: "do you have Tata Capital?"
    var lend = lenders().filter(function (n) { var key = n.toLowerCase().replace(/\b(bank|loan|finance|financing|first)\b/g, '').trim().split(/\s+/)[0]; return key.length > 2 && new RegExp('\\b' + key.replace(/[^a-z0-9]/g, '') + '\\b', 'i').test(q); });
    if (lend.length) return { text: 'Yes — **' + lend.join('** and **') + '** ' + (lend.length > 1 ? 'are' : 'is') + ' among our education-loan partners.\n\n' + kbById('loan').a, sec: '#financial-aid', topic: 'loan' };
    // comparisons: "Oxford vs Cambridge", "compare it with UCL", "London or Manchester?"
    if (COMPARE.test(q)) {
      var cu = findUnis(q);
      if (cu.length === 1 && chatCtx.uni && BACKREF.test(q) && cu[0].name !== chatCtx.uni.name) cu.unshift(chatCtx.uni);
      if (cu.length >= 2) return compareUnis(cu.slice(0, 4));
      var cp = findPlaces(q);
      if (cp.length >= 2) return comparePlaces(cp.slice(0, 4));
    }
    // follow-ups on the last list: "which of these are Russell Group?", "the top three"
    var ref = refine(q);
    if (ref) return ref;
    // counts: "how many universities (in Scotland / are Russell Group)"
    if (/\bhow many\b.*\b(universit\w*|unis?|institutions?|colleges?|russell)\b/i.test(q) && window.UK_UNIVERSITIES) {
      var all = window.UK_UNIVERSITIES, pl = findPlace(q), sub = all, label = 'in the UK';
      if (pl) { sub = unisIn(pl); label = 'in ' + cap(pl); }
      var rg = /russell/i.test(q);
      if (rg) { sub = sub.filter(function (u) { return u.type === 'Russell Group'; }); }
      var byType = {}; sub.forEach(function (u) { byType[u.type] = (byType[u.type] || 0) + 1; });
      return { text: 'This site lists **' + sub.length + (rg ? ' Russell Group' : '') + ' institutions ' + label + '**' + (rg ? '.' : ':\n' + Object.keys(byType).sort(function (a, b) { return byType[b] - byType[a]; }).map(function (t) { return '- ' + t + ': ' + byType[t]; }).join('\n')) + '\n\nThe universities page lets you filter them by course, area and type.', more: pl || (rg ? 'Russell Group' : null), list: sub.slice().sort(byRank), label: (rg ? 'Russell Group universities ' : 'Universities ') + label, place: pl };
    }
    // study levels: "can I do a PhD / MBA / masters?"
    if (/\b(can|could)\s+i\s+(do|study|pursue|apply\s+for|get)\b.*\b(phd|mba|master|masters|msc|ma|bachelor|bachelors|undergrad\w*|degree|doctorate)\b|\b(is|are)\s+(an?\s+)?(mba|phd|masters?|undergrad\w*)\b.*\bavailable\b/i.test(q) && !/\b(family|wife|husband|spouse|kids|children|dependants?|after)\b/i.test(q)) return fromKB('levels');
    if (/\bhow\s+long\b.*\bvisa\b|\bvisa\b.*\b(processing|how\s+long|take)\b/i.test(q)) return fromKB('processing');
    // settling-in tasks, not loans ('bank' alone would pull the loan answer)
    if (/\b(bank\s+account|gp|nhs|national\s+insurance|ni\s+number|evisa|brp)\b/i.test(q)) return fromKB('accom');
    if (/\bafter\s+(my\s+)?(graduation|graduating|degree|studies|course)\b/i.test(q) && !/skilled/i.test(q)) return fromKB('graduate');
    // "student visa" questions that aren't about work, family or refusals ('work' alone pulls the Skilled Worker answer)
    if (/\bstudent\s+visa\b/i.test(q) && !/\b(part.?time|job|jobs|hours|skilled|graduate|family|dependants?|spouse|refus\w*|success)\b/i.test(q)) return fromKB('visa');
    if (/\b(what|which)\b.*\b(need|required|documents?)\b.*\b(apply|application|admission)\b|\b(requirements?|eligib\w*)\b.*\b(apply|admission|uk)\b/i.test(q)) return fromKB('require');
    if (/\bmerit\b/i.test(q) && !findUni(q)) return fromKB('merit');
    var byMonth = intakeAnswer(q);
    if (byMonth) return byMonth;
    var near = nearAnswer(q);
    if (near) return near;
    // "universities in <place>" (checked first: "in Oxford" is a place, not the
    // university), also as a follow-up: "what about Glasgow?", "and Leeds?"
    var place = findPlace(q), named = findUni(q);
    // after a list, "what about Glasgow?" means the place, not the University of Glasgow
    var placeFollow = place && (/^(and|what about|how about|ok what about|in)\b/i.test(q) || qt.length <= 1) && (!named || (chatCtx.list && !chatCtx.uni));
    if (place && (placeFollow || /\b(universities|unis|colleges|institutions|options)\b|\b(univ\w*|colleges?)\s+(in|near|at|around)\b/i.test(q))) {
      var pList = unisIn(place), bits = [];
      var pSub = findSubject(q, true) || (placeFollow ? chatCtx.subject : null);
      if (/\brussell\b/i.test(q)) { pList = pList.filter(function (x) { return x.type === 'Russell Group'; }); bits.push('Russell Group'); }
      if (pSub) pList = pList.filter(function (x) { return knownFor(x, pSub); });
      var pLabel = (bits.length ? 'Russell Group universities' : 'Universities') + ' in ' + cap(place) + (pSub ? ' known for ' + pSub : '');
      if (pList.length) { var pa = listAnswer(pList, pLabel, place); pa.place = place; pa.subject = pSub || null; return pa; }
      if (pSub || bits.length) return { text: 'This site doesn\'t list a university in ' + cap(place) + (pSub ? ' known for ' + pSub : '') + (bits.length ? ' in the Russell Group' : '') + '. ' + askLink('See all universities in ' + cap(place), 'Universities in ' + place) + ', or ask an advisor.', place: place };
    }
    // a university: named, or "it" / "there" after one was discussed
    var u = named;
    if (!u && chatCtx.uni && FACET.test(q) && (BACKREF.test(q) || qt.length <= 2)) u = chatCtx.uni;
    if (u) {
      if (!specific) { var fa = facetAnswer(u, q); if (fa) return fa; }
      var ua = uniAnswer(u);
      if (specific) ua.text = 'Fees and exact entry requirements for ' + u.name + ' aren\'t listed on this page — an advisor can give you those for your course.\n\n' + ua.text;
      return ua;
    }
    // "best universities for <subject>"
    var subj = /\b(loans?|banks?|lenders?|visas?|scholarships?|grants?|fees?|bursar\w*|tests?|exams?|ielts|pte|toefl|languagecert|prepare|preparation|coaching)\b/i.test(q) ? null : findSubject(q);
    if (subj) {
      var exact = function (x) { return String(x.programs || '').toLowerCase().split(',').some(function (p) { return p.trim() === subj; }) ? 0 : 1; };
      var by = uniData().filter(function (x) { return knownFor(x, subj); }).sort(function (a, b) { return (exact(a) - exact(b)) || byRank(a, b); });
      if (by.length) { var sa = listAnswer(by, 'Universities known for ' + subj, subj); sa.text += ' Entry requirements depend on the course; an advisor checks them against your profile.'; sa.subject = subj; return sa; }
    }
    var ranked = scoreKB(qt);
    if (/\b(cost|costs|fees?|price|tuition|expens\w*|afford\w*|money|budget)\b/i.test(q) && !/\b(scholarship|grant|bursar|waiver|loan)/i.test(q)) ranked.forEach(function (r) { if (r.e.id === 'cost') r.s += 2.5; });
    ranked.sort(function (a, b) { return b.s - a.s; });
    var top = ranked[0];
    // "Do you offer GRE coaching?": the only overlap is a generic word and the
    // real subject never appears on the page → say so instead of guessing
    if (top && top.s >= 2) {
      var vocab = pageVocab(), unknownWords = qt.filter(function (t) { return !vocab[t] && t.length > 1; });
      var hits = qt.filter(function (t) { return top.e._k.indexOf(t) !== -1; });
      if (unknownWords.length && hits.every(function (t) { return WEAK[t]; })) top = null;
    }
    if (top && top.s >= 2) {
      var txt = top.e.a;
      // two topics in one question ("visa and loans") get both answers
      if (/\band\b|\balso\b|,/i.test(q)) ranked.slice(1, 3).forEach(function (r) { if (r.s >= 2 && r.s >= top.s * 0.5) txt += '\n\n' + r.e.a; });
      if (specific && !top.e.specific) txt += '\n\n' + ADVISOR_NOTE;
      return { text: txt, sec: top.e.sec, form: top.e.form, topic: top.e.id };
    }
    var hit = qt.length ? searchPage(qt) : null;
    if (hit) return { text: (hit.title ? '**' + hit.title.trim() + '**\n' : '') + hit.text + (specific ? '\n\n' + ADVISOR_NOTE : ''), el: hit.el };
    return { unknown: true, text: 'I couldn\'t find that on this page, and I\'d rather not guess. A counsellor can answer it for your profile: request a callback, message us on WhatsApp, or book a free consultation.' };
  }

  /* Safe markdown for answers: **bold**, links to this site's sections and
     pages, WhatsApp, "ask:" links that ask Tutee AI a question, bullet and
     numbered lists, and paragraphs. Everything else is escaped text. */
  function escAttr(s) { return esc(s).replace(/"/g, '&quot;'); }
  function mdInline(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, h) {
      h = h.replace(/&amp;/g, '&');
      if (/^ask:/.test(h)) { var qq = ''; try { qq = decodeURIComponent(h.slice(4)); } catch (e) { return t; } return '<a href="#" class="msg-ask" data-ask="' + escAttr(qq) + '">' + t + '</a>'; }
      if (/^#[\w-]+$/.test(h)) return '<a href="' + h + '" data-jump>' + t + '</a>';
      if (/^\.\/(index|universities)\.html(\?[^#\s"]*)?(#[\w-]+)?$/.test(h) || /^https:\/\/wa\.me\/\d+$/.test(h)) return '<a href="' + escAttr(h) + '" target="_blank" rel="noopener">' + t + '</a>';
      return t;
    });
  }
  function md(s) {
    var out = [], items = null, kind = '';
    function flush() { if (items) { out.push('<' + kind + '>' + items.join('') + '</' + kind + '>'); items = null; } }
    String(s).split('\n').forEach(function (line) {
      var l = line.trim(), m;
      if (!l) { flush(); return; }
      if ((m = l.match(/^[•\-]\s+(.*)$/)) || (m = l.match(/^\d+\.\s+(.*)$/))) {
        var k = /^\d/.test(l) ? 'ol' : 'ul';
        if (kind !== k) flush();
        kind = k; (items = items || []).push('<li>' + mdInline(m[1]) + '</li>');
        return;
      }
      flush(); out.push('<p>' + mdInline(l) + '</p>');
    });
    flush();
    return out.join('');
  }
  function initChat() {
    var panel = $('[data-chat]'), launcher = $('[data-chat-open]');
    if (!panel || !launcher) return;
    var list = $('[data-chat-list]', panel), chips = $('[data-chat-chips]', panel), typing = $('[data-chat-typing]', panel);
    var form = $('[data-chat-form]', panel), input = $('[data-chat-input]', panel), send = $('[data-chat-send]', panel);
    var seeded = false, small = window.matchMedia('(max-width: 640px)');
    kbIndex();
    /* The conversation is kept for this browser tab (sessionStorage), so it
       survives a reload or a move between the home and universities pages.
       Callback details (name, phone, email) are never written to it. */
    var STORE = 'tc_uk_chat', log = [], lastNext = [];
    function save() {
      var c = {};
      Object.keys(chatCtx).forEach(function (k) { c[k] = chatCtx[k]; });
      if (c.list) c.list = c.list.slice(0, 60);
      try { sessionStorage.setItem(STORE, JSON.stringify({ log: log.slice(-40), next: lastNext, ctx: c, answered: answered })); } catch (e) { /* storage unavailable */ }
    }
    function clock() { return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
    function push(who, content, actions, opts) {
      opts = opts || {};
      var m = document.createElement('div'), time = opts.time || clock();
      m.className = 'msg ' + who;
      // the visitor's own words are shown as typed, never as markup
      m.innerHTML = (who === 'ai' ? md(content) : '<p>' + esc(content) + '</p>') + '<time>' + time + '</time>';
      if (opts.keep) log.push({ who: who, text: content, time: time });
      if (actions && actions.length) {
        var row = document.createElement('div');
        row.className = 'msg-actions';
        actions.forEach(function (a) {
          var b = document.createElement(a.href ? 'a' : 'button');
          if (a.href) { b.href = a.href; if (a.tab || /^https?:/.test(a.href)) { b.target = '_blank'; b.rel = 'noopener'; } } else b.type = 'button';
          b.className = 'msg-act' + (a.hot ? ' hot' : '');
          if (a.hot && !a.href) b.setAttribute('data-cta', 'chat');   // opens the form (analytics cta_source)
          b.textContent = a.label;
          if (a.fn) b.addEventListener('click', a.fn);
          row.appendChild(b);
        });
        m.insertBefore(row, $('time', m));
      }
      list.insertBefore(m, who === 'ai' && !seeded ? chips : typing);
      if (hasGsap && !reduce && !opts.time) G.from(m, { y: 14, opacity: 0, duration: 0.4, ease: 'expo.out' });
      list.scrollTop = list.scrollHeight;
    }
    // suggested next questions: only the latest set stays tappable
    function suggest(qs) {
      lastNext = qs || [];
      $$('.chat-next', list).forEach(function (n) { n.remove(); });
      if (!lastNext.length) return;
      var row = document.createElement('div');
      row.className = 'chat-chips chat-next';
      row.setAttribute('aria-label', 'Suggested questions');
      lastNext.forEach(function (q) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = q;
        b.addEventListener('click', function () { say(q); });
        row.appendChild(b);
      });
      list.insertBefore(row, typing);
      list.scrollTop = list.scrollHeight;
    }
    function typingOn(on) { typing.classList.toggle('is-on', on); list.scrollTop = list.scrollHeight; }
    function restore() {
      var s = null;
      try { s = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (e) { s = null; }
      if (!s || !s.log || !s.log.length) return false;
      push('ai', WELCOME, null, { time: s.log[0].time });
      seeded = true; chips.hidden = true;
      s.log.forEach(function (e) { push(e.who, e.text, null, { keep: true, time: e.time }); });
      if (s.ctx) Object.keys(chatCtx).forEach(function (k) { if (k in s.ctx) chatCtx[k] = s.ctx[k]; });
      answered = s.answered || 0;
      suggest(s.next);
      return true;
    }
    function seed() { if (!seeded && !restore()) { push('ai', WELCOME); seeded = true; } }
    function open() { loadUniData(); seed(); panel.classList.add('is-open'); panel.setAttribute('aria-hidden', 'false'); launcher.setAttribute('aria-expanded', 'true'); launcher.classList.add('is-hidden'); setTimeout(function () { input.focus(); }, 250); }
    function close() { panel.classList.remove('is-open'); panel.setAttribute('aria-hidden', 'true'); launcher.setAttribute('aria-expanded', 'false'); launcher.classList.remove('is-hidden'); }
    function reset() {
      $$('.msg, .chat-next', list).forEach(function (n) { n.remove(); }); seeded = false; stage = 'idle'; chips.hidden = false;
      log = []; lastNext = []; answered = 0;
      chatCtx = { uni: null, list: null, label: '', more: null, place: null, subject: null, topic: null, deeper: 0 };
      try { sessionStorage.removeItem(STORE); } catch (e) { /* storage unavailable */ } input.value = ''; sync(); typingOn(false); seed(); }
    function sync() { send.disabled = !input.value.trim(); }
    function showMe(target) {
      return function () {
        var el = typeof target === 'string' ? $(target) : target;
        if (!el) { location.href = HOME + (typeof target === 'string' && target.charAt(0) === '#' ? target : ''); return; }
        // Phase 14: once atlas.js has built the FAQ tiles (ft-q01 … ft-q15) the static list is hidden,
        // so show the matching tile (opening "More questions" first for 10-15) and turn it over.
        if (el.classList && el.classList.contains('faq-item') && !el.offsetParent) {
          var k = $$('#faq .faq-item').indexOf(el), tile = k > -1 && document.getElementById('ft-q' + (k < 9 ? '0' : '') + (k + 1));
          if (tile) {
            var faqMore = $('#faq.is-short [data-faq-more]');
            if (faqMore && tile.classList.contains('ft-extra')) faqMore.click();
            if (small.matches) close();
            scrollToEl(tile, -90);
            var front = $('.ft-front', tile);
            // later than this click, which would otherwise turn it back; on phones opening a strip closes the
            // one above it, so scroll again once it has opened
            if (front && !tile.classList.contains('is-turned')) setTimeout(function () { front.click(); scrollToEl(tile, -90); }, 900);
            return;
          }
        }
        if (small.matches) close();
        scrollToEl(el, -90);
        if (el.classList && el.classList.contains('faq-item') && !el.classList.contains('is-open')) { var b = $('.faq-q', el); if (b) setTimeout(function () { b.click(); }, 900); }
        // a service in the home page directory: open its detail
        if (el.hasAttribute && el.hasAttribute('data-svc-item')) { var sb = $('.svc-btn', el); if (sb && sb.getAttribute('aria-expanded') !== 'true') setTimeout(function () { sb.click(); }, 900); }
      };
    }
    function actionsFor(r) {
      var a = [];
      if (r.unknown) {
        a.push({ label: 'Message an advisor', href: WA_URL, hot: true });
        a.push({ label: 'Request a callback', fn: function () { say('Request a callback'); } });
        a.push({ label: 'Book a free consultation', fn: function () { close(); goToForm(); } });
        return a;
      }
      if (r.uni) {
        a.push({ label: 'Open details', fn: function () { openUni(r.uni, launcher); } });
        a.push({ label: isShort(r.uni.name) ? 'Shortlisted ♥' : 'Shortlist ♥', fn: function (e) { setShort(r.uni.name, true); e.currentTarget.textContent = 'Shortlisted ♥'; } });
        a.push({ label: 'Ask an advisor', fn: function () { setShort(r.uni.name, true); close(); goToForm('University Selection'); } });
        return a;
      }
      if (r.more) a.push({ label: 'See them all', href: directoryUrl('q=' + encodeURIComponent(r.more)) });
      if (r.sec && r.sec !== '#contact') a.push({ label: 'Show me', fn: showMe(r.sec) });
      if (r.el) a.push({ label: 'Show me', fn: showMe(r.el) });
      if (r.form) a.push({ label: 'Book a free consultation', hot: true, fn: function () { close(); goToForm(); } });
      if (/advisor can confirm/.test(r.text)) a.push({ label: 'Ask an advisor', href: WA_URL });
      return a;
    }
    /* Lead capture in the chat (as on the Finland and New Zealand pages):
       "Request a callback", "talk to a counsellor", "call me"… asks for name,
       phone and email, then sends them to this site's /api/enquiry, which adds
       them to the UK Leads sheet and emails the team. Nothing is sent unless
       the visitor types their details; "cancel" stops it at any point. */
    var LEAD_RE = /^(request a (call ?back|callback)|evaluate my profile|talk to a counsell?or|book a (free )?(consultation|call|counselling call)|call me( back)?|i want to (talk|speak) to (a|someone|someone from your team|a counsell?or))\b|\b(talk|speak) to (a |an )?(human|person|counsell?or|advisor|someone|agent)\b|\bcall ?back\b/i;
    var stage = 'idle', lead = { name: '', phone: '', email: '' };
    function submitLead() {
      var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 25000);
      return fetch(ENQUIRY_ENDPOINT, {
        method: 'POST', signal: ctl ? ctl.signal : undefined,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          subject: 'New Lead from Chatbot!', from_name: 'Tutee AI Counsellor',
          name: lead.name, phone: lead.phone, email: lead.email,
          destination: 'Chatbot General Inquiry', form_location: 'Tutee AI chat', page: enquiryPage(), branch: UAE ? 'Dubai' : 'Chennai'
        })
      }).then(function (r) { return r.json().catch(function () { return { success: false }; }); })
        .then(function (res) { clearTimeout(t); return res; }, function (e) { clearTimeout(t); throw e; });
    }
    var LEAD_FALLBACK = [{ label: 'Use the form', hot: true, fn: function () { close(); goToForm(); } }, { label: 'WhatsApp us', href: WA_URL }];
    function leadReply(text, actions) { return { text: text, lead: true, actions: actions || [] }; }
    // the reply (or a promise of it) while the details flow is running, otherwise null
    function leadStep(q) {
      if (stage !== 'idle' && /^(cancel|stop|no thanks|never ?mind|skip)\b/i.test(q)) { stage = 'idle'; return leadReply('No problem, I’ve stopped. What else would you like to know?'); }
      if (stage !== 'idle' && /\?$/.test(q)) stage = 'idle';   // a question mid-flow: answer it instead
      if (stage === 'name') {
        if (!checkName(q).ok) return leadReply('Could you type your **full name**? (Or type **cancel**.)');
        lead.name = q.slice(0, 120); stage = 'phone';
        return leadReply('Thanks ' + q.split(/\s+/)[0] + '! What’s the best **phone number** to reach you on? Please include the country code, e.g. ' + (UAE ? '+971 50 123 4567' : '+91 98765 43210') + '.');
      }
      if (stage === 'phone') {
        var d = q.replace(/\D/g, '');
        if (/[^\d\s()+.-]/.test(q) || d.length < 7 || d.length > 15) return leadReply('That doesn’t look like a valid phone number. Please enter it with the country code, e.g. ' + (UAE ? '+971 50 123 4567' : '+91 98765 43210') + ', or type **cancel**.');
        lead.phone = q.slice(0, 40); stage = 'email';
        return leadReply('Got it. Lastly, what’s your **email address**?');
      }
      if (stage === 'email') {
        if (!checkEmail(q).ok) return leadReply('That doesn’t look like a valid email address. Could you check it, or type **cancel**?');
        lead.email = q.slice(0, 200); stage = 'idle';
        return submitLead().then(function (res) {
          if (res && res.success) pushEvent('chat_lead', { lead_id: res.lead_id || '' });
          return res && res.success
            ? leadReply('✅ **Done!** A counsellor will call or WhatsApp you within 24 hours.\n\nAnything else I can help with in the meantime?')
            : leadReply('Sorry, that didn’t go through. Please use the consultation form or WhatsApp us.', LEAD_FALLBACK);
        }, function () { return leadReply('Network error while sending. Please use the consultation form or WhatsApp us.', LEAD_FALLBACK); });
      }
      if (LEAD_RE.test(q)) {
        stage = 'name'; lead = { name: '', phone: '', email: '' };
        return leadReply('Happy to set that up. A counsellor reviews your profile personally and replies within **24 hours**.\n\nWhat’s your **full name**? (Type **cancel** any time to stop.)');
      }
      return null;
    }
    function say(text) {
      text = (text || '').trim();
      if (!text) return;
      // messages that belong to a callback request (name, phone, email) are not kept
      var private_ = stage !== 'idle' || LEAD_RE.test(text);
      push('me', text, null, { keep: !private_ }); input.value = ''; input.style.height = ''; input.style.overflowY = 'hidden'; sync(); chips.hidden = true;
      suggest([]);
      typingOn(true);
      // the full university list (499) is fetched on the first question only
      var pause = new Promise(function (r) { setTimeout(r, reduce ? 0 : 450 + Math.min(500, text.length * 6)); });
      Promise.all([loadUniData(), pause]).then(function () {
        var step = leadStep(text);
        return step === null ? answer(text) : step;
      }).then(function (r) {
        typingOn(false);
        push('ai', r.text, r.lead ? r.actions : actionsFor(r), { keep: !r.lead });
        suggest(r.lead ? [] : r.next);
        save();
      });
    }
    // links inside answers: "ask:" links ask the question, section links scroll to it
    list.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-ask], a[data-jump]');
      if (!a) return;
      e.preventDefault();
      if (a.hasAttribute('data-ask')) { say(a.getAttribute('data-ask')); return; }
      var h = a.getAttribute('href');
      if (h === '#contact') { close(); goToForm(); return; }
      showMe(h)();
    });
    launcher.addEventListener('click', open);
    $$('[data-chat-open-inline]').forEach(function (b) { b.addEventListener('click', open); });
    $('[data-chat-close]', panel).addEventListener('click', close);
    $('[data-chat-reset]', panel).addEventListener('click', reset);
    $('[data-chat-contact]', panel).addEventListener('click', function () { close(); goToForm(); });
    $$('button', chips).forEach(function (c) {
      c.addEventListener('click', function () {
        if (c.hasAttribute('data-chat-book')) { close(); goToForm(); return; }
        say(c.textContent);
      });
    });
    // grows with the text; a scrollbar only once it passes the maximum height
    input.addEventListener('input', function () { sync(); input.style.height = 'auto'; input.style.height = Math.min(110, input.scrollHeight) + 'px'; input.style.overflowY = input.scrollHeight > 110 ? 'auto' : 'hidden'; });
    input.style.overflowY = 'hidden';
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); say(input.value); } });
    form.addEventListener('submit', function (e) { e.preventDefault(); say(input.value); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) close(); });
    window.TC_ask = answer; // handy for testing in the console
    // open the chat and ask on the visitor's behalf (the university sheet uses this)
    window.TC_askAbout = function (q) { open(); say(q); };
    window.TC_loadUnis = loadUniData;
  }

  /* Sections that are off screen pause their infinite CSS animations. */
  function initSections() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('is-off', !e.isIntersecting); });
    }, { rootMargin: '0px' });  // paused the moment a section leaves the screen; resuming carries on seamlessly
    $$('[data-section], #uk-news, .velocity, .site-footer').forEach(function (el) { io.observe(el); });
  }
  /* Live UK study news (GET /api/news). Fetched when the strip is about to
     scroll into view; cards are built with textContent (feed text is never
     parsed as HTML). If the feed is unreachable the strip removes itself. */
  function initNews() {
    var sec = $('[data-news]');
    if (!sec) return;
    var list = $('[data-news-list]', sec), meta = $('[data-news-meta]', sec), done = false;
    var rtf = window.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' }) : null;
    function ago(iso) {
      var s = (Date.now() - new Date(iso).getTime()) / 1000;
      if (!rtf || isNaN(s)) return '';
      if (s < 3600) return rtf.format(-Math.max(1, Math.round(s / 60)), 'minute');
      if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
      return rtf.format(-Math.round(s / 86400), 'day');
    }
    function el(tagName, cls, txt) { var e = document.createElement(tagName); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
    // our own licensed UK photos, one per card (credits: footer and
    // assets/img/photos/CREDITS.md); publishers' pictures are never used,
    // nor a recognisable university, which could look tied to a bad story
    var PHOTOS = ['westminster', 'library', 'edinburgh', 'city', 'cardiff', 'notting-hill', 'belfast', 'edinburgh'];
    function render(items) {
      list.textContent = '';
      // a short list is repeated so the moving strip has no gap in it
      var real = items.filter(function (n) { return /^https:\/\//.test(n.link); }).slice(0, 8), run = real.slice();
      if (!real.length) { sec.hidden = true; return; }
      while (run.length < Math.max(8, Math.ceil(window.innerWidth / 314) + 1)) run = run.concat(real);
      run.forEach(function (n, i) {
        var a = el('div', 'news-card');   // names its publisher but links nowhere: visitors stay on this page (owner, Dec 2026)
        var fig = el('span', 'news-img'), img = document.createElement('img');
        // built ~800px before the strip scrolls in, so fetch + decode right away
        // (decoding at first paint caused a visible hitch)
        img.src = './assets/img/news/' + PHOTOS[i % PHOTOS.length] + '.webp'; img.alt = ''; img.decoding = 'async'; img.width = 240; img.height = 200;
        if (img.decode) img.decode().catch(function () {});
        img.addEventListener('error', function () { fig.classList.add('is-broken'); });
        fig.appendChild(img);
        var body = el('span', 'news-body');
        var src = el('span', 'news-src', n.source + (n.date ? ' · ' + ago(n.date) : ''));
        body.appendChild(src);
        body.appendChild(el('b', 'news-h', n.title));
        if (n.summary) body.appendChild(el('span', 'news-sum', n.summary));
        a.appendChild(fig); a.appendChild(body);
        if (i >= real.length) a.setAttribute('aria-hidden', 'true');
        list.appendChild(a);
      });
      // ticker: a hidden second copy makes the loop seamless in both directions
      Array.prototype.slice.call(list.children).forEach(function (c) {
        var d = c.cloneNode(true); d.setAttribute('aria-hidden', 'true'); list.appendChild(d);
      });
      list.removeAttribute('aria-busy');
      drift();
    }
    /* The strip moves by itself and can be swiped (or dragged with a mouse) both
       ways, paused or not. It waits while a finger or the mouse is on it, and
       for 4 s after. It is moved with a transform, not by scrolling: a scrolling
       strip showed blank cards on the client's phone (Dec 2026). */
    function drift() {
      var rail = list.parentNode, x = 0, v = 0, last = 0, raf = 0, wait = 0, half = 0;
      var over = false, keys = false, drag = null, moved = false;
      if (reduce) return;   // reduced motion: a plain sideways scroller (uk.css)
      function hold() { wait = performance.now() + 4000; }
      function measure() { var c = list.children; half = c[c.length / 2].offsetLeft - c[0].offsetLeft; }
      // two identical copies: going past the end of one is the start of the other
      function put(to) {
        x = half > 0 ? ((to % half) + half) % half : 0;
        list.style.transform = 'translate3d(' + (-x).toFixed(2) + 'px,0,0)';
      }
      function tick(t) {
        raf = requestAnimationFrame(tick);
        var dt = Math.max(0, Math.min(50, t - last)); last = t;
        if (drag) return;
        if (v) {   // glide on after a flick
          put(x + v * dt); v *= Math.exp(-dt / 325); hold();
          if (Math.abs(v) < 0.02) v = 0;
          return;
        }
        if (over || keys || t < wait || sec.classList.contains('is-paused')) return;
        put(x + dt * 0.038);
      }
      // touch-action: pan-y (uk.css) leaves up/down to the page, sideways to us
      rail.addEventListener('pointerdown', function (e) {
        if (!e.isPrimary || e.button !== 0) return;
        measure(); v = 0; moved = false;
        drag = { id: e.pointerId, x: e.clientX, left: x, lx: e.clientX, t: performance.now(), v: 0 };
      });
      window.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, now = performance.now(), dt = now - drag.t;
        if (Math.abs(dx) > 5) moved = true;
        if (dt > 0) { drag.v = 0.7 * (drag.lx - e.clientX) / dt + 0.3 * drag.v; drag.lx = e.clientX; drag.t = now; }
        if (moved) put(drag.left - dx);
      });
      ['pointerup', 'pointercancel'].forEach(function (ev) {
        window.addEventListener(ev, function (e) {
          if (!drag || e.pointerId !== drag.id) return;
          if (moved && ev === 'pointerup' && performance.now() - drag.t < 80) v = Math.max(-3, Math.min(3, drag.v));
          drag = null; hold();
        });
      });
      // a swipe is never a tap
      rail.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
      rail.addEventListener('dragstart', function (e) { e.preventDefault(); });
      rail.addEventListener('wheel', function (e) {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault(); v = 0; put(x + e.deltaX); hold();
      }, { passive: false });
      rail.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') over = true; });
      rail.addEventListener('pointerleave', function () { over = false; });
      rail.addEventListener('focusin', function (e) {
        keys = e.target.matches(':focus-visible');
        if (keys) { measure(); v = 0; put(e.target.offsetLeft - list.firstChild.offsetLeft - 24); }
      });
      rail.addEventListener('focusout', function () { keys = false; });
      // back on this tab: the strip is where the reader left it
      document.addEventListener('visibilitychange', function () { if (!document.hidden) hold(); });
      function run(on) {
        cancelAnimationFrame(raf); raf = 0;
        if (on) { last = performance.now(); measure(); raf = requestAnimationFrame(tick); }
      }
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { run(es[es.length - 1].isIntersecting); }).observe(rail);
      else run(true);
    }
    // the live feed only: with nothing live to show, the strip hides itself
    function get(url) {
      // a request that hangs counts as failed after 9 s, else the empty cards stay
      return new Promise(function (ok, no) {
        setTimeout(function () { no(new Error('news timeout')); }, 9000);
        fetch(url, { headers: { Accept: 'application/json' } })
          .then(function (r) { if (!r.ok) throw new Error('news ' + r.status); return r.json(); }).then(ok, no);
      });
    }
    // one dropped request (common on a phone connection) must not lose the
    // news: try again after 1.5, 4 and 10 s before hiding the strip
    var WAITS = [1500, 4000, 10000];
    function fetchNews(n) {
      return get('/api/news').catch(function (e) {
        if (n >= WAITS.length) throw e;
        return new Promise(function (ok) { setTimeout(ok, WAITS[n]); }).then(function () { return fetchNews(n + 1); });
      });
    }
    function load() {
      if (done) return; done = true;
      fetchNews(0)
        .then(function (j) {
          var items = j && j.items ? j.items.filter(function (n) { return n.title && n.link; }) : [];
          sec.hidden = false;
          if (!items.length) { sec.hidden = true; if (hasGsap) idle(function () { ScrollTrigger.refresh(); }); return; }
          var h0 = sec.offsetHeight;
          render(items);
          if (j.updated && meta) meta.textContent = 'Updated ' + ago(j.updated) + ' · ' + Array.from(new Set(items.map(function (n) { return n.source; }))).join(', ');
          // re-measuring every scroll trigger mid-scroll caused a hitch; only
          // needed if the strip changed height, and then only when idle
          if (hasGsap && sec.offsetHeight !== h0) idle(function () { ScrollTrigger.refresh(); });
        })
        .catch(function () {
          sec.hidden = true; if (hasGsap) idle(function () { ScrollTrigger.refresh(); });
          // still nothing: ask again when the connection comes back
          window.addEventListener('online', function () { done = false; load(); }, { once: true });
        });
    }
    // fetched once the page is idle after load, so the request, image fetches
    // and decodes happen before the reader scrolls near the strip; the
    // observer is the fallback for a very fast scroll before that
    if (document.readyState === 'complete') idle(load);
    else window.addEventListener('load', function () { idle(load); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '800px 0px' });
      io.observe(sec);
    } else load();
  }
  /* Images ahead of the reader: once the page has loaded, any lazy image
     within ~1.5 screens (and along the sideways services strip) is fetched
     and decoded off the main thread before it scrolls in. Decoding at first
     paint is what caused visible hitches (up to ~400 ms) on first scroll. */
  function initImageWarmup() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var im = e.target;
        io.unobserve(im);
        im.loading = 'eager';
        var ready = im.complete ? Promise.resolve() : new Promise(function (r) { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); });
        ready.then(function () { if (im.decode && im.naturalWidth) im.decode().catch(function () {}); });
      });
    }, { rootMargin: '150% 300% 150% 300%' });
    $$('img[loading="lazy"]').forEach(function (im) { io.observe(im); });
    // The services strip is the one place many photos appear at once (as it
    // pins and slides), so they are
    // warmed straight away rather than waiting to be within range.
    $$('.svc-img').forEach(function (im) { io.unobserve(im); im.loading = 'eager'; im.decode && im.decode().catch(function () {}); });
    // Nov 2026: then, while the visitor reads, the rest of the photos are
    // fetched and decoded one at a time, in page order, so the first scroll
    // through the page never waits on a decode (measured on a low-end laptop
    // GPU: first-pass frames ~20 ms against ~10 ms once images were decoded).
    // Not on Save-Data or slow (2G/3G) connections: there they load as needed.
    var cn = navigator.connection;
    if (cn && (cn.saveData || /(^|-)(2g|3g)$/.test(cn.effectiveType || ''))) return;
    // the page's own photos only (not the ~70 flag icons of the phone-code list)
    var queue = $$('main img, .site-footer img').filter(function (im) {
      return !im.closest('.uk-hero') && (im.getAttribute('src') || '').indexOf('assets/') !== -1;
    });
    var ric = window.requestIdleCallback || function (fn) { return setTimeout(fn, 120); };
    function nextImage() {
      var im = queue.shift();
      if (!im) return;
      io.unobserve(im);
      im.loading = 'eager';
      var ready = im.complete ? Promise.resolve() : new Promise(function (r) { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); });
      ready.then(function () { return im.decode && im.naturalWidth ? im.decode().catch(function () {}) : null; })
        .then(function () { ric(nextImage, { timeout: 800 }); });
    }
    setTimeout(function () { ric(nextImage, { timeout: 800 }); }, 1200);
  }
  /* Sections below the hero use content-visibility: auto (uk.css), so the
     first paint lays out only the hero. Left alone, each section would then
     be laid out for the first time as it scrolls into view (a ~25 ms hitch
     each on a slow laptop). After load, while the browser is idle, they are
     laid out one at a time instead (asking for a size inside a section makes
     the browser lay it out and keep the result), nearest section first. */
  // other measuring that has to wait for the same quiet moments: { sec, steps },
  // run just after that section (the review stage adds its fitting here)
  var warmJobs = [];
  var warmed = false;   // true once every section has its final height
  /* Laying out a skipped section also starts the one-off animations inside it
     (an entrance, the spark of the first Settle level), and their clock stands
     still for as long as the section is skipped. They never end, and Chrome
     keeps drawing frames for them: a still page redrew itself on every refresh
     (90-100 times a second, measured). So they are ended here; nobody has seen
     that section yet. Loops and paused animations are left to the CSS. */
  function settle(sec) {
    if (!sec.getAnimations) return;
    var r = sec.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) return;   // on screen: let it play
    sec.getAnimations({ subtree: true }).forEach(function (a) {
      if (a.playState !== 'running' || !a.effect || a.effect.getComputedTiming().iterations === Infinity) return;
      try { a.finish(); } catch (e) { /* no end to go to */ }
    });
  }
  function prerenderSections() {
    if (!window.CSS || !CSS.supports('content-visibility', 'auto')) { warmed = true; return; }
    var secs = [], all = $$('main > section:not(.uk-hero), .site-footer');
    all.forEach(function (s) {
      secs.push(s);
      // the same happens to a section left behind halfway through its entrance
      // (a jump to the form passes them all): ended once it is skipped again
      s.addEventListener('contentvisibilityautostatechange', function (e) { if (e.target === s && e.skipped) setTimeout(function () { settle(s); }, 0); });
      warmJobs.forEach(function (j) { if (j.sec === s) secs.push.apply(secs, j.steps); });
    });
    var ric = window.requestIdleCallback || function (fn) { return setTimeout(function () { fn({ timeRemaining: function () { return 8; } }); }, 60); };
    // Dec 2026: not while the visitor is scrolling (or tapping, typing). The
    // short idle gaps between scroll frames would start a section's layout
    // (~25 ms, ~110 ms on a slow phone) and drop frames; it resumes once the
    // page has been still a moment.
    var lastBusy = 0, since = performance.now(), busy = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'];
    function onBusy() { lastBusy = performance.now(); }
    busy.forEach(function (t) { window.addEventListener(t, onBusy, { capture: true, passive: true }); });
    function step(deadline) {
      var now = performance.now();
      if (now - lastBusy < 400) { since = now + 400; setTimeout(function () { ric(step, { timeout: 800 }); }, 400); return; }
      // The hero's animations keep the browser drawing every frame, and on a
      // slow device that can leave only 1-2 ms gaps between frames for many
      // seconds: after 0.8 s of such waiting, one step goes ahead anyway.
      var one = deadline.didTimeout || now - since > 800, later = false;
      while (secs.length && (one || deadline.timeRemaining() > 6)) {
        one = false; since = now;
        var sec = secs.shift();
        // (a step that returns false is not ready yet: it goes first again,
        // after a short wait)
        if (typeof sec === 'function') { if (sec() === false) { secs.unshift(sec); later = true; break; } continue; }
        void (sec.lastElementChild || sec).getBoundingClientRect();
        settle(sec);
      }
      if (later) setTimeout(function () { ric(step, { timeout: 800 }); }, 300);
      else if (secs.length) ric(step, { timeout: 800 });
      else {
        warmed = true;
        busy.forEach(function (t) { window.removeEventListener(t, onBusy, true); });
        // once more for any that were started in the meantime (late scripts, or
        // Chrome's own layout pass a few seconds after load)
        setTimeout(function () { ric(function () { all.forEach(settle); }, { timeout: 2000 }); }, 1500);
      }
    }
    ric(step, { timeout: 800 });
  }
  /* small jobs run between frames, ~8 ms at a time */
  var idleQ = [];
  function idle(fn) { idleQ.push(fn); if (idleQ.length === 1) yieldThen(runIdle); }
  function runIdle() {
    var t = performance.now();
    while (idleQ.length && performance.now() - t < 8) idleQ.shift()();
    if (idleQ.length) yieldThen(runIdle);
  }
  function yieldThen(fn) {
    if (window.scheduler && typeof window.scheduler.yield === 'function') window.scheduler.yield().then(fn);
    else setTimeout(fn, 0);
  }

  /* ================================================================ boot */
  function boot() {
    // phase 1 — what the first screen needs, before the first paint
    utm();   // capture campaign tags on arrival (on every page), for the rest of the visit
    initDirectoryLinks();
    initLenis();
    initDropdowns();
    initWizard();
    initBoardingPass();
    initHeroPass();
    initAnchors();
    initChrome();
    initMenu();
    initGoto();
    initLiveIn();
    initForm();
    initShortlistFab();
    initVerify();
    initRotator();
    initTour();
    initSections();
    initServiceSkip();
    heroEntrance();
    // phase 2 — below-the-fold features, after the first frame, one per task
    // (anything that builds DOM a scroll effect animates must run before initScrollFx)
    // how long each deferred setup step takes (read window.__tcBoot when profiling)
    var bootTimes = window.__tcBoot = [];
    var later = [initPointer, initVelocity, initMap, initNews, initStories, initFaq, initGrants, initServicePanel, initScrollFx, initChat, initSparks];
    function next() {
      var fn = later.shift();
      if (fn) { var t0 = performance.now(); fn(); bootTimes.push([fn.name, Math.round(performance.now() - t0)]); yieldThen(next); return; }
      if (hasGsap) ScrollTrigger.refresh();
      arriveAtHash();
      warmUp();
    }
    // after the first frame, or after 200ms if frames are paused (hidden tab)
    var started = false, go = function () { if (started) return; started = true; setTimeout(next, 0); };
    requestAnimationFrame(go); setTimeout(go, 200);
    // shared hooks for universities.html (directory shortlist feeds the same form)
    window.TC = { enhanceSelect: enhanceSelect, refreshSelect: refreshSelect, ctx: ctx, renderCarry: renderCarry, goToForm: goToForm, setInterest: setInterest, reduce: reduce, hasGsap: hasGsap, lenis: lenis, openUni: openUni, setShort: setShort, isShort: isShort, onShortlist: onShortlist };
    // The photo warm-up and section pre-layout start once both the page has
    // loaded and the start-up above has finished (the home page can reach its
    // load event before this script runs: then they no longer compete with
    // the start-up). A load that comes after the start-up refreshes the
    // scroll positions as before; one that came first is covered by the
    // refresh at the end of the start-up.
    var warm = 2;
    function warmUp() { if (--warm) return; idle(initImageWarmup); prerenderSections(); }
    onLoad(function () { if (hasGsap && warm === 1) ScrollTrigger.refresh(); warmUp(); });
    if (document.fonts && document.fonts.ready && hasGsap) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
  // back/forward cache: a page restored after the fade-out hand-off must be visible
  window.addEventListener('pageshow', function () { root.classList.remove('leaving'); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
