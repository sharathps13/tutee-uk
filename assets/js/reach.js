/* ==========================================================================
   How we and the visitor get in touch (30 Dec 2026):
   1. the form's question "How should our counsellor reach you?" (WhatsApp me /
      Direct Call, and Botim on the UAE page);
   2. the message already written when a visitor opens WhatsApp or Botim, so the
      counsellor sees the country, shortlist, level, course and start date;
   3. the Botim card on the UAE version of the page.

   Everything that may need changing is in the three lists below. The page is
   the India or the UAE version (<html data-region>), and that picks the
   office, its number and its clock: an India lead sees Indian time and a
   Dubai lead sees UAE time, wherever the visitor's own device is.
   ========================================================================== */
(function () {
  'use strict';

  var OFFICES = {
    'in': { city: 'Chennai', country: 'India', clock: 'Indian time', utc: 330, number: '+91 73583 64959' },
    ae: { city: 'Dubai', country: 'UAE', clock: 'UAE time', utc: 240, number: '+971 50 208 8099' }
  };
  // When someone is there to call: the same hours at both offices, each on its own clock. "Direct Call" is always
  // offered; the thank-you panel says "shortly" in these hours, and otherwise when the office next opens.
  var HOURS = {
    days: [1, 2, 3, 4, 5, 6],                  // 0 is Sunday: open Monday to Saturday
    from: 10, to: 19,                          // 10 am to 7 pm
    closed: []                                 // public holidays, e.g. ['2027-01-26'] (both offices)
  };
  var SITE = {
    name: 'UK', country: 'the UK',
    listKey: 'tc_uk_shortlist', sentKey: 'tc_uk_lead_done',     // localStorage: the shortlist, and the enquiry already sent
    directory: /\/universities(\.html)?\/?$/,
    contact: 'call or WhatsApp you', within: ' within 24 hours',   // the thank-you panel
    botim: '<path fill="currentColor" stroke="none" d="M12.396 27.0848L9.66683 27.0704C4.34178 27.0691 0 22.7169 0 17.3683V3.26177C0 1.7379 1.23137 0.5 2.75524 0.5C4.2791 0.5 5.51047 1.73398 5.51047 3.26307V17.3748C5.51047 19.6757 7.38038 21.5508 9.67336 21.5508L12.4025 21.5652C14.6929 21.5652 16.5654 19.7109 16.5654 17.4349C16.5654 15.1589 14.6955 13.3047 12.3907 13.3047H11.0431C9.52189 13.3047 8.28791 12.0707 8.28791 10.5416C8.28791 9.01251 9.51928 7.77852 11.0431 7.77852H12.3907C17.7301 7.77852 22.0719 12.1059 22.0719 17.4297C22.0719 22.7534 17.7314 27.0808 12.3907 27.0808V27.0861L12.3946 27.0822L12.396 27.0848Z"/><path fill="#b3bcf2" stroke="none" d="M2.7461 6.05343C4.26343 6.05343 5.49219 4.82076 5.49219 3.2995C5.49219 1.77824 4.26343 0.546875 2.7461 0.546875C1.22876 0.546875 0 1.77955 0 3.30081C0 4.82206 1.22876 6.05474 2.7461 6.05474V6.05343Z"/><path fill="#b3bcf2" stroke="none" d="M11.0391 13.295C12.5564 13.295 13.7852 12.0623 13.7852 10.541C13.7852 9.01978 12.5564 7.78711 11.0391 7.78711C9.52173 7.78711 8.29297 9.01978 8.29297 10.541C8.29297 12.0623 9.52173 13.295 11.0391 13.295Z"/>',
    theme: { backdrop: 'rgba(14,24,40,.55)', bg: '#fff', soft: '#f3efe6', ink: '#0f1b2d', muted: '#5a6373', line: 'rgba(11,27,58,.22)', radius: '22px', button: '12px', head: 'var(--display, inherit)', focus: '#2350b8' }
  };

  var doc = document, root = doc.documentElement;
  function office() { return OFFICES[root.getAttribute('data-region') === 'ae' ? 'ae' : 'in']; }

  /* ---------------------------------------------------------------- the office's clock */
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function works(d) { return HOURS.days.indexOf(d.getUTCDay()) > -1 && HOURS.closed.indexOf(d.toISOString().slice(0, 10)) < 0; }
  // When an enquiry sent at `at` can be answered by phone: at once while the office is open, otherwise when it next
  // opens. Neither India nor the UAE changes its clocks, so a fixed offset is always right; the office's date and
  // time are read with the getUTC… functions.
  function callFrom(at) {
    var shift = office().utc * 6e4;
    for (var n = 0; n < 15; n++) {
      var d = new Date(at + shift + n * 864e5), h = d.getUTCHours();
      if (!works(d) || (!n && h >= HOURS.to)) continue;
      if (!n && h >= HOURS.from) return { at: at, text: 'shortly' };
      return {
        at: d.setUTCHours(HOURS.from, 0, 0, 0) - shift,
        text: 'from ' + (HOURS.from % 12 || 12) + (HOURS.from < 12 ? ' am' : ' pm') + ' on ' + DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' (' + office().clock + ')'
      };
    }
    return null;
  }

  /* ---------------------------------------------------------------- the question */
  var form = doc.querySelector('form[data-lead-form]');
  // The choice made ("WhatsApp me", "Direct Call" or "Botim"), or '' as the question is optional.
  // It goes in the sheet's "Preferred Call Time" column.
  function answer() { var r = form && form.querySelector('input[name="reach"]:checked'); return r ? r.value : ''; }
  /* "A counsellor will …" on the thank-you panel, from the answer that was sent. */
  function promise(lead) {
    var how = String(lead.call_time || ''), call = how === 'Direct Call' || how === 'Call me now' ? callFrom(lead.at) : null;
    if (how === 'WhatsApp me') return 'WhatsApp you' + SITE.within;
    if (how === 'Botim') return 'message you on Botim' + SITE.within;
    if (call && Date.now() - call.at < 6 * 36e5) return 'call you ' + call.text;
    // enquiries sent while the form still had call times: "Thu 31 Dec, 1 – 4 pm (UAE time)", "Morning (9 am – 12 pm)"
    if (/ time\)$/.test(how)) return 'call you on ' + how;
    if (/^(morning|afternoon|evening)/i.test(how)) return SITE.contact + ' in the ' + how.replace(/\s*\(.*\)/, '').toLowerCase() + SITE.within;
    return SITE.contact + SITE.within;
  }

  /* ---------------------------------------------------------------- the ready-written message */
  function stored(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
  // what the visitor has told the form so far (never their name, number or email: the
  // message travels in a link, and WhatsApp shows the counsellor who is writing anyway)
  function details() {
    var out = {};
    if (!form) return out;
    ['study_level', 'intake'].forEach(function (n) {
      var f = form.querySelector('input[name="' + n + '"]:checked') || form.querySelector('select[name="' + n + '"]');
      if (f && f.value) out[n] = f.tagName === 'SELECT' ? f.options[f.selectedIndex].text : f.closest('label').textContent.trim();
    });
    var course = form.querySelector('[name="course"]'), home = form.querySelector('[name="state"]');
    if (course && course.value.trim()) out.course = course.value.trim().slice(0, 80);
    if (home && home.value) {
      var o = home.options[home.selectedIndex], g = o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label : '';
      out.home = o.text + (g === 'India' ? ', India' : g === 'United Arab Emirates' ? ', UAE' : '');
    }
    return out;
  }
  function homeCountry() {
    if (office().country === 'UAE') return 'UAE';
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* old browser */ }
    return /^Asia\/(Kolkata|Calcutta)$/.test(tz) ? 'India' : '';
  }
  function message() {
    var sent = stored(SITE.sentKey), now = details(), list = stored(SITE.listKey);
    if (sent && Date.now() - sent.at > 30 * 864e5) sent = null;
    var was = sent && sent.about || {};
    list = Array.isArray(list) && list.length ? list : was.shortlist || [];
    function got(k) { return now[k] || was[k] || ''; }
    var lines = ['Hi Tutee Connect ' + office().city + ', I’d like to study in ' + SITE.country + ' and talk to a counsellor.', ''];
    function add(label, value) { if (value) lines.push('• ' + label + ': ' + value); }
    add('Study destination', SITE.name);
    add('Shortlisted universities', list.length ? list.slice(0, 8).join(', ') + (list.length > 8 ? ' and ' + (list.length - 8) + ' more' : '') : 'none yet');
    add('Study level', got('study_level'));
    add('Course', got('course'));
    add('Start', got('intake'));
    add('I live in', got('home') || homeCountry());
    if (sent) add('Enquiry form', 'already sent' + (sent.ref ? ' (ref ' + sent.ref + ')' : ''));
    lines.push('', 'Sent from your ' + SITE.name + (SITE.directory.test(location.pathname) ? ' university list' : ' page') + ' (' + office().city + ' office)');
    return lines.join('\n');
  }
  // Written at the moment of the tap, so it always has the latest shortlist and answers.
  function fill(e) {
    var a = e.target && e.target.closest && e.target.closest('a[href*="wa.me/"]');
    var to = a && /^(https:\/\/wa\.me\/\d+)/.exec(a.getAttribute('href'));
    if (to) a.setAttribute('href', to[1] + '?text=' + encodeURIComponent(message()));
  }
  ['pointerdown', 'click', 'contextmenu'].forEach(function (t) { doc.addEventListener(t, fill, true); });

  /* ---------------------------------------------------------------- Botim
     Botim has no link that opens a chat with a number or carries a message (checked
     30 Dec 2026 in its Android app, 4.21.0: a chat link needs Botim's own account ID,
     or an official account as https://botim.me/oa/chat/?oaid=…). So the message is
     copied and a small card says where to paste it. On a phone the card also saves our
     number as a contact, because Botim finds people through the phone's contacts.
     Nothing here may lead to Botim's website (31 Dec 2026). Only Android has a link that
     is sure to open the app, on its chat list (Google Play if it is not installed), so
     only Android gets the "Open Botim" button; elsewhere the card is all there is. */
  var ANDROID = /Android/i.test(navigator.userAgent);
  var PHONE = ANDROID || /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var OPEN = ANDROID ? '<a class="bt-go" href="intent://botim.me/main/chatlist#Intent;scheme=bot;package=im.thebot.messenger;end">Open Botim</a>' : '';
  var CONTACT = './assets/tutee-connect-dubai.vcf', CONTACT_NAME = 'Tutee Connect Dubai';   // the name is the one inside the file
  var T = SITE.theme, card = null, back = null;
  var CSS = '.bt-wrap{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:' + T.backdrop + ';opacity:0;transition:opacity .25s ease}.bt-wrap.on{opacity:1}'
    + '.bt-card{position:relative;box-sizing:border-box;width:min(420px,100%);max-height:calc(100vh - 32px);overflow:auto;padding:26px 24px 22px;border-radius:' + T.radius + ';background:' + T.bg + ';color:' + T.ink + ';text-align:left;box-shadow:0 30px 80px rgba(0,0,0,.35);transform:translateY(16px) scale(.97);transition:transform .3s cubic-bezier(.2,.8,.2,1)}.bt-wrap.on .bt-card{transform:none}'
    + '.bt-ic{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:#011fe5;color:#fff}.bt-ic svg{width:34px;height:34px}'
    + '.bt-card h2{margin:14px 0 4px;font-family:' + T.head + ';font-size:1.35rem;line-height:1.2;letter-spacing:normal;color:' + T.ink + '}.bt-card p{margin:0 0 14px;font-size:.95rem;line-height:1.5;color:' + T.muted + '}'
    + '.bt-step{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 8px;font-size:.9rem;font-weight:700;color:' + T.ink + '}.bt-step b{display:block;font-size:1.08rem;white-space:nowrap}'
    + '.bt-copy{flex:none;min-height:40px;padding:0 14px;border:1.5px solid ' + T.line + ';border-radius:999px;background:#fff;font:inherit;font-size:.86rem;font-weight:700;color:' + T.ink + ';cursor:pointer}.bt-copy:hover{border-color:' + T.ink + '}a.bt-copy{display:inline-flex;align-items:center;text-decoration:none}'
    + '.bt-msg{max-height:min(270px,38vh);overflow:auto;margin:0 0 16px;padding:12px 14px;border-radius:12px;background:' + T.soft + ';font-size:.86rem;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;color:' + T.ink + '}'
    + '.bt-go{display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:' + T.button + ';background:#011fe5;color:#fff;font-weight:700;text-decoration:none}.bt-go:hover{background:#0118b4;color:#fff}'
    + '.bt-x{position:absolute;top:14px;right:14px;width:40px;height:40px;border:0;border-radius:50%;background:transparent;font-size:24px;line-height:1;color:' + T.muted + ';cursor:pointer}.bt-x:hover{background:' + T.soft + '}'
    + '.bt-card :focus-visible{outline:3px solid ' + T.focus + ';outline-offset:2px}@media (max-width:359px){.bt-card{padding:20px 18px 18px}.bt-step{flex-wrap:wrap}}@media (prefers-reduced-motion:reduce){.bt-wrap,.bt-card{transition:none}}';

  function copy(text) {
    function old() {
      var t = doc.createElement('textarea'), ok = false;
      t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      (card || doc.body).appendChild(t); t.select();
      try { ok = doc.execCommand('copy'); } catch (e) { /* not allowed */ }
      t.remove();
      return ok ? Promise.resolve() : Promise.reject();
    }
    return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).catch(old) : old();
  }
  function closeCard() {
    if (!card) return;
    var c = card; card = null;
    c.classList.remove('on');
    doc.removeEventListener('keydown', onKey, true);
    setTimeout(function () { c.remove(); }, 260);
    if (back && doc.body.contains(back)) back.focus({ preventScroll: true });
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); closeCard(); return; }
    if (e.key !== 'Tab' || !card) return;
    var f = card.querySelectorAll('button, a[href], [tabindex="0"]'), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function openCard(from) {
    if (card) return;
    back = from;
    if (!doc.getElementById('bt-css')) {
      var s = doc.createElement('style');
      s.id = 'bt-css'; s.textContent = CSS;
      doc.head.appendChild(s);
    }
    var text = message(), number = office().number;
    var find = PHONE ? 'Save our number, open Botim and choose ' + CONTACT_NAME + ', then paste your message.' : 'Find our number in Botim, then paste your message.';
    card = doc.createElement('div');
    card.className = 'bt-wrap';
    card.setAttribute('data-lenis-prevent', '');
    card.innerHTML = '<div class="bt-card" role="dialog" aria-modal="true" aria-labelledby="bt-h" aria-describedby="bt-p">'
      + '<span class="bt-ic"><svg viewBox="-6 -3.2 34 34" aria-hidden="true">' + SITE.botim + '</svg></span>'
      + '<h2 id="bt-h">Chat with us on Botim</h2><p id="bt-p" role="status">' + find + '</p>'
      + '<div class="bt-step"><span>1. Our number<b>' + number + '</b></span>' + (PHONE ? '<a class="bt-copy" href="' + CONTACT + '">Save contact</a>' : '<button class="bt-copy" type="button" data-copy="number" aria-label="Copy number">Copy</button>') + '</div>'
      + '<div class="bt-step"><span>2. Your message</span><button class="bt-copy" type="button" data-copy="message" aria-label="Copy message">Copy</button></div>'
      + '<div class="bt-msg" tabindex="0" role="group" aria-label="Your message"></div>'
      + OPEN
      + '<button class="bt-x" type="button" aria-label="Close">×</button></div>';
    card.querySelector('.bt-msg').textContent = text;
    var says = card.querySelector('#bt-p');
    [].forEach.call(card.querySelectorAll('[data-copy]'), function (b) {
      var t = 0;
      b.addEventListener('click', function () {
        copy(b.getAttribute('data-copy') === 'message' ? text : number.replace(/\s/g, '')).then(function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Not copied'; });
        clearTimeout(t); t = setTimeout(function () { b.textContent = 'Copy'; }, 2500);
      });
    });
    card.querySelector('.bt-x').addEventListener('click', closeCard);
    card.addEventListener('click', function (e) { if (e.target === card) closeCard(); });
    doc.addEventListener('keydown', onKey, true);
    doc.body.appendChild(card);
    // still inside the tap, which is when browsers allow copying
    copy(text).then(function () { says.textContent = 'Your message is copied. ' + find.replace('paste your message', 'paste it'); }, function () { /* the button is there */ });
    void card.offsetWidth;
    card.classList.add('on');
    card.querySelector('.bt-copy').focus({ preventScroll: true });
  }
  doc.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('[data-botim]');
    if (!a) return;
    e.preventDefault();
    if (office().country !== 'UAE') return;   // Botim is for the UAE only
    openCard(a);
  });
  // the Botim icons are not links, so that a tap before this file has loaded goes nowhere: Enter and Space are ours to add
  doc.addEventListener('keydown', function (e) {
    var a = (e.key === 'Enter' || e.key === ' ') && e.target && e.target.closest && e.target.closest('[data-botim]');
    if (a) { e.preventDefault(); a.click(); }
  });

  window.TC_reach = { answer: answer, promise: promise, details: details, message: message };
})();
