/* Writes the two pages visitors get from index.html: uk-india.html (/in: India
 * and every other country, the same words as index.html) and uk-uae.html (/uae).
 *
 *   node scripts/build-uae.mjs           write both pages
 *   node scripts/build-uae.mjs --check   only say whether they are up to date
 *
 * Edit index.html, then run this. Never edit the two pages by hand: the next run
 * replaces it. Everything that differs for the UAE is in RULES below, as
 * [India text, UAE text, how many times it appears]. The script stops, and
 * writes nothing, when
 *   - a rule's India text is missing or appears a different number of times
 *     (someone edited that sentence in index.html: update the rule to match), or
 *   - the result still shows an India-only detail (LEFTOVER).
 *
 * Which visitor gets which page: _redirects.
 * This folder is not deployed (netlify.toml answers /scripts/* with a 404). */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://uk.tuteeconnect.com/';

// Botim is for the UAE only (30 Dec 2026): these five pieces are never in index.html, so no India page can show
// them. The first is the icon; then the contact boxes, the footer, the button above WhatsApp and the form's choice.
const BOTIM = {
  icon: `  <symbol id="i-botim" viewBox="-6 -3.2 34 34"><path fill="currentColor" stroke="none" d="M12.396 27.0848L9.66683 27.0704C4.34178 27.0691 0 22.7169 0 17.3683V3.26177C0 1.7379 1.23137 0.5 2.75524 0.5C4.2791 0.5 5.51047 1.73398 5.51047 3.26307V17.3748C5.51047 19.6757 7.38038 21.5508 9.67336 21.5508L12.4025 21.5652C14.6929 21.5652 16.5654 19.7109 16.5654 17.4349C16.5654 15.1589 14.6955 13.3047 12.3907 13.3047H11.0431C9.52189 13.3047 8.28791 12.0707 8.28791 10.5416C8.28791 9.01251 9.51928 7.77852 11.0431 7.77852H12.3907C17.7301 7.77852 22.0719 12.1059 22.0719 17.4297C22.0719 22.7534 17.7314 27.0808 12.3907 27.0808V27.0861L12.3946 27.0822L12.396 27.0848Z"/><path fill="#b3bcf2" stroke="none" d="M2.7461 6.05343C4.26343 6.05343 5.49219 4.82076 5.49219 3.2995C5.49219 1.77824 4.26343 0.546875 2.7461 0.546875C1.22876 0.546875 0 1.77955 0 3.30081C0 4.82206 1.22876 6.05474 2.7461 6.05474V6.05343Z"/><path fill="#b3bcf2" stroke="none" d="M11.0391 13.295C12.5564 13.295 13.7852 12.0623 13.7852 10.541C13.7852 9.01978 12.5564 7.78711 11.0391 7.78711C9.52173 7.78711 8.29297 9.01978 8.29297 10.541C8.29297 12.0623 9.52173 13.295 11.0391 13.295Z"/></symbol>`,
  contact: `        <a href="https://botim.me/" target="_blank" rel="noopener" data-only="ae" data-botim><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-botim"/></svg><span><small>Botim &middot; UAE</small><b>+971 50 208 8099</b></span></a>`,
  footer: `          <li data-only="ae"><span class="tcf-ic bt"><svg viewBox="-6 -3.2 34 34" aria-hidden="true"><path fill="currentColor" stroke="none" d="M12.396 27.0848L9.66683 27.0704C4.34178 27.0691 0 22.7169 0 17.3683V3.26177C0 1.7379 1.23137 0.5 2.75524 0.5C4.2791 0.5 5.51047 1.73398 5.51047 3.26307V17.3748C5.51047 19.6757 7.38038 21.5508 9.67336 21.5508L12.4025 21.5652C14.6929 21.5652 16.5654 19.7109 16.5654 17.4349C16.5654 15.1589 14.6955 13.3047 12.3907 13.3047H11.0431C9.52189 13.3047 8.28791 12.0707 8.28791 10.5416C8.28791 9.01251 9.51928 7.77852 11.0431 7.77852H12.3907C17.7301 7.77852 22.0719 12.1059 22.0719 17.4297C22.0719 22.7534 17.7314 27.0808 12.3907 27.0808V27.0861L12.3946 27.0822L12.396 27.0848Z"/><path fill="#b3bcf2" stroke="none" d="M2.7461 6.05343C4.26343 6.05343 5.49219 4.82076 5.49219 3.2995C5.49219 1.77824 4.26343 0.546875 2.7461 0.546875C1.22876 0.546875 0 1.77955 0 3.30081C0 4.82206 1.22876 6.05474 2.7461 6.05474V6.05343Z"/><path fill="#b3bcf2" stroke="none" d="M11.0391 13.295C12.5564 13.295 13.7852 12.0623 13.7852 10.541C13.7852 9.01978 12.5564 7.78711 11.0391 7.78711C9.52173 7.78711 8.29297 9.01978 8.29297 10.541C8.29297 12.0623 9.52173 13.295 11.0391 13.295Z"/></svg></span><span class="tcf-tx"><small>Botim</small><a href="https://botim.me/" target="_blank" rel="noopener" data-botim>+971 50 208 8099</a></span></li>`,
  button: `  <a class="dock-bt" href="https://botim.me/" target="_blank" rel="noopener" aria-label="Chat with us on Botim" data-only="ae" data-botim><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-botim"/></svg></a>`,
  choice: `                  <label class="pill"><input type="radio" name="reach" value="Botim"><span>Botim</span></label>`,
};
const CALL_ROW = '          <li class="g-end"><span class="tcf-ic tcf-tint"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 ';   // the footer's Call row
const RULES = [
  // Botim, added in front of the line each piece belongs above
  ['  <symbol id="i-wa"', BOTIM.icon + '\n  <symbol id="i-wa"', 1],
  ['        <a href="tel:+917358364959"><svg class="icon"', BOTIM.contact + '\n        <a href="tel:+917358364959"><svg class="icon"', 1],
  [CALL_ROW, BOTIM.footer + '\n' + CALL_ROW, 1],
  ['value="Direct Call"><span>Direct Call</span></label>', 'value="Direct Call"><span>Direct Call</span></label>\n' + BOTIM.choice, 1],
  ['  <a class="dock-wa"', BOTIM.button + '\n  <a class="dock-wa"', 1],

  // the page's own address and region
  ['class="no-js" data-region="in"', 'class="no-js" data-region="ae"', 1],
  [`<link rel="canonical" href="${SITE}in">`, `<link rel="canonical" href="${SITE}uae">`, 1],
  [`<meta property="og:url" content="${SITE}in">`, `<meta property="og:url" content="${SITE}uae">`, 1],
  ['assets/img/share/share-in.jpg', 'assets/img/share/share-uae.jpg', 2],   // the link-share picture
  ['<meta property="og:image:alt" content="Tutee Connect: Study in the UK from India">', '<meta property="og:image:alt" content="Tutee Connect: Study in the UK from the UAE">', 1],
  [`"@id": "${SITE}in#faq"`, `"@id": "${SITE}uae#faq"`, 1],
  [`"url": "${SITE}in"`, `"url": "${SITE}uae"`, 1],
  ['./index.html', '/uae', null],
  ['<a class="on" href="./" aria-current="page">', '<a class="on" href="/uae" aria-current="page">', 1],

  // search results and link previews
  ['UK Education Consultants in Chennai, India | Tutee Connect', 'UK Education Consultants in the UAE | Tutee Connect', 2],
  ['Study in the UK from India: free guidance from our Chennai counsellors', 'Study in the UK from Abu Dhabi, Dubai, Sharjah or any emirate: free guidance', 2],

  // phone numbers and office
  ['https://wa.me/917358364959', 'https://wa.me/971502088099', null],
  ['tel:+917358364959', 'tel:+971502088099', null],
  ['+91 73583 64959', '+971 50 208 8099', null],
  ['</svg>India +971', '</svg>UAE +971', 1],
  ['<small>WhatsApp &middot; Chennai</small>', '<small>WhatsApp &middot; UAE</small>', 1],
  ['<small>Call &middot; Chennai</small>', '<small>Call &middot; UAE</small>', 1],
  ['<b>Chennai</b>1st Floor, ALA Corner Complex, Virugambakkam, Chennai, Tamil Nadu', '<b>Dubai</b>Tutee Connect LLC FZ, Meydan Grandstand, Dubai, UAE', 1],
  ['<small>Chennai office</small><span>1st Floor, ALA Corner Complex, No.&nbsp;132, Arcot Road, Saradha Nagar, Virugambakkam, Chennai, Tamil&nbsp;Nadu 600092</span>',
    '<small>Dubai office</small><span>Tutee Connect LLC FZ, Meydan Grandstand, 6th Floor, Meydan Road, Nad Al Sheba, Dubai, UAE</span>', 1],
  ['<span class="tcf-sm">Chennai office</span>', '<span class="tcf-sm">Dubai office</span>', 1],
  ['from our Chennai desk', 'from our UAE team', 2],

  // hero
  ['every step, from India to campus."', 'every step, from the UAE to campus."', 1],
  ['<em>from India to campus.</em>', '<em>from the UAE to campus.</em>', 1],
  ['counsellors in Chennai guide students across India step by step:', 'counsellors guide students in Abu Dhabi, Dubai, Sharjah, Ajman, Umm Al Quwain, Ras Al Khaimah and Fujairah step by step:', 1],
  ['</svg>England, Scotland, Wales &amp; N. Ireland</li>', '</svg>For students in all 7 emirates</li>', 1],

  // universities, funding, services
  ['for its CBSE, ISC and Indian degree entry requirements,', 'for its A-level, IB and CBSE entry requirements,', 1],
  ['education loans across India.', 'education loans for UAE residents.', 1],
  ['supporting students from India.', 'supporting students across all seven emirates.', 1],
  ['waive IELTS or PTE for CBSE/ISC Class 12 English (often 70&ndash;75%+) or for IB and IGCSE students,', 'waive IELTS or PTE for IGCSE and IB students, or for CBSE/ISC Class 12 English (often 70&ndash;75%+),', 1],

  // FAQs: the visible text and the FAQPage data must stay word for word the same
  ['such as your Class 12 or bachelor&rsquo;s marks', 'such as your A-level, IB, Class 12 or bachelor&rsquo;s marks', 1],
  ['such as your Class 12 or bachelor’s marks', 'such as your A-level, IB, Class 12 or bachelor’s marks', 1],
  ['Indian nationals are not exempt', 'nationals of the UAE and India are not exempt', 2],
  ['budget in INR', 'budget in AED', 3],
  ['What do I need for a UK Student visa from India?', 'Can I apply for a UK Student visa from the UAE?', 2],
  ['<span class="faq-tag">From India</span>', '<span class="faq-tag">From the UAE</span>', 1],
  ['data-short="Your CAS, proof of funds, English and a TB test from an approved clinic. Apply as early as 6 months before your course. Our Chennai team',
    'data-short="Yes. From any emirate you apply online, as early as 6 months before your course starts, with your CAS, funds and English. Our Dubai team', 1],
  ['You apply from outside the UK, as early as', 'Yes. If you live in any of the seven emirates, you apply from outside the UK, as early as', 2],
  ['India is on the UK list of countries where you need a tuberculosis (TB) test for stays of 6 months or more, taken at a Home Office approved clinic. Our Chennai team can',
    'The UAE is not on the UK list of countries where you need a tuberculosis (TB) test, but you may still need one if you have recently lived in a listed country, such as India, for 6 months or more. Our Dubai team at Meydan Grandstand can', 2],

  // the enquiry form: UAE phone code, route and emirates first
  ['<option value="+91" data-iso="IN" selected>', '<option value="+91" data-iso="IN">', 1],
  ['<option value="+971" data-iso="AE">', '<option value="+971" data-iso="AE" selected>', 1],
  ['<span class="tk-end" data-tk-from><img src="https://flagcdn.com/in.svg" width="20" height="14" alt="" decoding="async" loading="lazy"><b>India</b>', '<span class="tk-end" data-tk-from><img src="https://flagcdn.com/ae.svg" width="20" height="14" alt="" decoding="async" loading="lazy"><b>UAE</b>', 1],
  ['data-tk-sr>From India to', 'data-tk-sr>From the UAE to', 1],
];
// must not be left in what a UAE visitor can read (the "Branches" lists, data-branches, name both cities on every page)
const LEFTOVER = /Chennai|\+91 7|917358364959|\bINR\b|from India\b|across India|Tamil Nadu(?!<\/option>)/;

let s = readFileSync(join(root, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const NOTE = '<!DOCTYPE html>\n<!-- Generated from index.html by scripts/build-uae.mjs. Do not edit: change index.html (or the rules in that script) and run it again. -->';
// the India page: only its links to itself change
const india = s.split('./index.html').join('/in').replace('<a class="on" href="./"', '<a class="on" href="/in"').replace('<!DOCTYPE html>', NOTE);
const problems = [];
if (!india.includes('<a class="on" href="/in"')) problems.push('the footer link to this page was not found');
if (/botim\.me|data-botim|i-botim/i.test(s)) problems.push('index.html has Botim in it: Botim is for the UAE only, so it belongs in BOTIM above');
for (const [from, to, n] of RULES) {
  const found = s.split(from).length - 1;
  if (n === null ? !found : found !== n) problems.push(`expected ${n ?? 'at least 1'}, found ${found}: ${from.slice(0, 120)}`);
  s = s.split(from).join(to);
}
// "Where do you live?": the emirates before the Indian states
const groups = /(<optgroup label="India">[\s\S]*?<\/optgroup>)(<optgroup label="United Arab Emirates">[\s\S]*?<\/optgroup>)/;
if (!groups.test(s)) problems.push('the form\'s India and United Arab Emirates groups were not found');
s = s.replace(groups, '$2$1');
s = s.replace('<!DOCTYPE html>', NOTE);

const visible = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<div [^>]*data-branches>[\s\S]*?<\/div>/g, '').replace(/"@type": "EducationalOrganization"[\s\S]*?"@type": "FAQPage"/, '');
for (const line of visible.split('\n')) { const m = line.match(LEFTOVER); if (m) problems.push('India detail left in: …' + line.slice(Math.max(0, m.index - 60), m.index + 60).trim() + '…'); }

if (problems.length) { console.error('Pages NOT written:\n - ' + problems.join('\n - ')); process.exit(1); }
const check = process.argv.includes('--check');
for (const [file, text] of [['uk-india.html', india], ['uk-uae.html', s]]) {
  const out = join(root, file);
  const same = existsSync(out) && readFileSync(out, 'utf8').replace(/\r\n/g, '\n') === text;
  if (check) { console.log(file + (same ? ' is up to date' : ' is OUT OF DATE: run node scripts/build-uae.mjs')); if (!same) process.exitCode = 1; continue; }
  if (!same) writeFileSync(out, text);
  console.log(file + (same ? ' unchanged' : ' written'));
}
