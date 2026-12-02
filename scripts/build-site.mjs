// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html  every example in every theme (A4)
//   site/examples/<example>-web.html      every example as a responsive web page
//   site/shots/<example>.jpg              each example in its own theme
//   site/shots/slide.jpg                  the launch plan as a 1920 x 1080 slide
//   site/sitemap.xml                      the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderTimeline } from '../skills/timeline-md/scripts/lib/render.mjs';
import { validate } from '../skills/timeline-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/timeline-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/timeline-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
rmSync(shotDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const pages = [];
const own = [];
for (const file of examples) {
  const name = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderTimeline(doc, { theme, paper: 'a4' }));
    pages.push({ out, name, theme });
    if (theme === (doc.theme || 'swiss')) own.push({ out, name });
  }
  const web = path.join(exDir, `${name}-web.html`);
  writeFileSync(web, renderTimeline(doc, { paper: 'web' }));
  pages.push({ out: web, name, theme: 'web' });
}
const slideDoc = JSON.parse(readFileSync(path.join(root, 'examples', 'product-launch.json'), 'utf8'));
const slide = path.join(exDir, 'product-launch-slide.html');
writeFileSync(slide, renderTimeline(slideDoc, { paper: 'slide' }));
pages.push({ out: slide, name: 'product-launch', theme: 'slide' });
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 2100, height: 1300 }, deviceScaleFactor: 1.6 });
  const shoot = async (file, target) => {
    await openCard(page, file);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: the content does not fit the page`);
    await (await page.$('.sheet')).screenshot({ path: target, type: 'jpeg', quality: 84 });
    console.log(`shot ${path.relative(root, target)}`);
  };
  for (const p of own) await shoot(p.out, path.join(shotDir, `${p.name}.jpg`));
  await page.setViewportSize({ width: 2000, height: 1200 });
  const one = await browser.newPage({ viewport: { width: 2000, height: 1200 }, deviceScaleFactor: 0.75 });
  await openCard(one, slide);
  await (await one.$('.sheet')).screenshot({ path: path.join(shotDir, 'slide.jpg'), type: 'jpeg', quality: 84 });
  console.log('shot site/shots/slide.jpg');
  await browser.close();
}
