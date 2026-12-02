#!/usr/bin/env node
// timeline-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LAYOUT_IDS } from './lib/validate.mjs';
import { renderTimeline, renderPreview, DEFAULT_LAYOUT } from './lib/render.mjs';
import { toCsv, toIcs } from './lib/export.mjs';
import { parsePeriod } from './lib/dates.mjs';
import { PAPERS, PAPER_IDS, DEFAULT_PAPER } from './lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `timeline-md ${VERSION}: describe a plan, get a roadmap or timeline to print, present or pin up

Usage:
  timeline-md validate <timeline.json>
  timeline-md render   <timeline.json> [--layout <id>] [--theme <id>] [--paper <id>] [--today YYYY-MM-DD] [--out plan.html]
  timeline-md preview  <timeline.json> [--themes a,b,c|all] [--layout <id>] [--paper <id>] [--out previews.html]
  timeline-md csv      <timeline.json> [--out plan.csv]
  timeline-md ics      <timeline.json> [--all] [--out milestones.ics]
  timeline-md pdf      <plan.html> [--out plan.pdf]                    (needs Playwright)
  timeline-md png      <timeline.json|plan.html> [--out slide.png]     (needs Playwright; 1920 x 1080)
  timeline-md themes
  timeline-md help | --version

Layouts: ${LAYOUT_IDS.join(', ')} (default ${DEFAULT_LAYOUT})
Themes:  ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Paper:   ${PAPER_IDS.join(', ')} (default ${DEFAULT_PAPER}; slide is 1920 x 1080; web is a responsive page)
Options:
  --today         The date of the today line and the now/next/later split. Default: the file, then the clock.
  --all           ics: add every span as a multi-day event, not only milestones.
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json', 'all']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readDoc(file) {
  if (!file) throw new UsageError('Missing the timeline JSON file.');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  try {
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

/** Validate and print warnings; throw with every error listed. */
function checked(file) {
  const doc = readDoc(file);
  const { errors, warnings } = validate(doc);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: plan.json -> plan.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

function todayOption(value) {
  if (value === undefined) return undefined;
  const p = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? parsePeriod(value) : null;
  if (!p) throw new UsageError('--today needs a date such as 2027-03-14');
  return p.start;
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      const doc = checked(file);
      process.stdout.write(`ok: ${file} is valid (${doc.items.length} item${doc.items.length === 1 ? '' : 's'})\n`);
      return;
    }
    case 'render': {
      const doc = checked(file);
      const layout = option(args.layout, LAYOUT_IDS, 'layout') || doc.layout || DEFAULT_LAYOUT;
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      const paper = option(args.paper, PAPER_IDS, 'paper') || doc.paper || DEFAULT_PAPER;
      const today = todayOption(args.today);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.html');
      write(out, renderTimeline(doc, { layout, theme, paper, today, webfonts }));
      process.stdout.write(`wrote ${out}: ${layout} layout, theme ${theme}, ${PAPERS[paper].label}\n`);
      return;
    }
    case 'preview': {
      const doc = checked(file);
      const layout = option(args.layout, LAYOUT_IDS, 'layout');
      let themes;
      if (args.themes === 'all') themes = THEME_IDS;
      else if (typeof args.themes === 'string') themes = args.themes.split(',').map((s) => s.trim()).filter(Boolean);
      else if (args.themes !== undefined) throw new UsageError(`--themes needs a list such as swiss,navy or "all"`);
      for (const t of themes || []) option(t, THEME_IDS, 'themes');
      const paper = option(args.paper, PAPER_IDS, 'paper');
      const today = todayOption(args.today);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      const html = renderPreview(doc, { themes, layout, paper, today, webfonts });
      write(out, html);
      const shown = (html.match(/<figcaption>([a-z]+) /g) || []).map((s) => s.slice(12, -1));
      process.stdout.write(`wrote ${out}: ${shown.length} theme preview${shown.length === 1 ? '' : 's'} (${shown.join(', ')})\n`);
      return;
    }
    case 'csv': {
      const doc = checked(file);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.csv');
      write(out, toCsv(doc));
      process.stdout.write(`wrote ${out}: ${doc.items.length} row${doc.items.length === 1 ? '' : 's'}\n`);
      return;
    }
    case 'ics': {
      const doc = checked(file);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.ics');
      const { text, count } = toIcs(doc, { all: Boolean(args.all) });
      write(out, text);
      process.stdout.write(`wrote ${out}: ${count} event${count === 1 ? '' : 's'}${count ? '' : ' (no milestones; use --all for every item)'}\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'png': {
      if (!file) throw new UsageError('Missing the timeline JSON or HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPng } = await import('./lib/pdf.mjs');
      let html = file;
      let tmp = null;
      if (/\.json$/i.test(file)) {
        const doc = checked(file);
        const layout = option(args.layout, LAYOUT_IDS, 'layout') || doc.layout || DEFAULT_LAYOUT;
        const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'timeline-md-'));
        html = path.join(tmp, 'slide.html');
        fs.writeFileSync(html, renderTimeline(doc, { layout, theme, paper: 'slide', today: todayOption(args.today), webfonts }));
      }
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.(json|html?)$/i, '') + '.png';
      try {
        const { width, height } = await htmlToPng(html, out);
        process.stdout.write(`wrote ${out}: ${width} x ${height} px\n`);
      } finally {
        if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
      }
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(10)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
