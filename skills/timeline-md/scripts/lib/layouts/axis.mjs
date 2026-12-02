// The time axis shared by the Gantt and the strip: two tiers of labels and
// the grid lines under the plot. All maths is in viewBox units.

import { unitStarts, nextStart } from '../dates.mjs';
import { textWidth } from '../text.mjs';
import { text, line, rect } from '../svg.mjs';

/** x for a day number, inside [x0, x1]. */
export function scaleX(range, x0, x1) {
  const span = Math.max(1, range.e - range.s);
  return (day) => x0 + ((day - range.s) / span) * (x1 - x0);
}

function segments(range, unit, xOf) {
  return unitStarts(range.s, range.e, unit).map((start) => {
    const a = Math.max(start, range.s);
    const b = Math.min(nextStart(start, unit), range.e);
    return { start, xa: xOf(a), xb: xOf(b), cut: start < range.s };
  });
}

/**
 * Draw one tier of labels between y and y + h.
 * `align` is 'start' (label at the left of each segment) or 'middle'.
 */
export function tier(model, unit, { y, h, xOf, size, cls, align = 'middle', major = false }) {
  const { f, range } = model;
  const out = [];
  const segs = segments(range, unit, xOf);
  for (const s of segs) {
    const room = s.xb - s.xa;
    const full = major && unit === 'month' ? f.point(s.start, 'month') : f.tick(s.start, unit);
    const narrow = f.tick(s.start, unit, 'narrow');
    let label = null;
    for (const cand of [full, narrow]) {
      if (textWidth(cand, size) + size * 0.9 <= room) {
        label = cand;
        break;
      }
    }
    if (!label) continue;
    const baseline = y + h / 2 + size * 0.36;
    out.push(align === 'start' ? text(s.xa + size * 0.5, baseline, label, cls) : text((s.xa + s.xb) / 2, baseline, label, cls, 'middle'));
  }
  return out.join('');
}

/** Grid lines at every unit start inside the range. */
export function gridLines(model, unit, { top, bottom, xOf, cls }) {
  return segments(model.range, unit, xOf)
    .filter((s) => !s.cut && s.start > model.range.s)
    .map((s) => line(s.xa, top, s.xa, bottom, cls))
    .join('');
}

/** Separators inside an axis tier. */
export function tierTicks(model, unit, { y, h, xOf, cls }) {
  return segments(model.range, unit, xOf)
    .filter((s) => s.start > model.range.s)
    .map((s) => line(s.xa, y, s.xa, y + h, cls))
    .join('');
}

export function axisBand(x, y, w, h, cls) {
  return rect(x, y, w, h, cls);
}
