// Zen Paws Pet Spa site builder. No dependencies: run `node build.mjs`.
// Each page in src/pages/*.html starts with a JSON block inside an HTML comment:
//   <!--{"title":"Services","description":"...","nav":"services"}-->
// The builder wraps every page in src/layout.html (shared header, footer, and
// site settings from src/site.json) and writes the finished site to dist/.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('.', import.meta.url).pathname;
const src = join(root, 'src');
const out = join(root, 'dist');
const site = JSON.parse(readFileSync(join(src, 'site.json'), 'utf8'));
const layout = readFileSync(join(src, 'layout.html'), 'utf8');
const prices = JSON.parse(readFileSync(join(src, 'prices.json'), 'utf8'));

// ---- Price tables, generated from src/prices.json ----
const money = n => (n == null ? '<span class="na">n/a</span>' : '$' + n.toLocaleString('en-US', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const perVisit = (key, who, coat, i, g = prices) =>
  key === 'pawdicure' ? g.pawdicure[who] : g.services[key][who][coat]?.[i] ?? null;
const hasHeavy = (key, g = prices) => key !== 'pawdicure' && !!g.services[key]?.member.heavy;

function serviceTable(key, g = prices) {
  const svc = g.services[key];
  const heavy = hasHeavy(key, g);
  const head = heavy
    ? '<tr><th rowspan="2">Size</th><th colspan="2">Member</th><th colspan="2">Non-member</th></tr><tr><th>Single coat</th><th>Heavy or double</th><th>Single coat</th><th>Heavy or double</th></tr>'
    : '<tr><th>Size</th><th>Member</th><th>Non-member</th></tr>';
  const rows = g.sizes.map((size, i) => {
    const cells = heavy
      ? [svc.member.single[i], svc.member.heavy[i], svc.nonmember.single[i], svc.nonmember.heavy[i]]
      : [svc.member.single[i], svc.nonmember.single[i]];
    return `<tr><th scope="row">${size}</th>${cells.map(c => `<td>${money(c)}</td>`).join('')}</tr>`;
  }).join('');
  return `<div class="ptable"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
}

function planNumbers(plan, coat, i, g = prices) {
  let member = 0, non = 0;
  for (const [k, n] of plan.visits) {
    const c = hasHeavy(k, g) ? coat : 'single';
    const m = perVisit(k, 'member', c, i, g), x = perVisit(k, 'nonmember', c, i, g);
    if (m == null || x == null) return null;
    member += m * n; non += x * n;
  }
  const dc = hasHeavy(plan.deposit, g) ? coat : 'single';
  const deposit = perVisit(plan.deposit, 'member', dc, i, g);
  return { deposit, monthly: Math.round(((member - deposit) / 11) * 100) / 100, annual: member, saves: non - member };
}

function planTable(key, g = prices) {
  const plan = g.plans[key];
  const coats = plan.visits.some(([k]) => hasHeavy(k, g)) ? ['single', 'heavy'] : ['single'];
  return coats.map(coat => {
    const rows = g.sizes.map((size, i) => {
      const n = planNumbers(plan, coat, i, g);
      if (!n) return `<tr><th scope="row">${size}</th><td colspan="4"><span class="na">n/a</span></td></tr>`;
      return `<tr><th scope="row">${size}</th><td>${money(n.deposit)}</td><td>$${n.monthly.toFixed(2)}</td><td>${money(n.annual)}</td><td>${money(n.saves)}</td></tr>`;
    }).join('');
    const label = coats.length > 1 ? `<p class="pcap">${coat === 'single' ? 'Single coat' : 'Heavy or double coat'}</p>` : '';
    return `${label}<div class="ptable"><table><thead><tr><th>Size</th><th>Deposit</th><th>Then 11 monthly payments</th><th>Year total</th><th>You save</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }).join('');
}

const priceToken = html => html
  .replace(/\{\{include:([\w-]+)\}\}/g, (_, f) => readFileSync(join(src, f + '.html'), 'utf8'))
  .replace(/\{\{prices:feline:([\w-]+)\}\}/g, (_, k) => serviceTable(k, prices.feline))
  .replace(/\{\{prices:felineplan:([\w-]+)\}\}/g, (_, k) => planTable(k, prices.feline))
  .replace(/\{\{prices:felinepawdicure:(member|nonmember)\}\}/g, (_, w) => money(prices.feline.pawdicure[w]))
  .replace(/\{\{prices:service:([\w-]+)\}\}/g, (_, k) => serviceTable(k))
  .replace(/\{\{prices:plan:([\w-]+)\}\}/g, (_, k) => planTable(k))
  .replace(/\{\{prices:pawdicure:(member|nonmember)\}\}/g, (_, w) => money(prices.pawdicure[w]))
  .replace(/\{\{prices:year\}\}/g, String(prices.year));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// {{key}} pulls a value from site.json. {{tbd:Label}} renders a visible
// placeholder so missing details are easy to spot before launch.
const fill = (html, vars) =>
  html
    .replace(/\{\{tbd:([^}]+)\}\}/g, (_, label) => `<span class="tbd">${label}</span>`)
    .replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));

const navItems = [
  ['services', 'services.html', 'Services'],
  ['memberships', 'memberships.html', 'Memberships'],
  ['cats', 'cats.html', 'Cats'],
  ['about', 'about.html', 'About'],
  ['philosophy', 'philosophy.html', 'Our Philosophy'],
  ['academy', 'academy.html', 'Academy'],
  ['new', 'new-clients.html', 'New Clients'],
  ['policies', 'policies.html', 'Policies'],
  ['faq', 'faq.html', 'FAQ'],
  ['affiliates', 'affiliates.html', 'Affiliates'],
  ['contact', 'contact.html', 'Contact'],
];

const pages = readdirSync(join(src, 'pages')).filter(f => f.endsWith('.html'));
const urls = [];
for (const file of pages) {
  const raw = readFileSync(join(src, 'pages', file), 'utf8');
  const m = raw.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = JSON.parse(m[1]);
  const body = raw.slice(m[0].length);
  const nav = navItems
    .map(([key, href, label]) =>
      `<a href="${href}"${meta.nav === key ? ' aria-current="page"' : ''}>${label}</a>`)
    .join('');
  const vars = {
    ...site,
    title: meta.title === 'Home' ? `${site.name} | Holistic Dog & Cat Grooming in Burlington, VT` : `${meta.title} | ${site.name}`,
    description: meta.description,
    canonical: `${site.url}/${file === 'index.html' ? '' : file.replace(/\.html$/, '')}`,
    nav,
    body: fill(priceToken(body), site),
    year: String(new Date().getFullYear()),
  };
  writeFileSync(join(out, file), fill(layout, vars));
  if (file !== '404.html') urls.push(vars.canonical);
}

cpSync(join(root, 'img'), join(out, 'img'), { recursive: true });
for (const f of ['styles.css', 'site.js', '_headers', 'robots.txt']) {
  if (existsSync(join(src, f))) cpSync(join(src, f), join(out, f));
}
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`
);
console.log(`Built ${pages.length} pages into dist/`);
