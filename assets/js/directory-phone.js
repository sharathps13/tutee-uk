/* The university page on phones (option B, chosen by the client in December 2026).
 *
 * Two views, switched by .ux-list on <html> (directory-phone.css):
 *   explore  photo hero, nations, swipe rows, courses
 *   list     photo heading, search, filters and results (universities.js draws the results)
 * A tap on a nation, course or "See all", or typing in the search box, opens the list with that filter.
 * The phone's own Back button returns to explore. Larger screens ignore both views. */
(function () {
  'use strict';
  var root = document.documentElement, phone = window.matchMedia('(max-width: 759px)');
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var icon = function (n) { return '<svg class="icon icon-sm" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var PHOTO = { England: 'parliament', Scotland: 'edinburgh', Wales: 'cardiff', 'N. Ireland': 'belfast' };
  var SHELVES = [['Russell Group', { type: 'Russell Group' }], ['In London', { area: 'c:London' }]];
  // course group -> its icon (symbols in universities.html)
  var ICONS = { business: 'trend', computing: 'grid', engineering: 'compass', medicine: 'shield', law: 'bank', science: 'flask', social: 'users', art: 'filepen', performing: 'play', media: 'msg', architecture: 'building', education: 'cap', agriculture: 'leaf', sport: 'award', theology: 'book' };

  function start() {
    var D = window.TC_dir, TC = window.TC || {}, box = $('[data-ux]');
    if (!D || !box) return;
    var title = $('[data-ux-title]'), count = $('[data-ux-count]'), photo = $('[data-ux-photo]'), input = $('[data-dir-q]'), form = $('[data-dir-search-form]');
    var built = false, homeY = 0, pushed = false, hearts = {};
    var isList = function () { return root.classList.contains('ux-list'); };

    function jump(y) {
      if (TC.lenis) { if (TC.lenis.resize) TC.lenis.resize(); TC.lenis.scrollTo(y, { immediate: true, force: true }); }
      window.scrollTo({ top: y, behavior: 'instant' });
    }
    function fits(f) {
      return D.data().filter(function (u) {
        return (!f.type || u.type === f.type) && (!f.course || D.coursesOf(u).indexOf(f.course) > -1) &&
          (!f.area || (f.area.slice(0, 2) === 'n:' ? D.nationOf(u) : D.cityOf(u)) === f.area.slice(2));
      });
    }

    /* ---- list heading: follows whatever filters are on */
    function heading(s, n) {
      var a = s.area === 'all' ? '' : s.area.slice(2), nation = a;
      if (a && s.area.slice(0, 2) === 'c:') { var one = fits({ area: s.area })[0]; nation = one ? D.nationOf(one) : 'England'; }
      var place = a === 'N. Ireland' ? 'Northern Ireland' : a;
      var c = s.course === 'all' ? '' : D.courses.filter(function (x) { return x[0] === s.course; })[0][1];
      var t = s.type === 'all' ? '' : { College: 'Colleges', Public: 'Public universities', Private: 'Private providers', Specialist: 'Specialist institutions' }[s.type] || s.type;
      var what = c || t;
      title.textContent = what ? what + (place ? ' in ' + place : '') : place || (s.q ? 'Search results' : 'All universities');
      count.textContent = n + (n === 1 ? ' institution' : ' institutions');
      var short = { course: c.split(/,| &/)[0] || 'Course', area: place || 'Area', type: s.type === 'all' ? 'Type' : s.type };
      Object.keys(short).forEach(function (k) { var v = $('[data-dir-' + k + ']').closest('.dir-f').querySelector('.dd-val'); if (v) v.setAttribute('data-short', short[k]); });
      root.classList.toggle('ux-q', !!s.q);
      var src = './assets/img/hero/' + (PHOTO[nation] || 'oxford') + '-828.webp';
      if (phone.matches && isList() && photo.getAttribute('src') !== src) photo.src = src;
    }
    D.onRender = heading;
    var recount = function () { heading(D.state(), shownCount()); };
    // the number universities.js last showed (its heading reads "Showing all 499…" or "44 institutions match")
    function shownCount() { var m = /\d+/.exec($('[data-dir-count]').textContent); return m ? +m[0] : 0; }

    /* ---- switching views */
    function showList(f, how) {
      if (!isList()) homeY = window.pageYOffset;
      root.classList.add('ux-list');
      if (f) D.set(f); else recount();
      if (how === 'push') { try { history.pushState({ ux: f || {} }, ''); pushed = true; } catch (e) { /* file:// */ } }
      jump(0);
    }
    function showHome() {
      root.classList.remove('ux-list');
      D.set({});
      build();
      jump(homeY);
    }
    document.addEventListener('click', function (e) {
      var go = e.target.closest('[data-ux-go]'), link = e.target.closest('a[href$="#directory"]');
      if (go) {
        var v = go.getAttribute('data-ux-go'), k = v.slice(0, 2), f = {};
        if (k === 'n:' || k === 'c:') f.area = v; else if (k === 't:') f.type = v.slice(2); else if (k === 's:') f.course = v.slice(2);
        showList(f, 'push');
        title.focus({ preventScroll: true });
      } else if (link && phone.matches) {
        e.preventDefault();   // following the # would count as a Back and return to explore
        showList({}, isList() ? '' : 'push');
      }
    });
    $('[data-ux-back]').addEventListener('click', function () {
      if (pushed) history.back();
      else { try { history.replaceState(null, '', location.pathname); } catch (e) { /* file:// */ } showHome(); }
    });
    window.addEventListener('popstate', function (e) {
      if (!phone.matches) return;
      if (e.state && e.state.ux) { pushed = true; showList(e.state.ux); } else { pushed = false; if (isList()) showHome(); }
    });
    // typing (or pressing Search) on the explore view opens the list and keeps the keyboard up
    input.addEventListener('input', function () {
      if (!phone.matches || isList() || !input.value.trim()) return;
      showList(null, 'push');
      jump($('[data-ux-top]').offsetHeight - $('[data-header]').offsetHeight);   // search box at the top, so results show above the keyboard
      if (document.activeElement !== input) input.focus({ preventScroll: true });
    });
    form.addEventListener('submit', function () {
      if (!phone.matches) return;
      if (!isList()) showList(null, 'push');
      input.blur();   // put the keyboard away so the results show
    }, true);

    /* ---- explore view: swipe rows and courses, built once and only on phones */
    function heart(b, name) { b.setAttribute('aria-pressed', String(TC.isShort(name))); }
    function build() {
      if (built || !phone.matches) return;
      built = true;
      var data = D.data(), byId = {};
      data.forEach(function (u) { byId[u.id] = u; });
      $$('[data-ux-n]').forEach(function (el) { var k = el.getAttribute('data-ux-n'); el.textContent = k === 'all' ? data.length : fits({ area: 'n:' + k }).length; });
      $('[data-ux-shelves]').innerHTML = SHELVES.map(function (s, x) {
        var l = fits(s[1]).sort(function (a, b) { return (a.rank || 1e9) - (b.rank || 1e9); });
        return '<section aria-labelledby="ux-s' + x + '"><div class="ux-sh"><h2 id="ux-s' + x + '">' + s[0] + '</h2><button type="button" data-ux-go="' + (s[1].area || 't:' + s[1].type) + '" aria-label="See all ' + l.length + ', ' + s[0] + '">See all ' + l.length + icon('right') + '</button></div>' +
          '<ul class="ux-shelf">' + l.slice(0, 8).map(function (u) {
            return '<li class="ux-card"><span class="uni-crest" aria-hidden="true">' + esc(D.crest(u)) + '</span>' +
              '<button class="ux-open" type="button" data-id="' + esc(u.id) + '">' + esc(u.name) + '</button>' +
              '<p>' + esc(D.cityOf(u)) + '<br>' + esc(String(u.programs).split(',').slice(0, 2).join(' \u00b7')) + '</p>' +
              '<button class="ux-heart" type="button" data-name="' + esc(u.name) + '" aria-label="Shortlist ' + esc(u.name) + '">' + icon('heart') + '</button></li>';
          }).join('') + '</ul></section>';
      }).join('');
      $('[data-ux-courses]').innerHTML = D.courses.map(function (c) {
        return '<button type="button" data-ux-go="s:' + c[0] + '">' + icon(ICONS[c[0]]) + '<span>' + esc(c[1]) + '</span><small>' + fits({ course: c[0] }).length + '</small>' + icon('right') + '</button>';
      }).join('');
      hearts = $$('.ux-heart', box);
      hearts.forEach(function (b) { heart(b, b.dataset.name); });
      $('[data-ux-shelves]').addEventListener('click', function (e) {
        var h = e.target.closest('.ux-heart'), o = e.target.closest('.ux-open');
        if (h) TC.setShort(h.dataset.name, !TC.isShort(h.dataset.name));
        else if (o && TC.openUni) TC.openUni(byId[o.dataset.id], o);
      });
      if (TC.onShortlist) TC.onShortlist(function () { hearts.forEach(function (b) { heart(b, b.dataset.name); }); });
    }

    // the logo bar is clear over the photo and turns white once the page moves (landing.js sets .is-solid)
    build();
    if (phone.addEventListener) phone.addEventListener('change', function () { build(); recount(); });

    // open straight on the list for ?q= links, #directory links and a Back into the page
    var st = history.state && history.state.ux, q = D.state().q;
    if (phone.matches && (q || st || location.hash === '#directory')) showList(q ? null : st || {});
    else recount();
  }
  // universities.js starts on DOMContentLoaded; this file comes after it, so it runs after it too
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
