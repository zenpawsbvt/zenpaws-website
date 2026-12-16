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
  ['new', 'new-clients.html', 'New Clients'],
  ['policies', 'policies.html', 'Policies'],
  ['faq', 'faq.html', 'FAQ'],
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
    body: fill(body, site),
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
