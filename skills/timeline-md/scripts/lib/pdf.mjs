// Optional PDF and PNG export. Uses Playwright only when it is already
// installed; the engine never depends on it.

import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MISSING =
  'needs Playwright, which is not installed. Open the HTML file in a browser and print to PDF ' +
  '(margins: none, background graphics: on), or run: npm i -D playwright && npx playwright install chromium';

/** Find Playwright: PLAYWRIGHT_PATH, a local install, or a global one. Null when absent. */
export function findPlaywright() {
  const require = createRequire(path.join(process.cwd(), 'noop.js'));
  const globalModules = path.join(path.dirname(path.dirname(process.execPath)), 'lib', 'node_modules');
  const candidates = [
    process.env.PLAYWRIGHT_PATH,
    'playwright',
    path.join(globalModules, 'playwright'),
    path.join(globalModules, '@playwright/cli/node_modules/playwright'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      /* try the next one */
    }
  }
  return null;
}

/** Count pages in a PDF buffer. */
export function countPdfPages(buf) {
  return (buf.toString('latin1').match(/\/Type\s*\/Page(?![a-z])/g) || []).length;
}

async function open(browser, htmlFile, viewport) {
  const page = await browser.newPage(viewport ? { viewport, deviceScaleFactor: 1 } : undefined);
  await page.goto(pathToFileURL(path.resolve(htmlFile)).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.documentElement.dataset.fit !== 'pending');
  return page;
}

/** Print an HTML file to PDF at the page size from its @page rule. */
export async function htmlToPdf(htmlFile, pdfFile) {
  const pw = findPlaywright();
  if (!pw) throw new Error(`PDF export ${MISSING}`);
  const browser = await pw.chromium.launch();
  try {
    const page = await open(browser, htmlFile);
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const buf = await page.pdf({ path: pdfFile, preferCSSPageSize: true, printBackground: true });
    return { pages: countPdfPages(buf) };
  } finally {
    await browser.close();
  }
}

/** Screenshot the first page of an HTML file (render it with --paper slide for 1920 x 1080). */
export async function htmlToPng(htmlFile, pngFile, { scale = 1 } = {}) {
  const pw = findPlaywright();
  if (!pw) throw new Error(`PNG export ${MISSING.replace('print to PDF (margins: none, background graphics: on)', 'take a screenshot')}`);
  const browser = await pw.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 2000, height: 1200 }, deviceScaleFactor: scale });
    await page.goto(pathToFileURL(path.resolve(htmlFile)).href, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.documentElement.dataset.fit !== 'pending');
    const sheet = await page.$('.sheet');
    if (!sheet) throw new Error(`${htmlFile} has no timeline page; render it with timeline-md first`);
    await sheet.screenshot({ path: pngFile });
    const box = await sheet.boundingBox();
    return { width: Math.round(box.width * scale), height: Math.round(box.height * scale) };
  } finally {
    await browser.close();
  }
}

export { open as openRendered };
