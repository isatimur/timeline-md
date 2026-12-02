// Prove the print layout: render every example in every theme on every paper
// (A4, A3, Letter, Tabloid and the 1920 x 1080 slide), plus one example in
// every layout, print each to PDF in Chromium, and require exactly one page
// with content that fits at a readable size.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderTimeline } from '../skills/timeline-md/scripts/lib/render.mjs';
import { validate, LAYOUT_IDS } from '../skills/timeline-md/scripts/lib/validate.mjs';
import { PRINT_PAPERS } from '../skills/timeline-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/timeline-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// The page count each document must print to. A timeline is one page.
const EXPECTED_PAGES = 1;
// Below this the chart or the text has shrunk too far to read.
// Charts: drawn size against the viewBox (fonts are 11 to 14 units).
// Text layouts: the fit script's font scale.
const MIN_SCALE = 0.62;

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

const jobs = [];
for (const file of examples) {
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const theme of THEME_IDS) for (const paper of PRINT_PAPERS) jobs.push({ file, doc, theme, paper, layout: doc.layout || 'gantt' });
}
// One plan in every layout, so each layout meets every theme.
const first = examples.find((f) => f.startsWith('product-launch')) || examples[0];
const firstDoc = JSON.parse(readFileSync(path.join(root, 'examples', first), 'utf8'));
for (const layout of LAYOUT_IDS) {
  if (layout === (firstDoc.layout || 'gantt')) continue;
  for (const theme of THEME_IDS) for (const paper of ['a4', 'letter']) jobs.push({ file: first, doc: firstDoc, theme, paper, layout });
}

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
for (const { file, doc, theme, paper, layout } of jobs) {
  const name = `${path.basename(file, '.json')}-${layout}-${theme}-${paper}`;
  const html = path.join(outDir, `${name}.html`);
  writeFileSync(html, renderTimeline(doc, { theme, paper, layout }));
  await openCard(page, html);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  const fit = await page.evaluate(() => ({
    fit: document.documentElement.dataset.fit,
    scale: Number(document.querySelector('.sheet')?.dataset.scale || 0),
  }));
  const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const pages = countPdfPages(pdf);
  const ok = pages === EXPECTED_PAGES && fit.fit === 'ok' && fit.scale >= MIN_SCALE;
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} page${pages === 1 ? '' : 's'}, fit=${fit.fit}, scale=${fit.scale}`);
}
await browser.close();
console.log(
  failures
    ? `${failures} of ${jobs.length} layouts failed`
    : `all ${jobs.length} layouts print on ${EXPECTED_PAGES} page at a readable size (PDFs in ${path.relative(root, outDir) || outDir})`,
);
process.exit(failures ? 1 : 0);
