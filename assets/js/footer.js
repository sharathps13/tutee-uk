/* Tutee Connect UK footer on phones (Dec 2026). "Explore", the office, "About"
 * and the photo credits fold away under their headings, so call, WhatsApp and
 * the 14 countries come first. Without this script, and on larger screens,
 * everything simply shows. Styles: tc-footer.css, "Phones". */
(function () {
  'use strict';
  var root = document.documentElement, foot = document.getElementById('tcf');
  if (!foot) return;
  // 404.html does not load flag.js: choose the visitor's office the same way
  // (their saved choice, else the Dubai time zone)
  if (!root.hasAttribute('data-region')) {
    var r = null;
    try { r = localStorage.getItem('tc_region'); } catch (e) {}
    if (r !== 'in' && r !== 'ae') {
      try { r = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Dubai' ? 'ae' : 'in'; } catch (e) { r = 'in'; }
    }
    root.setAttribute('data-region', r);
  }
  var phone = window.matchMedia('(max-width: 759px)');
  var folds = Array.prototype.slice.call(foot.querySelectorAll('[data-fold]'));
  function set(box, btn, on) {
    box.classList.toggle('is-open', on);
    btn.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  // the columns in the order each layout shows them, so screen readers and the
  // Tab key follow what is on the screen (larger screens: the order in the HTML)
  var cols = foot.querySelector('.tcf-cols'), about = cols.querySelector('.tcf-brand'), world = cols.querySelector('.tcf-world');
  var links = cols.querySelector('nav'), office = cols.querySelector('.tcf-contact').parentNode, onPhone = false;
  function order() {
    if (phone.matches === onPhone) return;
    onPhone = phone.matches;
    (onPhone ? [world, links, office, about] : [about, links, world, office]).forEach(function (c) { cols.appendChild(c); });
  }
  // the heading's own content moves into a button on phones, and back out on larger screens
  function sync() {
    order();
    folds.forEach(function (box) {
      var h = box.querySelector('.tcf-h'), btn = h && h.querySelector('.tcf-fold');
      if (!h || phone.matches === !!btn) return;
      if (phone.matches) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tcf-fold';
        btn.append.apply(btn, Array.prototype.slice.call(h.childNodes));
        h.appendChild(btn);
        box.classList.add('is-fold');
        set(box, btn, false);
        btn.addEventListener('click', function () { set(box, this, !box.classList.contains('is-open')); });
      } else {
        h.replaceChildren.apply(h, Array.prototype.slice.call(btn.childNodes));
        box.classList.remove('is-fold', 'is-open');
      }
    });
  }
  sync();
  if (phone.addEventListener) phone.addEventListener('change', sync);
  else if (phone.addListener) phone.addListener(sync);
})();
