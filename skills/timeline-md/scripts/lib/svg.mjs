// Small SVG helpers. Numbers are rounded; text is escaped; right-to-left
// text keeps its visual start at x by flipping the anchor.

import { esc, textDir } from './text.mjs';

export const n = (v) => {
  const r = Math.round(v * 10) / 10;
  if (!Number.isFinite(r)) throw new Error(`not a finite number: ${v}`);
  return r;
};

const FLIP = { start: 'end', end: 'start', middle: 'middle' };

/** A <text> element. `anchor` is the visual anchor: start = left edge at x. */
export function text(x, y, value, cls, anchor = 'start', extra = '') {
  const rtl = textDir(value) === 'rtl';
  const a = rtl ? FLIP[anchor] : anchor;
  return `<text x="${n(x)}" y="${n(y)}" class="${cls}"${a !== 'start' ? ` text-anchor="${a}"` : ''}${rtl ? ' direction="rtl"' : ''}${extra}>${esc(value)}</text>`;
}

export function rect(x, y, w, h, cls, extra = '') {
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" class="${cls}"${extra}/>`;
}

export function line(x1, y1, x2, y2, cls) {
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" class="${cls}"/>`;
}

/** Fill override for an item or lane colour. Colours are validated hex, so they are safe here. */
export const fillStyle = (colour) => (colour ? ` style="fill:${esc(colour)};stroke:${esc(colour)}"` : '');

/** A diamond centred on (cx, cy) with half-diagonal r. */
export function diamond(cx, cy, r, cls, extra = '') {
  return `<path d="M${n(cx)} ${n(cy - r)} L${n(cx + r)} ${n(cy)} L${n(cx)} ${n(cy + r)} L${n(cx - r)} ${n(cy)} Z" class="${cls}"${extra}/>`;
}
