// Text helpers: HTML escaping, text direction, width estimates.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML and SVG text and attribute positions. Drops NUL and other C0 controls. */
export function esc(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[&<>"']/g, (c) => ESC[c]);
}

/** Escape and keep line breaks. */
export function escLines(value) {
  return String(value ?? '').replace(/\r\n?/g, '\n').trim().split('\n').map(esc).join('<br>');
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

const WIDE = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦\u{1f300}-\u{1faff}\u{20000}-\u{3fffd}]/u;
const NARROW = /[iljtfI1.,:;'!|()\s]/;
const BROAD = /[mwMWOQGD@%]/;

// Wide faces (monospace, extended grotesks) set this while a layout runs.
let FACE = 1;

/** Run `fn` with label widths scaled by `factor`, for a theme whose face runs wide. */
export function withTextFactor(factor, fn) {
  const before = FACE;
  FACE = factor || 1;
  try {
    return fn();
  } finally {
    FACE = before;
  }
}

/** Rough width of a text at a font size, in the same units. Good enough to place labels. */
export function textWidth(text, size, factor = 1) {
  factor *= FACE;
  let w = 0;
  for (const ch of String(text ?? '')) {
    if (WIDE.test(ch)) w += 1;
    else if (NARROW.test(ch)) w += 0.3;
    else if (BROAD.test(ch)) w += 0.82;
    else if (/[A-Z0-9]/.test(ch)) w += 0.64;
    else w += 0.53;
  }
  return w * size * factor;
}

/** Cut a text with an ellipsis so it fits a width. */
export function fitText(text, size, maxWidth, factor = 1) {
  const s = String(text ?? '');
  if (textWidth(s, size, factor) <= maxWidth) return s;
  const chars = [...s];
  let lo = 0;
  let hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (textWidth(chars.slice(0, mid).join('') + '…', size, factor) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return lo === 0 ? '' : chars.slice(0, lo).join('').trimEnd() + '…';
}
