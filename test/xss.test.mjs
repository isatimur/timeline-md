// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every text field, every layout and theme;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderTimeline, renderPreview } from '../skills/timeline-md/scripts/lib/render.mjs';
import { validate, LAYOUT_IDS } from '../skills/timeline-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/timeline-md/scripts/themes/index.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</text><foreignObject><b onmouseover=alert(1)>x</b></foreignObject>',
  ']]><script>alert(1)</script>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const DOC_FIELDS = ['title', 'subtitle', 'footer'];
const ITEM_FIELDS = ['title', 'owner', 'tag', 'notes'];

const docWith = ({ doc = {}, item = {}, lane = {}, labels = {} } = {}) => ({
  title: 'T',
  today: '2027-03-10',
  lanes: [{ id: 'l', label: 'Lane', ...lane }],
  labels,
  items: [
    { id: 'a', title: 'A', lane: 'l', start: '2027-01', end: '2027-03', status: 'active', ...item },
    { id: 'b', title: 'B', lane: 'l', date: '2027-04-02', depends_on: ['a'], ...item },
    { id: 'c', title: 'C', lane: 'l', start: '2027-05', status: 'done', tag: 't', ...item },
  ],
  ...doc,
});

/** The only <script> in a page is the fit script; no tag carries an on* handler. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const names = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(names, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(names, /\s(href|src|action|formaction)\s*=\s*javascript:/i, `${label}: javascript: URL in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(tag, /\s(href|src|action|formaction)\s*=\s*"\s*javascript:/i, `${label}: javascript: URL in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|b|foreignObject)\b/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<svg onload/i, `${label}: injected svg`);
}

test('attack strings in every field, layout and theme are escaped', () => {
  for (const attack of ATTACKS) {
    const cases = [
      ...DOC_FIELDS.map((f) => [`doc.${f}`, docWith({ doc: { [f]: attack } })]),
      ...ITEM_FIELDS.map((f) => [`item.${f}`, docWith({ item: { [f]: attack } })]),
      ['lane.label', docWith({ lane: { label: attack } })],
      ['labels.today', docWith({ labels: { today: attack.slice(0, 30), now: attack.slice(0, 30), active: attack.slice(0, 30), done: attack.slice(0, 30) } })],
    ];
    for (const [label, doc] of cases) {
      assert.deepEqual(validate(doc).errors.filter((e) => !/characters; the limit/.test(e)), [], label);
      for (const layout of LAYOUT_IDS) {
        for (const theme of THEME_IDS) {
          for (const paper of ['a4', 'web']) assertSafe(renderTimeline(doc, { layout, theme, paper }), `${label}/${layout}/${theme}/${paper}: ${attack}`);
        }
      }
    }
  }
});

test('the lang attribute and colours cannot break out of their quotes', () => {
  const html = renderTimeline({ ...docWith(), lang: 'en" onload="alert(1)' });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
  // Colours are validated as hex; even unvalidated input is escaped.
  assertSafe(renderTimeline(docWith({ item: { colour: '#fff" onload="alert(1)' } })), 'colour');
  assert.ok(validate(docWith({ item: { colour: 'red;}</style><script>' } })).errors.length > 0);
});

test('preview escapes too', () => {
  assertSafe(renderPreview(docWith({ doc: { title: ATTACKS[0], subtitle: ATTACKS[1], footer: ATTACKS[2] }, item: { owner: ATTACKS[3] } })), 'preview');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', ']]>', '<!--', 'مرحبا', 'שלום', '種', '🗓', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261202;
  const CASES = 240;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = docWith({ doc: { title: text(12), subtitle: text(10), footer: text(8) }, item: { title: text(10), owner: text(5), notes: text(30), tag: text(4) }, lane: { label: text(6) } });
    const theme = THEME_IDS[i % THEME_IDS.length];
    const layout = LAYOUT_IDS[i % LAYOUT_IDS.length];
    try {
      assertSafe(renderTimeline(doc, { theme, layout }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
