// Render a timeline document to one self-contained HTML file.
// Fixed pages (A4, A3, Letter, Tabloid, slide) get an @page rule and a small
// inline script that measures the fit and sets data-fit and data-scale on the
// page for the checks. "web" is a responsive page with no fixed size.

import { esc, langDir, withTextFactor } from './text.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { LAYOUT_IDS } from './validate.mjs';
import { buildModel } from './model.mjs';
import { ymd } from './dates.mjs';
import { gantt } from './layouts/gantt.mjs';
import { strip } from './layouts/strip.mjs';
import { history } from './layouts/history.mjs';
import { board } from './layouts/board.mjs';

export const DEFAULT_LAYOUT = 'gantt';

/** Three themes to show first for each layout, for the pick step. */
export const PREVIEW_THEMES = {
  gantt: ['swiss', 'navy', 'blueprint'],
  history: ['museum', 'navy', 'swiss'],
  board: ['startup', 'swiss', 'navy'],
  strip: ['swiss', 'museum', 'blueprint'],
};

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#dcdcd8;min-height:100vh;display:flex;flex-wrap:wrap;gap:40px;justify-content:center;align-items:flex-start;padding:40px 16px}
body.web{display:block;padding:0;background:var(--page-bg,#fff)}
.sheet{position:relative;flex:none;width:var(--w);height:var(--h);overflow:hidden;display:flex;flex-direction:column;
  font-size:calc(var(--k) * 10pt);box-shadow:0 1px 2px rgba(0,0,0,.08),0 18px 48px rgba(0,0,0,.18);overflow-wrap:anywhere}
.sheet-head{flex:none;position:relative}
.sheet-body{flex:1 1 auto;min-height:0;position:relative;font-size:calc(var(--scale,1) * 1em)}
.sheet-body>.chart{display:block;width:100%;height:100%}
.sheet-foot{flex:none;display:flex;flex-wrap:wrap;gap:.4em 2em;align-items:center;justify-content:space-between}
.sheet-web{width:auto;height:auto;max-width:1480px;margin:0 auto;box-shadow:none;--k:1.05;min-height:100vh}
.sheet-web .sheet-body{flex:none}
.sheet-web .chart-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.sheet-web .chart-scroll>.chart{display:block;width:100%;height:auto}
.sheet-web .chart-gantt{min-width:880px}
.sheet-web .chart-strip{min-width:760px}
@media (max-width:640px){.sheet-web{--k:.78}}
.legend{display:flex;flex-wrap:wrap;gap:.3em 1.3em;list-style:none;align-items:center}
.legend li{display:inline-flex;align-items:center;gap:.45em;white-space:nowrap}
.legend svg{width:2.2em;height:1.1em;flex:none;overflow:visible}
.chart text{font-family:var(--chart-font);fill:var(--ink)}
.chart .t-plot{fill:var(--plot)}
.chart .t-band{fill:var(--band)}
.chart .t-lanesep{stroke:var(--grid-major);stroke-width:1}
.chart .t-grid{stroke:var(--grid);stroke-width:1}
.chart .t-grid-major{stroke:var(--grid-major);stroke-width:1.2}
.chart .t-axis{fill:var(--axis-bg)}
.chart .t-axis-tick{stroke:var(--axis-tick);stroke-width:1}
.chart .t-axis-rule{stroke:var(--axis-rule);stroke-width:1.5}
.chart .t-axis-major{font-size:13px;font-weight:700;fill:var(--axis-ink)}
.chart .t-axis-minor{font-size:11.5px;fill:var(--axis-muted)}
.chart .t-lanehead{fill:var(--lanehead)}
.chart .t-lane-label{font-size:13px;font-weight:700;fill:var(--lane-ink)}
.chart .t-row-label{font-size:12.5px;fill:var(--ink)}
.chart .t-rowline{stroke:var(--rowline);stroke-width:1}
.chart .t-colrule{stroke:var(--axis-rule);stroke-width:1}
.chart .t-bar,.chart .t-phase{stroke-width:1.2}
.chart .t-lanebar{stroke:none}
${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `.chart .k${i}{fill:var(--c${i});stroke:var(--c${i})}`).join('\n')}
.chart .st-planned{fill-opacity:.24}
.chart .st-done{fill-opacity:.5;stroke-opacity:.5}
.chart .st-at-risk{stroke:var(--risk);stroke-width:2.6}
.chart .st-blocked{fill-opacity:.2;stroke:var(--risk);stroke-width:1.6}
.chart .t-hatch{fill:var(--risk);opacity:.5}
.chart .t-prog{fill:var(--prog)}
.chart .t-ms{stroke:var(--plot);stroke-width:2}
.chart .t-ms.st-planned{fill-opacity:1;fill:var(--plot);stroke-width:2.4}
.chart .t-ms.st-planned.k0{stroke:var(--c0)}.chart .t-ms.st-planned.k1{stroke:var(--c1)}.chart .t-ms.st-planned.k2{stroke:var(--c2)}.chart .t-ms.st-planned.k3{stroke:var(--c3)}
.chart .t-ms.st-planned.k4{stroke:var(--c4)}.chart .t-ms.st-planned.k5{stroke:var(--c5)}.chart .t-ms.st-planned.k6{stroke:var(--c6)}.chart .t-ms.st-planned.k7{stroke:var(--c7)}
.chart .t-dep{fill:none;stroke:var(--dep);stroke-width:1.4}
.chart .t-arrowhead{fill:var(--dep)}
.chart .t-today{stroke:var(--today);stroke-width:2}
.chart .t-today-tag{fill:var(--today)}
.chart .t-today-label{fill:var(--on-today);font-size:11.5px;font-weight:700}
.chart .t-in{fill:var(--on-bar);font-size:11.5px;font-weight:600}
.chart .t-in.light{fill:var(--ink)}
.chart .t-out,.chart .t-side,.chart .t-above,.chart .t-above-sub,.chart .t-flag-title,.chart .t-flag-sub{paint-order:stroke;stroke:var(--halo,var(--plot));stroke-width:3.5px;stroke-linejoin:round}
.chart .t-out{font-size:11.5px;fill:var(--ink)}
.chart .t-side{font-size:10.9px;fill:var(--muted)}
.chart .t-above{font-size:12.5px;font-weight:600;fill:var(--ink)}
.chart .t-above-sub{font-size:10.6px;fill:var(--muted)}
.chart .t-rail{fill:var(--rail)}
.chart .t-stem{stroke:var(--stem);stroke-width:1}
.chart .t-flagbar{stroke-width:2.4}
.chart .t-dot{stroke:var(--plot);stroke-width:2}
.chart .t-flag-title{font-size:14.5px;font-weight:700;fill:var(--ink)}
.chart .t-flag-sub{font-size:11.5px;fill:var(--muted)}
.hist{list-style:none;height:100%;columns:var(--cols,3);column-gap:2.4em;column-fill:balance}
.sheet-web .hist{height:auto;columns:auto;column-width:21em}
.ev{break-inside:avoid;position:relative;display:grid;grid-template-columns:4.6em 1fr;gap:0 1.1em;padding:0 0 1.1em}
.ev-year{text-align:end}
.ev-same .ev-year span{opacity:.35}
.ev-year .ev-month{opacity:1 !important;font-size:.62em;letter-spacing:.02em;line-height:1.5}
.ev-year small{display:block;font-size:.52em;line-height:1.2;white-space:nowrap}
.ev-body{min-width:0}
.board{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.4em;height:100%}
.sheet-web .board{height:auto}
@media (max-width:760px){.sheet-web .board{grid-template-columns:1fr}}
.col{min-width:0;display:flex;flex-direction:column}
.col-head{display:flex;align-items:baseline;gap:.6em}
.col-count{margin-inline-start:auto}
.cards{list-style:none;display:flex;flex-direction:column;gap:.7em}
.cards-multi{display:block;columns:var(--cc);column-gap:1.1em}
.cards-multi>.bc{margin-bottom:.8em}
@media (min-width:761px){.sheet-web .board{grid-template-columns:repeat(3,minmax(0,1fr)) !important}}
@media (max-width:760px){.sheet-web .board{grid-template-columns:1fr !important}}
.sheet-web .cards-multi{columns:1}
.bc{break-inside:avoid;position:relative}
.bc-chips{display:flex;flex-wrap:wrap;gap:.35em}
.bc-prog{height:.32em;border-radius:1em;overflow:hidden}
.bc-prog span{display:block;height:100%}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
@media print{
  html,body{width:var(--page-w);height:var(--page-h)}
  body{background:none;padding:0;display:block;min-height:0}
  .sheet{box-shadow:none}
}`;

// Measure every page. Charts scale as one picture: data-scale is the drawn
// size against the viewBox. HTML layouts shrink their text in small steps
// until nothing spills. data-fit on <html> is "ok" or "overflow".
const FIT_SCRIPT = `(function(){function fit(){var bad=0;document.querySelectorAll('.sheet').forEach(function(s){var b=s.querySelector('.sheet-body');if(!b)return;var web=s.classList.contains('sheet-web');var svg=b.querySelector('svg.chart');if(svg){var vw=+svg.getAttribute('data-vbw'),vh=+svg.getAttribute('data-vbh');var r=svg.getBoundingClientRect();var sc=web?r.width/vw:Math.min(b.clientWidth/vw,b.clientHeight/vh);s.setAttribute('data-scale',String(Math.round(sc*100)/100));return;}if(web){s.setAttribute('data-scale','1');return;}var k=1;var set=function(v){s.style.setProperty('--scale',String(v));};set(1);var over=function(){return b.scrollHeight>b.clientHeight+1||b.scrollWidth>b.clientWidth+1;};if(!over()){while(k<1.5){var t=Math.round((k+0.04)*100)/100;set(t);if(over()){set(k);break;}k=t;}}while(over()&&k>0.5){k=Math.round((k-0.03)*100)/100;set(k);}s.setAttribute('data-scale',String(k));if(over())bad++;});document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);addEventListener('resize',fit);})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  const paper = PAPERS[id];
  if (!paper) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return { id, ...paper };
}

function pickLayout(id) {
  if (!LAYOUT_IDS.includes(id)) throw new Error(`unknown layout "${id}"; use one of: ${LAYOUT_IDS.join(', ')}`);
  return id;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

const STATUS_ORDER = ['done', 'active', 'planned', 'at-risk', 'blocked'];

function legendHtml(model, legend, uid) {
  const L = model.labels;
  const out = [];
  for (const st of STATUS_ORDER) {
    if (!legend.statuses.has(st)) continue;
    const hatch = st === 'blocked' ? `<defs><pattern id="${uid}-lgh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.8" height="5" class="t-hatch"/></pattern></defs><rect x="1" y="2" width="22" height="8" fill="url(#${uid}-lgh)"/>` : '';
    out.push(`<li><svg class="chart" viewBox="0 0 24 12" aria-hidden="true"><rect x="1" y="2" width="22" height="8" class="t-bar k0 st-${st}"/>${hatch}</svg>${esc(L[st])}</li>`);
  }
  if (legend.progress) out.push(`<li><svg class="chart" viewBox="0 0 24 12" aria-hidden="true"><rect x="1" y="2" width="22" height="8" class="t-bar k0"/><rect x="1" y="8" width="14" height="2" class="t-prog"/></svg>${esc(L.progress)}</li>`);
  if (legend.milestones) out.push(`<li><svg class="chart" viewBox="0 0 24 12" aria-hidden="true"><path d="M12 0.5L17.5 6L12 11.5L6.5 6Z" class="t-ms k0"/></svg>${esc(L.milestone)}</li>`);
  if (legend.deps) out.push(`<li><svg class="chart" viewBox="0 0 24 12" aria-hidden="true"><path d="M1 3H10Q12 3 12 5V9H20" class="t-dep"/><path d="M19 6L23 9L19 12Z" class="t-arrowhead"/></svg>${esc(L.dependency)}</li>`);
  if (legend.today) out.push(`<li><svg class="chart" viewBox="0 0 24 12" aria-hidden="true"><line x1="12" y1="0" x2="12" y2="12" class="t-today"/></svg>${esc(L.today)}</li>`);
  if (legend.done) out.push(`<li class="lg-done">${esc(L.done)}: ${legend.done}</li>`);
  return out.length ? `<ul class="legend">${out.join('')}</ul>` : '';
}

function metaLine(model, layout) {
  const { range, f, items } = model;
  if (layout === 'history') {
    const ys = items.map((it) => ymd(it.s).y);
    const a = Math.min(...ys);
    const b = Math.max(...items.map((it) => ymd(it.eIncl).y));
    return a === b ? String(a) : `${a}–${b}`;
  }
  if (layout === 'board') return `${model.labels.today} · ${f.point(model.today, 'day')}`;
  const coarse = ['year', 'decade'].includes(model.units.minor) ? 'year' : 'month';
  return f.span(range.s, range.e - 1, coarse, coarse);
}

/** Body height over body width for a fixed page, from the theme's header and footer sizes. */
function bodyAspect(theme, paper) {
  const k = paper.w / 297;
  const pad = theme.pad || { x: 12, top: 11, bottom: 8 };
  const head = theme.headMm ?? 24;
  const foot = theme.footMm ?? 8;
  const w = paper.w - 2 * pad.x * k;
  const h = paper.h - (pad.top + pad.bottom + head + foot) * k;
  return h / w;
}

let counter = 0;

/** One page: header, the layout, footer. Every user string is escaped. */
function sheet(doc, theme, paper, layout, opts) {
  const model = buildModel(doc, { today: opts.today });
  const uid = `tl${++counter}`;
  const web = paper.id === 'web';
  const frame = { aspect: web ? null : bodyAspect(theme, paper) };
  let body;
  let legend;
  const cols = { a4: 3, letter: 3, a3: 4, tabloid: 4, slide: 4 }[paper.id] || 3;
  if (layout === 'gantt' || layout === 'strip') {
    const r = withTextFactor(theme.chart?.textFactor, () => (layout === 'gantt' ? gantt : strip)(model, theme, frame, uid));
    body = web ? `<div class="chart-scroll">${r.svg}</div>` : r.svg;
    legend = r.legend;
  } else {
    const r = (layout === 'history' ? history : board)(model, theme);
    body = r.html;
    legend = r.legend;
  }
  const k = web ? 1.05 : (paper.w / 297).toFixed(4);
  const style = web ? `--cols:${cols}` : `--w:${paper.w}mm;--h:${paper.h}mm;--k:${k};--cols:${cols}`;
  const foot = legendHtml(model, legend, uid);
  return `<article class="sheet${web ? ' sheet-web' : ''} theme-${theme.id} layout-${layout}" style="${style}">
<header class="sheet-head"><div class="hd-mark" aria-hidden="true"></div><div class="hd-text"><h1 class="hd-title" dir="auto">${esc(doc.title)}</h1>${doc.subtitle ? `<p class="hd-sub" dir="auto">${esc(doc.subtitle)}</p>` : ''}</div><p class="hd-meta" dir="auto">${esc(metaLine(model, layout))}</p></header>
<div class="sheet-body">${body}</div>
${foot || doc.footer ? `<footer class="sheet-foot">${foot}${doc.footer ? `<p class="ft-note" dir="auto">${esc(doc.footer)}</p>` : ''}</footer>` : ''}
</article>`;
}

function page({ doc, themes, paper, body, webfonts, web }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
${web ? '@page{size:A4 landscape;margin:10mm}' : `@page{size:${paper.w}mm ${paper.h}mm;margin:0}\n:root{--page-w:${paper.w}mm;--page-h:${paper.h}mm}`}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body${web ? ` class="web theme-${themes[0].id}-page"` : ''}>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** Options pick the theme, paper and layout; each falls back to the document, then the default. */
function resolve(doc, { theme, paper, layout } = {}) {
  return {
    t: pickTheme(theme || doc.theme || DEFAULT_THEME),
    p: pickPaper(paper || doc.paper || DEFAULT_PAPER),
    l: pickLayout(layout || doc.layout || DEFAULT_LAYOUT),
  };
}

/** Render one page. `today` (a day number) overrides the document and the clock. */
export function renderTimeline(doc, opts = {}) {
  const { t, p, l } = resolve(doc, opts);
  counter = 0;
  const web = p.id === 'web';
  return page({ doc, themes: [t], paper: p, body: sheet(doc, t, p, l, opts), webfonts: opts.webfonts !== false, web });
}

/** Render the same document in several themes side by side, for the user to pick one. */
export function renderPreview(doc, opts = {}) {
  const l = pickLayout(opts.layout || doc.layout || DEFAULT_LAYOUT);
  const ids = opts.themes || PREVIEW_THEMES[l];
  const list = ids.map(pickTheme);
  let p = pickPaper(opts.paper || doc.paper || DEFAULT_PAPER);
  if (p.id === 'web') p = pickPaper('a4');
  counter = 0;
  const body = list
    .map((t) => `<figure class="preview">${sheet(doc, t, p, l, opts)}<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('\n');
  return page({ doc, themes: list, paper: p, body, webfonts: opts.webfonts !== false, web: false });
}
