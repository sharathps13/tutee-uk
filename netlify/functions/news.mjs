/**
 * UK study news — GET /api/news (Netlify Functions v2, ESM, no dependencies).
 *
 * Reads a few reputable RSS feeds, keeps only stories relevant to studying
 * in the UK, and returns the newest few with a short summary. Pictures are
 * not taken from the publishers (copyright): the page shows
 * our own UK photos instead (assets/js/landing.js, initNews).
 * Browsers can't read other sites' feeds directly (CORS), hence this function.
 *
 * Freshness: Netlify's CDN keeps the response for 30 minutes, then may serve the
 * previous copy for up to an hour more while it refreshes.
 */

const FEEDS = [
  { source: 'GOV.UK', url: 'https://www.gov.uk/government/organisations/uk-visas-and-immigration.atom', atom: true },
  { source: 'The Guardian', url: 'https://www.theguardian.com/education/internationalstudents/rss' },
  { source: 'GOV.UK', url: 'https://www.gov.uk/search/news-and-communications.atom?keywords=international+students&order=updated-newest', atom: true },
  { source: 'GOV.UK', url: 'https://www.gov.uk/government/organisations/department-for-education.atom', atom: true },
  { source: 'The Guardian', url: 'https://www.theguardian.com/education/universities/rss' },
  { source: 'The Guardian', url: 'https://www.theguardian.com/education/higher-education/rss' },
  { source: 'GOV.UK', url: 'https://www.gov.uk/search/news-and-communications.atom?keywords=%22international+students%22', atom: true },
  { source: 'UCAS', url: 'https://www.ucas.com/rss.xml' },
  { source: 'Study International', url: 'https://www.studyinternational.com/feed/', needsUK: true },
  { source: 'BBC News', url: 'https://feeds.bbci.co.uk/news/education/rss.xml' },
  { source: 'The PIE News', url: 'https://thepienews.com/feed/', needsUK: true },
  { source: 'ICEF Monitor', url: 'https://monitor.icef.com/feed/', needsUK: true },
];

const MAX_ITEMS = 8;
const PER_SOURCE = 4;
const MAX_AGE_DAYS = 60;   // older than this is not news
const FETCH_TIMEOUT_MS = 6000;

// A story must be about higher education / studying / visas …
const RELEVANT = /\b(universit(y|ies)|international students?|overseas students?|international education|student visas?|study visas?|graduate route|post-study|tuition fees?|scholarships?|bursar(y|ies)|ucas|january deadline|equal consideration|higher education|postgraduate|admissions?|immigration rules|skilled worker|dependants?|ukvi|e-?visas?|brp|secure english language test|register of licensed sponsors: students|student sponsors?)\b/i;
// … ICEF covers every country, so its stories must also mention the UK …
const UK = /\b(uk|u\.k\.|britain|british|england|english universities|scotland|scottish|wales|welsh|northern ireland|london)\b/i;
// … and a marketing page is no place for tragedies, crime or school-only news.
const EXCLUDE = /(^tell us\b)|(\|[^|]*\b(letters?|editorial|opinion)\b)|\b(transparency data|archive|death|dead|died|dies|suicide|killed|murder|stabb\w*|rape|sexual|abuse\w*|assault\w*|harass\w*|funeral|inquest|coroner|ofsted|gcses?|pupils?|nurser(y|ies)|primary school|send pupils)\b/i;

// Bad news is no help to someone deciding whether to study in the UK
// (client's request, Dec 2026): scandals, closures, falling numbers, bans,
// strikes, warnings. Tested on the headline and the summary.
const NEGATIVE = /\b(misconduct|scandal|den(y|ies|ied)|investigat\w*|inquiry|allegation\w*|alleged|accus\w*|probe|lawsuit|su(ed|es|ing)|court|tribunal|jail\w*|prison|arrest\w*|police|crime|criminal\w*|fraud\w*|scams?|cheat\w*|fake|bogus|clos(ure|ures|ing down)|clos(e|es|ed) (down|courses?|departments?)|bust|bankrupt\w*|insolven\w*|collaps\w*|deficits?|debts?|crisis|crises|cuts?|cutting|cutbacks?|job losses|redundanc\w*|layoffs?|strik(e|es|ing)|walkouts?|boycott\w*|protest\w*|declin\w*|dips?|drop(s|ped|ping)?|fall(s|en|ing)?|fell|slump\w*|plunge\w*|plummet\w*|shrink\w*|shortfall|withdraw\w*|bann?(ed|ing|s)?|bar(s|red)|block(s|ed)?|crackdown\w*|clampdown|curb\w*|cap(s|ped)?|restrict\w*|tighten\w*|tougher|stricter|refus\w*|reject\w*|revok\w*|deport\w*|remov(al|als)|warn\w*|threat\w*|risks?|at risk|fears?|concerns?|worr\w*|anger|outrage|backlash|blam\w*|critici\w*|condemn\w*|slam\w*|attack\w*|racis\w*|antisemit\w*|islamophob\w*|discriminat\w*|exploit\w*|struggl\w*|suffer\w*|fail(s|ed|ing|ure|ures)?|lost|los(e|es|ing)|loss(es)?|worst|worse\w*|unfair|toxic|chaos|hardship|poverty|homeless\w*|loneliness|unemploy\w*|war|terror\w*|extremis\w*)\b|\s[-\u2212\u2013]\d+(\.\d+)?%/i;
// GOV.UK also posts paperwork no student needs
const PAPERWORK = /\b(caseworker|country policy|tenders?|workers|register as a british|citizenship? \(form|schools?|childcare|apprentic\w*|academy|academies|early years|american|statistics|dataset|vaccin\w*|jab)\b/i;
// UCAS writes to schools and advisers too; only its student news belongs here
const FOR_ADVISERS = /\b(your cent(re|er)|help(ing)? students|supporting|provider|advisers?|teachers?|gcse|18-year-old|end of cycle)\b/i;

function decode(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&#8217;|&rsquo;/g, '’')
    .replace(/&#8216;|&lsquo;/g, '‘').replace(/&#8220;|&ldquo;/g, '“').replace(/&#8221;|&rdquo;/g, '”')
    .replace(/&#8211;|&ndash;/g, '–').replace(/&#8212;|&mdash;/g, '—').replace(/&#8230;|&hellip;/g, '…')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}
const text = (html) => decode(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (xml, name) => (xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)) || [])[1] || '';

/** First one or two sentences, at most ~170 characters. */
function summarise(s) {
  s = s.replace(/The post .* appeared first on .*$/i, '').trim();
  if (s.length <= 170) return s;
  const cut = s.slice(0, 170);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return end > 80 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…';
}

async function readFeed(feed) {
  const res = await fetch(feed.url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TuteeConnectNews/1.0; +https://tuteeconnect.com)' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${feed.url} HTTP ${res.status}`);
  const xml = await res.text();
  const blocks = feed.atom ? xml.matchAll(/<entry[\s>][\s\S]*?<\/entry>/g) : xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g);
  const items = [...blocks].map(([item]) => {
    const title = text(tag(item, 'title')).replace(/^(guidance|form|news story|press release|policy paper|correspondence|speech): /i, '');
    // first paragraph only (Guardian puts the standfirst there, then the article)
    const rawDesc = decode(tag(item, feed.atom ? 'summary' : 'description'));
    const summary = summarise(text((rawDesc.match(/<p[^>]*>([\s\S]*?)<\/p>/) || [])[1] || rawDesc));
    const link = feed.atom ? decode((item.match(/<link[^>]*href="([^"]+)"/) || [])[1] || '') : text(tag(item, 'link')).replace(/\?at_medium=RSS.*$/, '');
    const date = new Date(text(tag(item, feed.atom ? 'updated' : 'pubDate')) || text(tag(item, 'dc:date')));
    const cats = [...item.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/g)].map((m) => text(m[1])).join(' ');
    return { title, summary, link, source: feed.source, date: isNaN(date) ? null : date.toISOString(), _hay: `${title} ${summary} ${cats}` };
  }).filter((n) => n.title && /^https:\/\//.test(n.link) && n.date && !/\/commentisfree\//.test(n.link) && !/ \| /.test(n.title)
      && RELEVANT.test(n._hay) && !EXCLUDE.test(n._hay) && !NEGATIVE.test(`${n.title} ${n.summary}`)
      && !(feed.source === 'UCAS' && FOR_ADVISERS.test(n._hay)) && !(feed.atom && PAPERWORK.test(n._hay)) && Date.now() - new Date(n.date) < MAX_AGE_DAYS * 864e5 && (!feed.needsUK || UK.test(n._hay)));
  return items;
}

let memo = { at: 0, body: null };

export async function collect() {
  const settled = await Promise.allSettled(FEEDS.map(readFeed));
  settled.forEach((s, i) => { if (s.status === 'rejected') console.error(`news: ${FEEDS[i].url}: ${s.reason?.message}`); });
  const all = settled.flatMap((s) => (s.status === 'fulfilled' ? s.value : []))
    .sort((a, b) => b.date.localeCompare(a.date));
  const seen = new Set(), perSource = {}, out = [];
  for (const n of all) {
    const key = n.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').slice(0, 60);
    if (seen.has(key) || seen.has(n.link)) continue;
    if ((perSource[n.source] || 0) >= PER_SOURCE) continue;
    seen.add(key); seen.add(n.link);
    perSource[n.source] = (perSource[n.source] || 0) + 1;
    delete n._hay;
    out.push(n);
    if (out.length >= MAX_ITEMS) break;
  }
  return { updated: new Date().toISOString(), items: out };
}

export default async function () {
  try {
    // warm instances answer from memory for 10 minutes
    if (!memo.body || Date.now() - memo.at > 10 * 60 * 1000) {
      const body = await collect();
      if (body.items.length) memo = { at: Date.now(), body };
      else if (!memo.body) memo = { at: Date.now(), body };
    }
    return new Response(JSON.stringify(memo.body), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
        'Netlify-CDN-Cache-Control': 'public, durable, max-age=1800, stale-while-revalidate=3600',
      },
    });
  } catch (exc) {
    console.error(`news: ${exc?.message}`);
    return new Response(JSON.stringify({ updated: null, items: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
}

export const config = { path: '/api/news' };
