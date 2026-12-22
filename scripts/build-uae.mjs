/* Writes uae.html, the UAE version of the home page, from index.html (the India
 * version, which every other country also sees).
 *
 *   node scripts/build-uae.mjs           write uae.html
 *   node scripts/build-uae.mjs --check   only say whether uae.html is up to date
 *
 * Edit index.html, then run this. Never edit uae.html by hand: the next run
 * replaces it. Everything that differs for the UAE is in RULES below, as
 * [India text, UAE text, how many times it appears]. The script stops, and
 * writes nothing, when
 *   - a rule's India text is missing or appears a different number of times
 *     (someone edited that sentence in index.html: update the rule to match), or
 *   - the result still shows an India-only detail (LEFTOVER).
 *
 * Which visitor gets which page: netlify.toml, "India / UAE by country".
 * This folder is not deployed (netlify.toml answers /scripts/* with a 404). */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://uktutee.netlify.app/';

const RULES = [
  // the page's own address and region
  ['class="no-js" data-region="in"', 'class="no-js" data-region="ae"', 1],
  [`<link rel="canonical" href="${SITE}">`, `<link rel="canonical" href="${SITE}uae">`, 1],
  [`<meta property="og:url" content="${SITE}">`, `<meta property="og:url" content="${SITE}uae">`, 1],
  [`"@id": "${SITE}#faq"`, `"@id": "${SITE}uae#faq"`, 1],
  [`"url": "${SITE}"`, `"url": "${SITE}uae"`, 1],
  ['./index.html', './uae.html', null],
  ['<a class="on" href="./" aria-current="page">', '<a class="on" href="./uae.html" aria-current="page">', 1],
  ['data-region-link="in" aria-current="true"', 'data-region-link="in"', 1],
  ['data-region-link="ae" aria-label', 'data-region-link="ae" aria-current="true" aria-label', 1],

  // search results and link previews
  ['UK Education Consultants in Chennai, India | Tutee Connect', 'UK Education Consultants in Dubai, UAE | Tutee Connect', 2],
  ['Study in the UK from India: free guidance from our Chennai counsellors', 'Study in the UK from the UAE: free guidance from our Dubai counsellors', 2],

  // phone numbers and office
  ['https://wa.me/917358364959', 'https://wa.me/971553799068', null],
  ['tel:+917358364959', 'tel:+971553799068', null],
  ['+91 73583 64959', '+971 55 379 9068', null],
  ['Call our Chennai office', 'Call our Dubai office', 1],
  ['</svg>India +971', '</svg>UAE +971', 1],
  ['<small>WhatsApp &middot; Chennai</small>', '<small>WhatsApp &middot; Dubai</small>', 1],
  ['<small>Call &middot; Chennai</small>', '<small>Call &middot; Dubai</small>', 1],
  ['<b>Chennai</b>1st Floor, ALA Corner Complex, Virugambakkam, Chennai, Tamil Nadu', '<b>Dubai</b>Tutee Connect LLC FZ, Meydan Grandstand, Dubai, UAE', 1],
  ['<small>Chennai office</small><span>1st Floor, ALA Corner Complex, No.&nbsp;132, Arcot Road, Saradha Nagar, Virugambakkam, Chennai, Tamil&nbsp;Nadu 600092</span>',
    '<small>Dubai office</small><span>Tutee Connect LLC FZ, Meydan Grandstand, 6th Floor, Meydan Road, Nad Al Sheba, Dubai, UAE</span>', 1],
  ['<span class="tcf-sm">Chennai office</span>', '<span class="tcf-sm">Dubai office</span>', 1],
  ['from our Chennai desk', 'from our Dubai desk', 2],

  // hero
  ['every step, from India to campus."', 'every step, from the UAE to campus."', 1],
  ['<em>from India to campus.</em>', '<em>from the UAE to campus.</em>', 1],
  ['counsellors in Chennai guide students across India step by step:', 'counsellors in Dubai guide students across the UAE step by step:', 1],

  // universities, funding, services
  ['for its CBSE, ISC and Indian degree entry requirements,', 'for its A-level, IB and CBSE entry requirements,', 1],
  ['education loans across India.', 'education loans for UAE residents.', 1],
  ['supporting students from India.', 'supporting students in the UAE.', 1],
  ['waive IELTS or PTE for CBSE/ISC Class 12 English (often 70&ndash;75%+) or for IB and IGCSE students,', 'waive IELTS or PTE for IGCSE and IB students, or for CBSE/ISC Class 12 English (often 70&ndash;75%+),', 1],

  // FAQs: the visible text and the FAQPage data must stay word for word the same
  ['such as your Class 12 or bachelor&rsquo;s marks', 'such as your A-level, IB, Class 12 or bachelor&rsquo;s marks', 1],
  ['such as your Class 12 or bachelor’s marks', 'such as your A-level, IB, Class 12 or bachelor’s marks', 1],
  ['Indian nationals are not exempt', 'nationals of the UAE and India are not exempt', 2],
  ['budget in INR', 'budget in AED', 3],
  ['What do I need for a UK Student visa from India?', 'Can I apply for a UK Student visa from the UAE?', 2],
  ['<span class="faq-tag">From India</span>', '<span class="faq-tag">From the UAE</span>', 1],
  ['data-short="Your CAS, proof of funds, English and a TB test from an approved clinic. Apply as early as 6 months before your course. Our Chennai team',
    'data-short="Yes. From the UAE you apply online, as early as 6 months before your course starts, with your CAS, funds and English. Our Dubai team', 1],
  ['You apply from outside the UK, as early as', 'Yes. If you live in the UAE you apply from outside the UK, as early as', 2],
  ['India is on the GOV.UK list of countries where you need a tuberculosis (TB) test for stays of 6 months or more, taken at a Home Office approved clinic. Our Chennai team can',
    'The UAE is not on the GOV.UK list of countries where you need a tuberculosis (TB) test, but you may still need one if you have recently lived in a listed country, such as India, for 6 months or more. Our Dubai team at Meydan Grandstand can', 1],
  ['India is on the <a href="https://www.gov.uk/tb-test-visa/countries-where-you-need-a-tb-test-to-enter-the-uk" target="_blank" rel="noopener">GOV.UK list</a> of countries where you need a tuberculosis (TB) test for stays of 6 months or more, taken at a Home Office approved clinic. Our Chennai team can',
    'The UAE is not on the <a href="https://www.gov.uk/tb-test-visa/countries-where-you-need-a-tb-test-to-enter-the-uk" target="_blank" rel="noopener">GOV.UK list</a> of countries where you need a tuberculosis (TB) test, but you may still need one if you have recently lived in a listed country, such as India, for 6 months or more. Our Dubai team at Meydan Grandstand can', 1],

  // the enquiry form: UAE phone code, route and emirates first
  ['<option value="+91" data-iso="IN" selected>', '<option value="+91" data-iso="IN">', 1],
  ['<option value="+971" data-iso="AE">', '<option value="+971" data-iso="AE" selected>', 1],
  ['<span class="tk-end" data-tk-from><img src="https://flagcdn.com/in.svg" width="20" height="14" alt="" decoding="async" loading="lazy"><b>India</b>', '<span class="tk-end" data-tk-from><img src="https://flagcdn.com/ae.svg" width="20" height="14" alt="" decoding="async" loading="lazy"><b>Dubai</b>', 1],
  ['data-tk-sr>From India to', 'data-tk-sr>From Dubai to', 1],
];
// must not be left in what a UAE visitor can read
const LEFTOVER = /Chennai|\+91 7|917358364959|\bINR\b|from India\b|across India|Tamil Nadu(?!<\/option>)/;

let s = readFileSync(join(root, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const problems = [];
for (const [from, to, n] of RULES) {
  const found = s.split(from).length - 1;
  if (n === null ? !found : found !== n) problems.push(`expected ${n ?? 'at least 1'}, found ${found}: ${from.slice(0, 120)}`);
  s = s.split(from).join(to);
}
// "Where do you live?": the emirates before the Indian states
const groups = /(<optgroup label="India">[\s\S]*?<\/optgroup>)(<optgroup label="United Arab Emirates">[\s\S]*?<\/optgroup>)/;
if (!groups.test(s)) problems.push('the form\'s India and United Arab Emirates groups were not found');
s = s.replace(groups, '$2$1');
s = s.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- Generated from index.html by scripts/build-uae.mjs. Do not edit: change index.html (or the rules in that script) and run it again. -->');

const visible = s.replace(/<!--[\s\S]*?-->/g, '').replace(/"@type": "EducationalOrganization"[\s\S]*?"@type": "FAQPage"/, '');
for (const line of visible.split('\n')) { const m = line.match(LEFTOVER); if (m) problems.push('India detail left in: …' + line.slice(Math.max(0, m.index - 60), m.index + 60).trim() + '…'); }

if (problems.length) { console.error('uae.html NOT written:\n - ' + problems.join('\n - ')); process.exit(1); }
const out = join(root, 'uae.html');
const same = existsSync(out) && readFileSync(out, 'utf8').replace(/\r\n/g, '\n') === s;
if (process.argv.includes('--check')) { console.log(same ? 'uae.html is up to date' : 'uae.html is OUT OF DATE: run node scripts/build-uae.mjs'); process.exit(same ? 0 : 1); }
writeFileSync(out, s);
console.log(same ? 'uae.html unchanged' : 'uae.html written');
