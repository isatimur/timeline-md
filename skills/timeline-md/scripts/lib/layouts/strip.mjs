// Milestone strip: one band of phases along a time axis, with milestones
// flagged above and below it. Labels take the first free level on either
// side, so they never overlap. Deterministic: same input, same picture.

import { textWidth, fitText, esc } from '../text.mjs';
import { text, rect, line, diamond, fillStyle, n } from '../svg.mjs';
import { scaleX, tier, tierTicks } from './axis.mjs';
import { visibleItems } from './gantt.mjs';

export const VIEW_W = 1200;
const FS = 14;
const SM = 11.5;

/** Pack intervals into the fewest rows, first fit, in start order. */
export function packRows(spans) {
  const ends = [];
  return spans.map((sp) => {
    let r = ends.findIndex((end) => end <= sp.x0);
    if (r === -1) {
      r = ends.length;
      ends.push(sp.x1);
    } else ends[r] = sp.x1;
    return r;
  });
}

/**
 * Place labels. Each label is { x, w }. Levels alternate above (0, 2, 4...)
 * and below (1, 3, 5...); a label takes the first level where it overlaps no
 * other. Returns { side: 'above'|'below', level, x0, x1 } per label.
 */
export function placeLabels(labels, { minX, maxX, gap = 10, maxLevels = 12 }) {
  const taken = [];
  return labels.map((lb, i) => {
    let x0 = lb.x - 6;
    let x1 = x0 + lb.w;
    if (x1 > maxX) {
      x1 = lb.x + 6;
      x0 = x1 - lb.w;
    }
    if (x0 < minX) {
      x0 = minX;
      x1 = x0 + lb.w;
    }
    const prefer = i % 2;
    for (let k = 0; k < maxLevels * 2; k++) {
      const lvl = Math.floor(k / 2);
      const side = (k + prefer) % 2 === 0 ? 'above' : 'below';
      const list = (taken[`${side}${lvl}`] ||= []);
      if (list.every(([a, b]) => x1 + gap <= a || x0 >= b + gap)) {
        list.push([x0, x1]);
        return { side, level: lvl, x0, x1 };
      }
    }
    const side = i % 2 ? 'below' : 'above';
    return { side, level: maxLevels - 1, x0, x1 };
  });
}

/**
 * Draw the strip. On a fixed page, try narrower viewBoxes (which means larger
 * type on paper) and keep the narrowest one whose height still fits the page.
 */
export function strip(model, theme, frame) {
  const first = drawStrip(model, theme, VIEW_W);
  if (!frame.aspect) return first;
  let best = first.h <= VIEW_W * frame.aspect ? first : null;
  for (const W of [1080, 980, 900, 840]) {
    const r = drawStrip(model, theme, W);
    if (r.h > W * frame.aspect) break;
    best = r;
  }
  return best || first;
}

function drawStrip(model, theme, W) {
  const C = { radius: 0, ...(theme.chart || {}) };
  const { range, units, f } = model;
  const xs = visibleItems(model);
  const px0 = FS * 1.2;
  const px1 = W - FS * 1.2;
  const xOf = scaleX(range, px0, px1);
  const todayIn = model.today >= range.s && model.today < range.e;

  // Phases on the band; milestones as flags. With no milestones, flag the phase starts.
  const phases = xs.filter((it) => !it.milestone).sort((a, b) => a.s - b.s || a.index - b.index);
  let flags = xs.filter((it) => it.milestone);
  const flagFromPhase = !flags.length;
  if (flagFromPhase) flags = phases;
  flags = [...flags].sort((a, b) => a.s - b.s || a.index - b.index);

  const spans = phases.map((it) => ({ it, x0: Math.max(px0, xOf(it.s)), x1: Math.min(px1, xOf(it.e)) }));
  const prow = packRows(spans);
  const bandRows = Math.max(1, ...prow.map((r) => r + 1));
  const bandH = FS * 2.1;
  const bandGap = FS * 0.3;

  const titleSize = FS;
  const subSize = SM;
  const labels = flags.map((it) => {
    const x = xOf(it.milestone ? it.s + 0.5 : it.s);
    const title = fitText(it.title, titleSize, W * 0.24);
    const sub = it.milestone ? it.when : f.point(it.s, it.precision);
    const w = Math.max(textWidth(title, titleSize, 1.04), textWidth(sub, subSize)) + FS * 1.1;
    return { it, x, title, sub, w };
  });
  const placed = placeLabels(labels, { minX: px0 - FS * 0.6, maxX: px1 + FS * 0.6, gap: FS * 0.7 });
  const levelsAbove = Math.max(0, ...placed.filter((p) => p.side === 'above').map((p) => p.level + 1));
  const levelsBelow = Math.max(0, ...placed.filter((p) => p.side === 'below').map((p) => p.level + 1));
  const LH = titleSize * 1.25 + subSize * 1.35 + FS * 0.9;

  const tierH = FS * 1.8;
  const top = FS * 0.8;
  const aboveH = levelsAbove * LH + FS * 1.2;
  const bandTop = top + aboveH;
  const bandBottom = bandTop + bandRows * bandH + (bandRows - 1) * bandGap;
  const axisTop = bandBottom + FS * 0.25;
  const axisH = units.major ? tierH * 2 : tierH;
  const belowTop = axisTop + axisH + FS * 0.9;
  const H = belowTop + levelsBelow * LH + (todayIn ? FS * 2.6 : FS * 0.6);

  const out = [];
  const legend = { statuses: new Set(), milestones: !flagFromPhase && flags.length > 0, deps: false, today: todayIn, progress: false };

  // Axis under the band.
  out.push(rect(px0, axisTop, px1 - px0, axisH, 't-axis'));
  if (units.major) {
    out.push(tierTicks(model, units.major, { y: axisTop, h: tierH, xOf, cls: 't-axis-tick' }));
    out.push(tier(model, units.major, { y: axisTop, h: tierH, xOf, size: FS * 0.95, cls: 't-axis-major', align: 'start', major: true }));
  }
  const minorY = units.major ? axisTop + tierH : axisTop;
  out.push(tierTicks(model, units.minor, { y: minorY, h: tierH, xOf, cls: 't-axis-tick' }));
  out.push(tier(model, units.minor, { y: minorY, h: tierH, xOf, size: SM, cls: 't-axis-minor' }));

  // The band: a rail, then the phases.
  out.push(rect(px0, bandTop, px1 - px0, bandBottom - bandTop, 't-rail'));
  spans.forEach((sp, i) => {
    const { it } = sp;
    if (it.status) legend.statuses.add(it.status);
    const y = bandTop + prow[i] * (bandH + bandGap);
    const w = Math.max(2, sp.x1 - sp.x0);
    const st = it.status ? ` st-${it.status}` : '';
    const light = it.status === 'planned' || it.status === 'blocked' ? ' light' : '';
    const rx = Math.min(C.radius, bandH / 2);
    out.push(rect(sp.x0, y, w, bandH, `t-phase k${it.slot}${st}`, `${rx ? ` rx="${n(rx)}"` : ''}${fillStyle(it.colour)}`));
    const label = fitText(it.title, SM, w - FS * 0.9);
    if (label && w > FS * 2.4) out.push(text(sp.x0 + FS * 0.45, y + bandH / 2 + SM * 0.36, label, `t-in${light}`));
  });

  // Flags and labels.
  labels.forEach((lb, i) => {
    const p = placed[i];
    const { it } = lb;
    const above = p.side === 'above';
    const markY = above ? bandTop : bandBottom;
    const levelY = above ? bandTop - FS * 1.2 - p.level * LH : belowTop + p.level * LH;
    const tx = p.x0 + FS * 0.55;
    const titleY = above ? levelY - subSize * 1.35 - FS * 0.15 : levelY + titleSize;
    const subY = above ? levelY - FS * 0.15 : levelY + titleSize + subSize * 1.35;
    const stemTop = above ? titleY - titleSize : markY;
    const stemBottom = above ? markY : subY + FS * 0.2;
    out.push(line(lb.x, stemTop, lb.x, stemBottom, 't-stem'));
    out.push(line(p.x0 + FS * 0.2, above ? titleY - titleSize * 0.9 : levelY, p.x0 + FS * 0.2, above ? subY + FS * 0.25 : subY + FS * 0.2, `t-flagbar k${it.slot}`));
    if (it.milestone) out.push(diamond(lb.x, markY, FS * 0.62, `t-ms k${it.slot}${it.status ? ` st-${it.status}` : ''}`, fillStyle(it.colour)));
    else out.push(`<circle cx="${n(lb.x)}" cy="${n(markY)}" r="${n(FS * 0.36)}" class="t-dot k${it.slot}"${fillStyle(it.colour)}/>`);
    out.push(text(tx, titleY, lb.title, 't-flag-title'));
    out.push(text(tx, subY, lb.sub, 't-flag-sub'));
  });

  if (todayIn) {
    const tx = xOf(model.today + 0.5);
    out.push(line(tx, top, tx, axisTop + axisH, 't-today'));
    const label = `${model.labels.today} · ${f.point(model.today, 'day')}`;
    const tw = textWidth(label, SM, 1.05) + FS * 1.2;
    const bx = Math.max(px0, Math.min(px1 - tw, tx - tw / 2));
    const ty = H - FS * 2.1;
    out.push(line(tx, axisTop + axisH, tx, ty, 't-today'));
    out.push(rect(bx, ty, tw, FS * 1.6, 't-today-tag', ' rx="2"'));
    out.push(text(bx + tw / 2, ty + FS * 0.8 + SM * 0.36, label, 't-today-label', 'middle'));
  }

  const label = `${model.doc.title}: milestone strip, ${flags.length} milestones`;
  const svg = `<svg class="chart chart-strip" viewBox="0 0 ${W} ${n(H)}" data-vbw="${W}" data-vbh="${n(H)}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${out.join('')}</svg>`;
  return { svg, w: W, h: H, legend };
}
