// Horizontal Gantt: lanes of rows, one item per row, a two-tier time axis,
// a today line, milestones as diamonds and dependency arrows that keep off
// the bars. Drawn as one SVG in viewBox units; the page scales it to fit.

import { textWidth, fitText, esc } from '../text.mjs';
import { text, rect, line, diamond, fillStyle, n } from '../svg.mjs';
import { scaleX, tier, gridLines, tierTicks } from './axis.mjs';
import { routePoints, pathData } from '../route.mjs';

export const VIEW_W = 1200;
const FS = 13;
const SM = 11.5;

const byStart = (a, b) => a.s - b.s || Number(a.milestone) - Number(b.milestone) || a.index - b.index;

/** Items that show inside the visible range. */
export function visibleItems(model) {
  const { s, e } = model.range;
  return model.items.filter((it) => (it.milestone ? it.s >= s && it.s < e : it.e > s && it.s < e));
}

/** Lane groups in order; items without a lane come last. */
export function groupItems(model, items) {
  const groups = [];
  for (const lane of model.lanes) {
    const list = items.filter((it) => it.lane === lane.id).sort(byStart);
    if (list.length) groups.push({ lane, items: list });
  }
  const loose = items.filter((it) => it.lane === null).sort(byStart);
  if (loose.length) groups.push({ lane: null, items: loose });
  return groups;
}

function wrapWords(value, size, width, maxLines = 3) {
  const words = String(value).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (!cur || textWidth(next, size, 1.06) <= width) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = fitText(lines.slice(maxLines - 1).join(' '), size, width, 1.06);
    return kept;
  }
  return lines.map((l) => fitText(l, size, width, 1.06));
}

/**
 * Draw the Gantt. `frame.aspect` is body height / body width for a fixed page,
 * or null for the web. `uid` makes marker and pattern ids unique in a page.
 */
export function gantt(model, theme, frame, uid) {
  const C = { labelMode: 'column', radius: 0, barRatio: 0.52, arrowRadius: 5, ...(theme.chart || {}) };
  const mode = C.labelMode;
  const W = VIEW_W;
  const { range, units, f } = model;
  const xs = visibleItems(model);
  const groups = groupItems(model, xs);
  const hasLanes = groups.some((g) => g.lane);
  const nItems = Math.max(1, xs.length);
  const todayIn = model.today >= range.s && model.today < range.e;

  // Vertical budget.
  const tierH = FS * 1.9;
  const axisH = units.major ? tierH * 2 : tierH;
  const laneH = FS * 2.1;
  const nHeads = mode === 'column' && hasLanes ? groups.filter((g) => g.lane).length : 0;
  const groupGap = mode === 'column' ? 0 : FS * 0.45;
  const footH = todayIn ? FS * 2.5 : FS * 0.8;
  const ideal = { column: 2.4, bar: 2.7, above: 3.3 }[mode] * FS;
  const min = { column: 1.6, bar: 1.85, above: 2.6 }[mode] * FS;
  const fixed = axisH + FS * 0.4 + nHeads * laneH + groups.length * groupGap + footH;
  const availH = frame.aspect ? W * frame.aspect : Infinity;
  const rowH = Number.isFinite(availH) ? Math.min(ideal * 1.55, Math.max(min, (availH - fixed) / nItems)) : ideal;

  // Horizontal budget.
  let colW;
  if (mode === 'column') {
    const indent = hasLanes ? FS * 1.3 : FS * 0.6;
    const widest = Math.max(0, ...xs.map((it) => textWidth(it.title, FS * 0.96)));
    colW = Math.min(W * 0.28, Math.max(W * 0.15, widest + indent + FS));
  } else if (hasLanes) {
    const widest = Math.max(...groups.filter((g) => g.lane).map((g) => Math.max(...g.lane.label.split(/\s+/).map((w) => textWidth(w, FS, 1.08)))));
    colW = Math.min(W * 0.17, Math.max(W * 0.095, widest + FS * 1.6));
  } else colW = 0;
  const px0 = colW + (colW ? FS * 0.7 : FS * 0.4);
  const px1 = W - FS * 1.2;
  const xOf = scaleX(range, px0, px1);

  // Rows.
  const rows = [];
  const rowOf = new Map();
  let y = axisH + FS * 0.4;
  for (const g of groups) {
    if (mode === 'column' && g.lane) {
      rows.push({ top: y, bottom: y + laneH, head: g });
      y += laneH;
    }
    g.top = y;
    for (const it of g.items) {
      rowOf.set(it.key, rows.length);
      rows.push({ top: y, bottom: y + rowH, item: it });
      y += rowH;
    }
    g.bottom = y;
    y += groupGap;
  }
  const plotTop = axisH;
  const plotBottom = y - groupGap + FS * 0.4;
  const H = plotBottom + footH;

  const out = [];
  const legend = { statuses: new Set(), milestones: false, deps: false, today: todayIn, progress: false };

  // Background, lane bands, grid.
  out.push(rect(0, plotTop, W, plotBottom - plotTop, 't-plot'));
  groups.forEach((g, i) => {
    if (mode === 'column') return;
    if (i % 2 === 1) out.push(rect(0, g.top - groupGap / 2, W, g.bottom - g.top + groupGap, 't-band'));
    if (i > 0) out.push(line(0, g.top - groupGap / 2, W, g.top - groupGap / 2, 't-lanesep'));
  });
  out.push(gridLines(model, units.minor, { top: plotTop, bottom: plotBottom, xOf, cls: 't-grid' }));
  if (units.major) out.push(gridLines(model, units.major, { top: plotTop, bottom: plotBottom, xOf, cls: 't-grid-major' }));

  // Axis.
  out.push(rect(0, 0, W, axisH, 't-axis'));
  if (units.major) {
    out.push(tierTicks(model, units.major, { y: 0, h: tierH, xOf, cls: 't-axis-tick' }));
    out.push(tier(model, units.major, { y: 0, h: tierH, xOf, size: FS, cls: 't-axis-major', align: 'start', major: true }));
  }
  const minorY = units.major ? tierH : 0;
  out.push(tierTicks(model, units.minor, { y: minorY, h: tierH, xOf, cls: 't-axis-tick' }));
  out.push(tier(model, units.minor, { y: minorY, h: tierH, xOf, size: SM, cls: 't-axis-minor' }));
  out.push(line(0, axisH, W, axisH, 't-axis-rule'));

  // Lane labels and row labels.
  for (const row of rows) {
    if (row.head) {
      const lane = row.head.lane;
      out.push(rect(0, row.top, W, row.bottom - row.top, 't-lanehead'));
      const sw = FS * 0.62;
      out.push(rect(FS * 0.6, (row.top + row.bottom) / 2 - sw / 2, sw, sw, `t-swatch k${lane.slot}`, fillStyle(lane.colour)));
      out.push(text(FS * 0.6 + sw + FS * 0.5, (row.top + row.bottom) / 2 + FS * 0.36, fitText(lane.label, FS, W * 0.5, 1.08), 't-lane-label'));
    }
  }
  if (mode === 'column') {
    const indent = hasLanes ? FS * 1.3 : FS * 0.6;
    for (const row of rows) {
      if (!row.item) continue;
      out.push(line(0, row.bottom, W, row.bottom, 't-rowline'));
      out.push(text(indent, (row.top + row.bottom) / 2 + FS * 0.34, fitText(row.item.title, FS * 0.96, colW - indent - FS * 0.6), 't-row-label'));
    }
    for (const row of rows) if (row.item) out.push(line(colW, row.top, colW, row.bottom, 't-colrule'));
  } else {
    for (const g of groups) {
      if (!g.lane) continue;
      const lines = wrapWords(g.lane.label, FS, colW - FS * 1.4);
      const lh = FS * 1.2;
      const cy = (g.top + g.bottom) / 2 - ((lines.length - 1) * lh) / 2 + FS * 0.36;
      out.push(rect(FS * 0.5, g.top + FS * 0.3, FS * 0.28, g.bottom - g.top - FS * 0.6, `t-lanebar k${g.lane.slot}`, fillStyle(g.lane.colour)));
      lines.forEach((l, i) => out.push(text(FS * 1.2, cy + i * lh, l, 't-lane-label')));
    }
    if (colW) out.push(line(colW, plotTop, colW, plotBottom, 't-colrule'));
  }

  // Bars: geometry first, so arrows can avoid them.
  const geo = [];
  for (const row of rows) {
    const it = row.item;
    if (!it) continue;
    const r = rowOf.get(it.key);
    const mid = (row.top + row.bottom) / 2;
    const bh = mode === 'above' ? Math.max(5, rowH * 0.2) : rowH * C.barRatio;
    const by = mode === 'above' ? row.bottom - rowH * 0.3 - bh / 2 : mid - bh / 2;
    if (it.milestone) {
      const cx = xOf(it.s + 0.5);
      const rr = Math.min(rowH * 0.3, FS * 0.72);
      const cy = by + bh / 2;
      geo.push({ it, row: r, x0: cx - rr, x1: cx + rr, cx, cy, y: cy, top: cy - rr, bottom: cy + rr, rr, by, bh });
    } else {
      const x0 = Math.max(px0, xOf(it.s));
      const x1 = Math.min(px1, Math.max(xOf(it.e), x0 + 2));
      geo.push({ it, row: r, x0, x1, y: by + bh / 2, top: by, bottom: by + bh, by, bh });
    }
  }
  const byKey = new Map(geo.map((g) => [g.it.key, g]));

  // Bars, milestones and their labels. Each label's extent is kept, so the
  // arrows can keep clear of the words as well as the bars.
  const marks = [];
  for (const g of geo) {
    const { it } = g;
    const span = (ext) => {
      if (ext) g.ext = [Math.min(g.x0, ext[0]), Math.max(g.x1, ext[1])];
    };
    if (it.status) legend.statuses.add(it.status);
    const k = `k${it.slot}`;
    const st = it.status ? ` st-${it.status}` : '';
    const light = it.status === 'planned' || it.status === 'blocked' ? ' light' : '';
    const title = it.title;
    if (it.milestone) {
      legend.milestones = true;
      marks.push(diamond(g.cx, g.cy, g.rr, `t-ms ${k}${st}`, fillStyle(it.colour)));
      const label = mode === 'column' ? f.point(it.s, it.precision) : title;
      const sub = mode === 'column' ? '' : f.point(it.s, it.precision);
      span(placeOutside(marks, g.x1 + FS * 0.45, g.x0 - FS * 0.45, g.cy, label, sub, px0, px1, mode === 'column' ? 't-side' : 't-out', it.deps.length > 0));
      continue;
    }
    const w = g.x1 - g.x0;
    const rx = Math.min(C.radius, g.bh / 2);
    marks.push(rect(g.x0, g.by, w, g.bh, `t-bar ${k}${st}`, `${rx ? ` rx="${n(rx)}"` : ''}${fillStyle(it.colour)}`));
    if (it.progress !== null && it.progress > 0) {
      legend.progress = true;
      const ph = mode === 'above' ? g.bh : Math.max(2.5, g.bh * 0.2);
      marks.push(rect(g.x0, g.by + g.bh - ph, (w * it.progress) / 100, ph, 't-prog'));
    }
    if (it.status === 'blocked') marks.push(rect(g.x0, g.by, w, g.bh, 't-hatchfill', ` fill="url(#${uid}-hatch)"${rx ? ` rx="${n(rx)}"` : ''}`));
    const midY = g.by + g.bh / 2;
    if (mode === 'column') {
      if (it.owner) span(placeOutside(marks, g.x1 + FS * 0.45, g.x0 - FS * 0.45, midY, it.owner, '', px0, px1, 't-side', it.deps.length > 0));
    } else if (mode === 'bar') {
      const inside = fitText(title, SM, w - FS * 1.1);
      if (inside === title && w > FS * 2.5) {
        marks.push(text(g.x0 + FS * 0.55, midY + SM * 0.36, title, `t-in${light}`));
        if (it.owner) span(placeOutside(marks, g.x1 + FS * 0.45, null, midY, it.owner, '', px0, px1, 't-side'));
      } else {
        span(placeOutside(marks, g.x1 + FS * 0.45, g.x0 - FS * 0.45, midY, title, it.owner, px0, px1, 't-out', it.deps.length > 0));
      }
    } else {
      // above: title over a thin bar, then the dates in a quieter voice.
      const ty = g.by - FS * 0.55;
      const tw = textWidth(title, FS * 0.96);
      const sub = it.owner ? `${it.when} · ${it.owner}` : it.when;
      const total = tw + FS * 0.6 + textWidth(sub, SM * 0.92);
      const startX = Math.max(px0 + 2, Math.min(g.x0, px1 - total));
      if (startX + tw <= px1) {
        marks.push(text(startX, ty, title, 't-above'));
        const withSub = startX + total <= px1 + 1;
        if (withSub) marks.push(text(startX + tw + FS * 0.6, ty, sub, 't-above-sub'));
        span([startX, startX + (withSub ? total : tw)]);
      } else {
        marks.push(text(px1, ty, fitText(title, FS * 0.96, px1 - px0), 't-above', 'end'));
        span([px0, px1]);
      }
    }
  }

  // Arrows go under the bars and keep clear of bars and labels in the rows they cross.
  const obstacles = geo.map((g) => ({ row: g.row, x0: g.ext ? g.ext[0] : g.x0, x1: g.ext ? g.ext[1] : g.x1 }));
  const arrows = [];
  for (const g of geo) {
    for (const dep of g.it.deps) {
      const src = byKey.get(dep);
      if (!src) continue;
      const pts = routePoints(src, g, rows, obstacles, { gap: FS * 0.7, pad: FS * 0.9, minX: px0 + 2, maxX: px1 - 2 });
      const d = pathData(pts, C.arrowRadius);
      if (d) arrows.push(`<path d="${d}" class="t-dep" marker-end="url(#${uid}-arr)"/>`);
    }
  }
  if (arrows.length) legend.deps = true;
  out.push(`<g class="t-deps">${arrows.join('')}</g>`);
  out.push(...marks);

  // Today.
  if (todayIn) {
    const tx = xOf(model.today + 0.5);
    out.push(line(tx, plotTop, tx, plotBottom, 't-today'));
    const label = `${model.labels.today} · ${f.point(model.today, 'day')}`;
    const tw = textWidth(label, SM, 1.05) + FS * 1.2;
    const bx = Math.max(px0, Math.min(px1 - tw, tx - tw / 2));
    const ty = plotBottom + FS * 0.5;
    out.push(rect(bx, ty, tw, FS * 1.65, 't-today-tag', ' rx="2"'));
    out.push(text(bx + tw / 2, ty + FS * 0.82 + SM * 0.36, label, 't-today-label', 'middle'));
  }

  const defs = `<defs><marker id="${uid}-arr" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="${n(FS * 0.62)}" markerHeight="${n(FS * 0.62)}" orient="auto"><path d="M0 1L10 5L0 9z" class="t-arrowhead"/></marker><pattern id="${uid}-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.4" height="7" class="t-hatch"/></pattern></defs>`;
  const label = `${model.doc.title}: Gantt chart, ${xs.length} items`;
  const svg = `<svg class="chart chart-gantt" viewBox="0 0 ${W} ${n(H)}" data-vbw="${W}" data-vbh="${n(H)}" preserveAspectRatio="xMidYMin meet" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${defs}${out.join('')}</svg>`;
  return { svg, w: W, h: H, legend, arrows: arrows.length };
}

/**
 * Put a label right of a mark, or left when there is no room, with an
 * optional quieter second part. Returns the label's [x0, x1], or null.
 */
function placeOutside(out, rightX, leftX, midY, label, sub, px0, px1, cls, lift = false) {
  const main = String(label || '');
  if (!main) return null;
  const full = sub ? `${main} · ${sub}` : main;
  const size = cls === 't-side' ? SM * 0.95 : SM;
  const wFull = textWidth(full, size);
  const wMain = textWidth(main, size);
  const y = midY + size * 0.36;
  // An arrow comes in from the left at midY: a label on that side sits just above it.
  const yLeft = lift ? midY - size * 0.38 : y;
  const right = (s, w) => (out.push(text(rightX, y, s, cls)), [rightX, rightX + w]);
  const left = (s, w) => (out.push(text(leftX, yLeft, s, cls, 'end')), [leftX - w, leftX]);
  if (rightX + wFull <= px1) return right(full, wFull);
  if (leftX !== null && leftX - wFull >= px0) return left(full, wFull);
  if (rightX + wMain <= px1) return right(main, wMain);
  if (leftX !== null && leftX - wMain >= px0) return left(main, wMain);
  const roomR = px1 - rightX;
  const roomL = leftX === null ? 0 : leftX - px0;
  if (roomR >= roomL) return right(fitText(main, size, roomR), roomR);
  return left(fitText(main, size, roomL), roomL);
}
