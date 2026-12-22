/* Three working phone mock-ups for universities.html. Real data and the real search; nothing here is used by the live page. */
(function () {
  'use strict';
  var A = '../../../assets/img/', DATA = window.UK_UNIVERSITIES.slice().sort(function (a, b) { return a.rank - b.rank; }), US = window.TC_uniSearch;
  var I = { search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 12 5 5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', menu: '<path d="M4 8h16M4 16h16"/>', tune: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', right: '<path d="m9 18 6-6-6-6"/>', left: '<path d="m15 18-6-6 6-6"/>', chat: '<path d="M21 12a9 9 0 0 1-13 8l-5 1 1-5a9 9 0 1 1 17-4Z"/>',
    trend: '<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>', pc: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', gear: '<circle cx="12" cy="12" r="3.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.200 16.200 19 19M19 5l-2.800 2.800M7.800 16.200 5 19"/>', plus: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>', law: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z"/>', flask: '<path d="M10 2v7L4.500 19a2 2 0 0 0 1.800 3h11.400a2 2 0 0 0 1.800-3L14 9V2M8.500 2h7M7 15h10"/>', pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', mask: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>' };
  function i(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>'; }
  // the same course tests as assets/js/universities.js, the eight broadest
  var COURSES = [
    ['business', 'Business & Finance', 'trend', /business|manag|financ|account|econom|marketing|\bmba\b|entrepreneur|hospitality|tourism|events|retail|logistic|supply chain|banking|real estate/i],
    ['computing', 'Computing & IT', 'pc', /comput|software|\bdata\b|cyber|artificial|\bai\b|informat|\bit\b|digital tech|games? (dev|design)/i],
    ['engineering', 'Engineering', 'gear', /engineer|technolog|aerospace|aeronaut|robot|mechan|electr|automotive|motorsport|manufactur|energy/i],
    ['medicine', 'Medicine & Nursing', 'plus', /medic|health|nurs|pharma|dent|physio|optom|chiropr|osteopath|midwif|biomed|clinical|paramedic|occupational|radiograph|psychotherap|nutrition|podiat/i],
    ['law', 'Law & Criminology', 'law', /\blaw\b|legal|crimin|policing/i],
    ['science', 'Sciences & Maths', 'flask', /science|physic|chemi|biolog|mathem|maths|statistic|environment|geograph|geolog|forensic|ecolog|marine|astronom/i],
    ['art', 'Art & Design', 'pen', /\bart\b|fine art|design|fashion|illustrat|textile|craft|jewel|photograph|graphic/i],
    ['performing', 'Music & Drama', 'mask', /music|acting|drama|theatre|dance|perform|choreograph|stage|opera|circus/i]];
  var AREAS = [['England', 'England', 'parliament'], ['Scotland', 'Scotland', 'edinburgh'], ['Wales', 'Wales', 'cardiff'], ['N. Ireland', 'Northern Ireland', 'belfast']];
  var TYPES = [['Russell Group', 'Russell Group', 'Research-focused'], ['Public', 'Public', 'Other public universities'], ['Specialist', 'Specialist', 'One field, such as art or music'], ['Private', 'Private', 'Private providers'], ['College', 'College', 'Further education colleges']];
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var map = function (a, f) { return a.map(f).join(''); };
  var city = function (u) { return u.location.split(',')[0].trim(); }, nation = function (u) { return u.location.split(',').pop().trim(); };
  var full = function (u) { return u.location.replace('N. Ireland', 'Northern Ireland'); };
  var one = function (l, k) { return l.filter(function (r) { return r[0] === k; })[0]; };
  var FIX = { imperial: 'IC', lse: 'LSE', kcl: 'KCL' };
  function ini(u) { return FIX[u.id] || (/^University of (?!the )/.test(u.name) ? u.name.slice(14) : u.name).replace(/['’]s\b/g, '').split(/[\s,-]+/).filter(function (w) { return /^[A-Z]/.test(w) && !/^University$/.test(w) || /^University College London/.test(u.name); }).map(function (w) { return w[0]; }).join('').slice(0, 3) || 'U'; }
  function count(f) { return find(Object.assign({ q: '', course: '', area: '', type: '' }, f)).list.length; }
  function find(s) {
    var c = s.course && one(COURSES, s.course)[3];
    var l = DATA.filter(function (u) { return (!c || c.test(u.programs)) && (!s.area || (s.area === 'London' ? city(u) === 'London' : nation(u) === s.area)) && (!s.type || u.type === s.type); });
    var r = s.q ? US.find(l, s.q) : null; return { list: r ? r.list : l, r: r };
  }
  function label(k, v) { return !v ? '' : k === 'course' ? one(COURSES, v)[1] : k === 'area' ? (v === 'London' ? v : one(AREAS, v)[1]) : v; }

  function Phone(el) {
    var kind = el.dataset.kind, s = { q: '', course: '', area: '', type: '' }, picks = [], shown = 20, view = 'home', step = 0, last = null;
    el.innerHTML = '<div class="pg" tabindex="0" role="region" aria-label="Option ' + kind.toUpperCase() + ' phone preview"></div><div class="dock"><button type="button" class="ai"><img src="' + A + 'opt/emblem-128.webp" alt="">Ask Tutee AI</button><button type="button" class="go"></button><button type="button" class="wa" aria-label="WhatsApp">' + i('chat') + '</button></div><div class="sheet" hidden></div>';
    var pg = el.firstChild, sheet = el.lastChild, $ = function (q) { return el.querySelector(q); };
    var hd = '<div class="hd dark"><img src="' + A + 'opt/emblem-128.webp" alt="Tutee Connect"><span>' + i('menu') + '</span></div>';
    var search = function (ph) { return '<label class="srch">' + i('search') + '<input type="search" autocomplete="off" aria-label="Search universities" placeholder="' + ph + '" value="' + esc(s.q) + '"></label>'; };
    var heart = function (u) { return '<button type="button" class="heart" data-heart="' + u.id + '" aria-pressed="' + (picks.indexOf(u.id) > -1) + '" aria-label="Shortlist ' + esc(u.name) + '">' + i('heart') + '</button>'; };
    var crest = function (u) { return '<span class="crest" aria-hidden="true">' + ini(u) + '</span>'; };
    var name = function (u, r) { return '<button type="button" class="nm" data-open="' + u.id + '">' + (r && r.toks.length ? US.mark(u.name, r) : esc(u.name)) + '</button>'; };
    var subj = function (u, n) { return u.programs.split(',').slice(0, n).map(function (x) { return esc(x.trim()); }).join(' · '); };
    var row = function (u, r) { return '<li class="li">' + crest(u) + '<span class="tx">' + name(u, r) + '<span class="sub">' + esc(city(u)) + ' · ' + subj(u, 2) + '</span></span>' + heart(u) + '</li>'; };
    var card = function (u) { return '<li class="uc"><div>' + crest(u) + heart(u) + '</div>' + name(u) + '<span class="sub">' + esc(city(u)) + '<br>' + subj(u, 2) + '</span></li>'; };
    var match = function (u, r) { return '<li class="mc"><div>' + crest(u) + '<span>' + name(u, r) + '<span class="sub">' + esc(full(u)) + '</span></span>' + heart(u) + '</div><p>' + esc(u.type) + '. Known for ' + esc(u.programs) + '.</p></li>'; };
    var footer = '<p class="foot">Your current footer follows here, unchanged</p>';

    function results() {
      var f = find(s), box = $('[data-res]'), n = f.list.length; if (!box) return;
      var c = $('[data-cnt]'); if (c) c.textContent = n === DATA.length ? 'All ' + n + ' institutions' : n + (n === 1 ? ' institution' : ' institutions');
      box.innerHTML = n ? '<ul>' + map(f.list.slice(0, shown), function (u) { return (kind === 'c' ? match : row)(u, f.r); }) + '</ul>' + (n > shown ? '<button type="button" class="btn line" data-more style="margin-top:18px">Show 20 more</button>' : '') : '<div class="none"><b>No institutions found</b>Try another search, or clear the filters.<button type="button" class="btn line" data-clear style="margin-top:16px">Clear search and filters</button></div>';
      el.querySelectorAll('[data-quick]').forEach(function (b) { var p = b.dataset.quick.split(':'); b.setAttribute('aria-pressed', String(p[0] ? s[p[0]] === p[1] : !s.course && !s.area && !s.type)); });
      var fb = $('[data-fn]'); if (fb) { var k = ['course', 'area', 'type'].filter(function (x) { return s[x]; }).length; fb.hidden = !k; fb.textContent = k; }
    }
    function dock() { $('.go').textContent = picks.length ? 'Check my ' + picks.length + (picks.length > 1 ? ' choices' : ' choice') : 'Free consultation'; }
    function draw() {
      if (kind === 'a') pg.innerHTML = '<div class="a-top dark">' + hd + '<div class="pad"><h1>Find your <b>UK university</b></h1><p>' + DATA.length + ' universities and colleges. Shortlist a few and a counsellor checks them with you, free.</p></div></div>' +
        '<div class="stick"><div class="a-s dark">' + search('University, course or city') + '</div><div class="a-f"><button type="button" class="ch" data-filters>' + i('tune') + 'Filter<i data-fn hidden></i></button><div class="chips">' + map([['', 'All'], ['type:Russell Group', 'Russell Group'], ['area:London', 'London'], ['area:Scotland', 'Scotland'], ['area:Wales', 'Wales'], ['area:N. Ireland', 'Northern Ireland']], function (q) { return '<button type="button" class="ch" data-quick="' + q[0] + '">' + q[1] + '</button>'; }) + '</div></div></div>' +
        '<div class="pad" style="padding-top:16px"><h2 class="cnt" data-cnt aria-live="polite"></h2><div data-res></div></div>' + footer;
      if (kind === 'b' && view === 'home') pg.innerHTML = '<div class="b-hero dark">' + hd + '<div class="pad"><h1>Find your place <b>in the UK</b></h1>' + search('University, course or city') + '</div></div>' +
        '<h2 class="b-h">Where would you like to live?</h2><div class="nat">' + map(AREAS, function (a) { return '<button type="button" data-go="area:' + a[0] + '" style="background-image:linear-gradient(rgba(8,18,42,.05) 25%,rgba(8,18,42,.88)),url(' + A + 'hero/' + a[2] + '-828.webp)">' + a[1] + '<small>' + count({ area: a[0] }) + ' institutions</small></button>'; }) + '</div>' +
        map([['Russell Group', 'type:Russell Group', { type: 'Russell Group' }], ['In London', 'area:London', { area: 'London' }]], function (g) { var l = find(Object.assign({ q: '', course: '', area: '', type: '' }, g[2])).list; return '<div class="shh"><h2>' + g[0] + '</h2><button type="button" class="lnk" data-go="' + g[1] + '">See all ' + l.length + i('right') + '</button></div><ul class="shelf">' + map(l.slice(0, 8), card) + '</ul>'; }) +
        '<h2 class="b-h">What will you study?</h2><div class="crs">' + map(COURSES, function (c) { return '<button type="button" data-go="course:' + c[0] + '">' + i(c[2]) + esc(c[1]) + '<small>' + count({ course: c[0] }) + '</small>' + i('right') + '</button>'; }) + '</div><div class="pad" style="padding-top:20px"><button type="button" class="btn line" data-go="">Browse all ' + DATA.length + '</button></div>' + footer;
      if (kind === 'b' && view === 'list') { var ar = one(AREAS, s.area); pg.innerHTML = '<div class="b-l dark" style="background-image:linear-gradient(rgba(8,18,42,.2),rgba(8,18,42,.88)),url(' + A + 'hero/' + (ar ? ar[2] : s.area === 'London' ? 'parliament' : 'oxford') + '-1280.webp)"><button type="button" class="back" data-back>' + i('left') + 'Explore</button><h2>' + (esc(label('area', s.area) || label('course', s.course) || s.type) || (s.q ? 'Search results' : 'All universities')) + '<small data-cnt aria-live="polite"></small></h2></div><div class="stick" style="padding:12px 16px;background:var(--chalk);box-shadow:0 1px 0 var(--rule)">' + search('Search in this list') + '</div><div class="pad"><div data-res></div></div>' + footer; }
      if (kind === 'c' && view === 'home') {
        var Q = [['What do you want <b>to study?</b>', 'course', COURSES.map(function (c) { return [c[0], c[1], c[2]]; }), 'Any course'], ['Where in <b>the UK?</b>', 'area', [['London', 'London']].concat(AREAS.map(function (a) { return [a[0], a[1]]; })), 'Anywhere in the UK'], ['What kind of <b>university?</b>', 'type', TYPES, 'Any kind']][step];
        pg.innerHTML = '<div class="c-pg dark">' + hd + '<div class="c-in"><div class="bars" aria-hidden="true">' + map([0, 1, 2], function (x) { return '<i class="' + (x <= step ? 'on' : '') + '"></i>'; }) + '</div><div class="c-k"><span>Question ' + (step + 1) + ' of 3</span>' + (step ? '<button type="button" data-prev>Back</button>' : '<button type="button" data-all>Skip to all ' + DATA.length + '</button>') + '</div><h1>' + Q[0] + '</h1><div class="tiles">' +
          map(Q[2], function (o) { var f = Object.assign({}, s, { q: '' }); ['course', 'area', 'type'].slice(step).forEach(function (k) { f[k] = ''; }); f[Q[1]] = o[0]; var n = count(f); return n ? '<button type="button" class="tl" data-ans="' + o[0] + '" aria-pressed="' + (s[Q[1]] === o[0]) + '">' + (I[o[2]] ? i(o[2]) : '') + '<span>' + esc(o[1]) + '<small>' + (step === 2 ? o[2] + ', ' : '') + n + '</small></span></button>' : ''; }) +
          '<button type="button" class="tl w" data-ans="">' + Q[3] + '</button></div>' + (step ? '' : '<p class="or">Already have a university in mind?</p>' + search('Search by name')) + '</div></div>';
      }
      if (kind === 'c' && view === 'list') pg.innerHTML = '<div class="c-r dark">' + hd + '<h1>Your matches: <b data-cnt aria-live="polite"></b></h1><div class="ans">' + map([['course', 'Course', 'Any course'], ['area', 'Where', 'Anywhere in the UK'], ['type', 'Kind', 'Any kind']], function (k, x) { return '<button type="button" data-step="' + x + '"><span>' + k[1] + '</span><b>' + esc(label(k[0], s[k[0]]) || k[2]) + '</b><i>Change</i></button>'; }) + '</div><div style="margin-top:12px">' + search('Search these matches') + '</div></div><div class="pad"><div data-res></div></div>' + footer;
      results(); dock();
    }
    function go(v) { view = v; shown = 20; draw(); pg.scrollTop = 0; }
    function close() { sheet.hidden = true; if (last && last.isConnected) last.focus({ preventScroll: true }); }
    function filters() {
      sheet.innerHTML = '<div role="dialog" aria-label="Filter universities"><header><span hidden></span><h3>Filter universities</h3><button type="button" class="x" data-close aria-label="Close">' + i('x') + '</button></header>' +
        map([['Course', 'course', COURSES], ['Where', 'area', [['London', 'London']].concat(AREAS)], ['Kind of university', 'type', TYPES]], function (g) { return '<div class="grp"><b>' + g[0] + '</b><div>' + map(g[2], function (o) { return '<button type="button" class="ch" data-f="' + g[1] + ':' + o[0] + '" aria-pressed="' + (s[g[1]] === o[0]) + '">' + esc(o[1]) + '</button>'; }) + '</div></div>'; }) +
        '<div class="end"><button type="button" class="btn line" data-clear>Clear</button><button type="button" class="btn" data-close data-n></button></div></div>';
      sheet.hidden = false; showN();
    }
    function showN() { var b = $('[data-n]'); if (b) b.textContent = 'Show ' + find(s).list.length; }
    function details(id) {
      var u = DATA.filter(function (x) { return x.id === id; })[0];
      sheet.innerHTML = '<div role="dialog" aria-label="' + esc(u.name) + '"><header>' + crest(u) + '<h3>' + esc(u.name) + '</h3><button type="button" class="x" data-close aria-label="Close">' + i('x') + '</button></header><ul class="facts"><li><span>Where</span><b>' + esc(full(u)) + '</b></li><li><span>Kind</span><b>' + esc(u.type) + '</b></li><li><span>Known for</span><b>' + esc(u.programs) + '</b></li></ul><button type="button" class="btn" data-sl="' + id + '">' + (picks.indexOf(id) > -1 ? 'Remove from shortlist' : 'Add to my shortlist') + '</button></div>';
      sheet.hidden = false; $('.x').focus({ preventScroll: true });
    }
    function toggle(id) { var x = picks.indexOf(id); if (x > -1) picks.splice(x, 1); else picks.push(id); el.querySelectorAll('[data-heart="' + id + '"]').forEach(function (h) { h.setAttribute('aria-pressed', String(x < 0)); }); dock(); }
    function set(p) { var a = p.split(':'); s[a[0]] = s[a[0]] === a[1] ? '' : a[1]; }
    function clear() { s = { q: '', course: '', area: '', type: '' }; }
    function listTop() { var st = $('.stick'); if (kind === 'a') pg.scrollTop = Math.min(pg.scrollTop, $('.a-top').offsetHeight); else if (st && pg.scrollTop > 210) pg.scrollTop = 210; }

    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'), d = b && b.dataset;
      if (!b) { if (e.target === sheet) close(); return; }
      if ('heart' in d) return toggle(d.heart);
      if ('sl' in d) { toggle(d.sl); return close(); }
      if ('open' in d) { last = b; return details(d.open); }
      if ('close' in d) return close();
      if ('filters' in d) { last = b; return filters(); }
      if ('f' in d) { set(d.f); shown = 20; sheet.querySelectorAll('[data-f]').forEach(function (x) { var p = x.dataset.f.split(':'); x.setAttribute('aria-pressed', String(s[p[0]] === p[1])); }); results(); showN(); return listTop(); }
      if ('quick' in d) { var q = s.q, p = d.quick.split(':'), on = p[0] && s[p[0]] === p[1]; clear(); s.q = q; if (p[0] && !on) s[p[0]] = p[1]; shown = 20; results(); return listTop(); }
      if ('clear' in d) { var open = !sheet.hidden; clear(); el.querySelectorAll('.srch input').forEach(function (x) { x.value = ''; }); if (open) { filters(); results(); } else if (kind === 'c' || kind === 'b') go('list'); else results(); return; }
      if ('more' in d) { shown += 20; return results(); }
      if ('go' in d) { clear(); if (d.go) set(d.go); return go('list'); }
      if ('back' in d) { clear(); return go('home'); }
      if ('all' in d) { clear(); return go('list'); }
      if ('prev' in d) { step--; return go('home'); }
      if ('step' in d) { s.q = ''; step = +d.step; return go('home'); }
      if ('ans' in d) { s[['course', 'area', 'type'][step]] = d.ans; ['course', 'area', 'type'].slice(step + 1).forEach(function (k) { s[k] = ''; }); if (step < 2 && count(s) > 1) { step++; return go('home'); } step = 0; return go('list'); }
    });
    el.addEventListener('input', function (e) {
      s.q = e.target.value.trim(); shown = 20;
      if (view === 'home' && kind !== 'a') { if (kind === 'c') { var q = s.q; clear(); s.q = q; } go('list'); var n = $('.srch input'); n.focus({ preventScroll: true }); n.setSelectionRange(n.value.length, n.value.length); } else { results(); listTop(); }
    });
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) close(); });
    draw();
  }
  document.querySelectorAll('.scr').forEach(Phone);
  function fit() { document.documentElement.style.setProperty('--fz', Math.min(1, (document.querySelector('.opt').clientWidth - 16) / 390).toFixed(4)); }
  addEventListener('resize', fit); fit();
})();
