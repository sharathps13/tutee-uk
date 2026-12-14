/* Writes the university lists into the HTML as static markup, so search engines
 * (and visitors without JavaScript) see them without running any script.
 *
 *   node scripts/build-static-html.mjs
 *
 * Source of truth: assets/js/universities-data.js (window.UK_UNIVERSITIES).
 * Re-run this after editing that file. It rewrites only the text between the
 * marker comments, so the rest of each page is left alone:
 *
 *   index.html         <!-- static:top-unis -->  …  <!-- /static:top-unis -->
 *     the 24 Russell Group university cards of the home page's "Universities"
 *     section (every entry of type "Russell Group", in data order). landing.js initUniGrid() attaches the
 *     filter, shortlist hearts and details sheet to these cards.
 *   universities.html  <!-- static:directory --> … <!-- /static:directory -->
 *     every institution as a plain list (name, city and nation, type).
 *     universities.js replaces it with the interactive cards when it runs.
 *
 * No ranking positions and no offer rates are written: `rank` is an internal
 * order and `offerRate` a placeholder (see the note at the top of the data file).
 * This folder is not deployed (netlify.toml answers /scripts/* with a 404). */
import { readFileSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');

const sandbox = { window: {} };
runInNewContext(read('assets/js/universities-data.js'), sandbox);
const unis = sandbox.window.UK_UNIVERSITIES;
if (!Array.isArray(unis) || !unis.length) throw new Error('UK_UNIVERSITIES not found');

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cityOf = (u) => String(u.location || '').split(',')[0].trim();
const nationOf = (u) => { const p = String(u.location || '').split(','); return p[p.length - 1].trim(); };
const byRank = (a, b) => (a.rank || 1e9) - (b.rank || 1e9);

// crest monogram, as landing.js draws it: the familiar abbreviation, or the place name's initial
const ABBR = { 'Imperial College London': 'IC', 'University College London': 'UCL', 'London School of Economics and Political Science': 'LSE', "King's College London": 'KCL', 'Queen Mary University of London': 'QM', "Queen's University Belfast": 'QUB' };
// home page filter regions (landing.js REGIONS / CITIES use the same ids)
const REGION = { London: 'london', Oxford: 'south', Cambridge: 'south', Bristol: 'south', Southampton: 'south', Exeter: 'south', Coventry: 'midlands', Birmingham: 'midlands', Nottingham: 'midlands', Manchester: 'north', Durham: 'north', Leeds: 'north', Sheffield: 'north', York: 'north', 'Newcastle upon Tyne': 'north', Liverpool: 'north', Edinburgh: 'celtic', Glasgow: 'celtic', Cardiff: 'celtic', Belfast: 'celtic' };
const initials = (name) => ABBR[name] || name.replace(/^University of\s+|\s+University$/g, '').charAt(0).toUpperCase();

function topCard(u) {
  const tags = String(u.programs || '').split(/,\s*/).filter(Boolean);
  return '<li class="ug-card" data-city="' + esc(cityOf(u).toLowerCase()) + '" data-region="' + esc(REGION[cityOf(u)] || '') + '" data-uni="' + esc(u.name) + '">'
    + '<div class="ug-top"><span class="ug-crest" aria-hidden="true">' + esc(initials(u.name)) + '</span>'
    + '<span class="ug-place"><b>' + esc(cityOf(u)) + '</b>' + esc(nationOf(u)) + '</span></div>'
    + '<p class="ug-r">' + esc(u.type) + '</p>'
    + '<h3 class="ug-name">' + esc(u.name) + '</h3>'
    + (tags.length ? '<p class="ug-k">Known for</p><ul class="ug-tags">' + tags.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '')
    + '<div class="ug-foot"><button class="ug-open" type="button">Details<svg class="icon icon-sm" aria-hidden="true"><use href="#i-arrow"/></svg></button>'
    + '<button class="heart" type="button" aria-pressed="false" aria-label="Shortlist ' + esc(u.name) + '"><svg class="icon icon-sm"><use href="#i-heart"/></svg></button></div>'
    + '</li>';
}

function dirItem(u) {
  return '<li><b>' + esc(u.name) + '</b> <span>' + esc(u.location) + '</span> <span>' + esc(u.type) + '</span></li>';
}

function replaceBetween(file, tag, body) {
  const html = read(file);
  const open = `<!-- static:${tag} -->`, close = `<!-- /static:${tag} -->`;
  const a = html.indexOf(open), b = html.indexOf(close);
  if (a === -1 || b === -1 || b < a) throw new Error(`${file}: markers for "${tag}" not found`);
  const out = html.slice(0, a + open.length) + '\n' + body + '\n' + html.slice(b);
  writeFileSync(join(root, file), out);
  console.log(`${file}: ${tag} written`);
}

const top = unis.filter((u) => u.type === 'Russell Group').sort(byRank);
if (top.length !== 24) throw new Error(`expected 24 Russell Group entries, found ${top.length}`);
top.forEach((u) => { if (!REGION[cityOf(u)]) throw new Error(`no region for ${u.name}`); });
replaceBetween('index.html', 'top-unis', top.map(topCard).join('\n'));

const all = unis.slice().sort(byRank);
replaceBetween('universities.html', 'directory',
  '<ol class="uni-static" aria-label="All ' + all.length + ' UK universities and colleges">\n'
  + all.map(dirItem).join('\n') + '\n</ol>');
