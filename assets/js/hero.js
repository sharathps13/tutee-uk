/* Tutee Connect UK — hero photo depth.
 *   - scroll: the Westminster photograph moves at a third of the page's
 *     speed, so the hero scrolls away like a window onto the city
 *   - pointer (fine pointers only): the photo drifts a few pixels against
 *     the pointer
 * Off with reduced motion. The drifting clouds, Thames glints, glow and
 * light sweep are CSS (uk.css). */
(function () {
  'use strict';
  var hero = document.querySelector('.uk-hero');
  var photo = document.querySelector('[data-hero-photo]');
  if (!hero || !photo) return;
  // the light effects wait until the photograph has loaded
  var frame = photo.querySelector('.uk-hero-frame'), img = photo.querySelector('img');
  function show() { if (frame) frame.classList.add('is-loaded'); }
  // Dec 2026 (performance): their two textures are no longer fetched with the
  // first paint (uk.css holds their background-image back until .is-loaded).
  // They are fetched and decoded here, after the photograph, so they still
  // fade in complete. Same files as the url()s in uk.css (.fx-clouds i, .fx-water i).
  var FX = ['./assets/img/hero/fx-clouds.webp', './assets/img/hero/fx-water.webp'], fxStarted = false;
  function loaded() {
    if (!frame || fxStarted) return;
    fxStarted = true;
    var left = FX.length;
    function one() { if (--left === 0) show(); }
    FX.forEach(function (src) {
      var im = new Image();
      im.onload = function () { if (im.decode) im.decode().then(one, one); else one(); };
      im.onerror = one;
      im.src = src;
    });
  }
  function ready() { if (img && img.decode) img.decode().then(loaded, loaded); else loaded(); }
  if (!img || img.complete) ready(); else { img.addEventListener('load', ready, { once: true }); img.addEventListener('error', loaded, { once: true }); }
  setTimeout(loaded, 6000); // never hold the effects back for long
  setTimeout(show, 9000);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ------------------------------------------------------------ scroll */
  var sraf = 0, idle = 0, heroH = 0, moving = false;
  function scrollPos() { var l = window.__tcLenis; return l ? l.animatedScroll : window.pageYOffset; }
  // the hero's height is read once (and after a resize), not on every frame:
  // reading layout while scrolling forced pending restyles to run on the spot
  window.addEventListener('resize', function () { heroH = 0; }, { passive: true });
  function onScroll() {
    if (sraf) return;
    sraf = requestAnimationFrame(function () {
      sraf = 0;
      var y = scrollPos(), h = heroH || (heroH = hero.offsetHeight);
      if (y > h) return;
      if (!moving) { moving = true; photo.classList.add('is-scrolling'); }
      photo.style.setProperty('--sy', (y * 0.33).toFixed(1) + 'px');
      clearTimeout(idle);
      idle = setTimeout(function () { moving = false; photo.classList.remove('is-scrolling'); }, 160);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ----------------------------------------------------------- pointer */
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var raf = 0, x = 0, yy = 0;
  hero.addEventListener('pointermove', function (e) {
    x = e.clientX / window.innerWidth - 0.5;
    yy = e.clientY / window.innerHeight - 0.5;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      photo.style.setProperty('--px', (x * -18).toFixed(1) + 'px');
      photo.style.setProperty('--py', (yy * -12).toFixed(1) + 'px');
    });
  });
  hero.addEventListener('pointerleave', function () {
    photo.style.removeProperty('--px');
    photo.style.removeProperty('--py');
  });
})();
