// Engine tests: validation, the model, every layout, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, ITEM_LIMITS, REQUIRED, LAYOUT_IDS, STATUS_IDS, LABEL_KEYS } from '../skills/timeline-md/scripts/lib/validate.mjs';
import { renderTimeline, renderPreview, PREVIEW_THEMES } from '../skills/timeline-md/scripts/lib/render.mjs';
import { buildModel, DEFAULT_LABELS } from '../skills/timeline-md/scripts/lib/model.mjs';
import { horizonOf } from '../skills/timeline-md/scripts/lib/layouts/board.mjs';
import { placeLabels, packRows } from '../skills/timeline-md/scripts/lib/layouts/strip.mjs';
import { textDir, langDir, esc, fitText, textWidth } from '../skills/timeline-md/scripts/lib/text.mjs';
import { parsePeriod } from '../skills/timeline-md/scripts/lib/dates.mjs';
import { PAPERS, PAPER_IDS } from '../skills/timeline-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/timeline-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = {
  title: 'Plan',
  today: '2027-03-10',
  items: [
    { id: 'a', title: 'Design', start: '2027-01', end: '2027-02' },
    { id: 'b', title: 'Build', start: '2027-03-01', end: '2027-04-30', depends_on: ['a'], status: 'active', progress: 30 },
    { id: 'c', title: 'Ship', date: '2027-05-03', depends_on: ['b'] },
  ],
};
const day = (s) => parsePeriod(s).start;

test('at least five examples, every one valid, one in Portuguese, every layout used', () => {
  assert.ok(examples.length >= 5);
  const layouts = new Set();
  for (const f of examples) {
    const doc = load(f);
    assert.deepEqual(validate(doc).errors, [], f);
    layouts.add(doc.layout || 'gantt');
  }
  assert.ok(examples.some((f) => load(f).lang?.startsWith('pt')), 'a Portuguese example');
  assert.deepEqual([...layouts].sort(), [...LAYOUT_IDS].sort());
});

test('validate: required fields, unknown fields, limits, enums, dates', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  const err = (doc) => validate(doc).errors.join('\n');
  assert.match(err({ items: base.items }), /"title" is required/);
  assert.match(err({ title: 'x' }), /"items" is required/);
  assert.match(err({ title: 'x', items: [] }), /"items" is empty/);
  assert.match(err({ ...base, colour: 'red' }), /unknown field "colour"/);
  assert.match(err({ ...base, title: 'x'.repeat(121) }), /121 characters; the limit is 120/);
  assert.match(err({ ...base, theme: 'neon' }), /"theme" is "neon"/);
  assert.match(err({ ...base, layout: 'pie' }), /"layout" is "pie"/);
  assert.match(err({ ...base, paper: 'a5' }), /"paper" is "a5"/);
  assert.match(err({ ...base, lang: 'english!' }), /"lang"/);
  assert.match(err({ ...base, today: '2027-03' }), /"today" is "2027-03"; use a full date/);
  assert.match(err({ ...base, today: '2027-02-30' }), /not a real date/);
  assert.match(err({ ...base, range: { start: '2027-06', end: '2027-01' } }), /"range.end" is before/);
  assert.match(err({ ...base, range: { start: 'soon' } }), /"range.start" is "soon"/);
  assert.match(err({ ...base, labels: { today: 'Hoje', tomorrow: 'x' } }), /unknown field "tomorrow"/);
  assert.match(err([]), /one JSON object/);
  assert.match(err(null), /one JSON object/);
});

test('validate: items, lanes and dependencies', () => {
  const err = (items, extra = {}) => validate({ title: 'x', items, ...extra }).errors.join('\n');
  assert.match(err([{ title: 'x' }]), /needs a "start".+or a "date"/);
  assert.match(err([{ title: 'x', date: '2027', start: '2027' }]), /has "date" and "start"/);
  assert.match(err([{ title: 'x', start: '2027-02-30' }]), /items\[0\].start is "2027-02-30"/);
  assert.match(err([{ title: 'x', start: '2027-05', end: '2027-04' }]), /end \(2027-04\) is before its start/);
  assert.match(err([{ title: 'x', start: '2027', status: 'late' }]), /status is "late"/);
  assert.match(err([{ title: 'x', start: '2027', progress: 120 }]), /progress must be a number from 0 to 100/);
  assert.match(err([{ title: 'x', start: '2027', colour: 'blue' }]), /colour is "blue"/);
  assert.match(err([{ title: 'x', start: '2027', lane: 'zz' }], { lanes: [{ id: 'a', label: 'A' }] }), /lane "zz" is not in "lanes"/);
  assert.match(err([{ title: 'x', start: '2027' }], { lanes: [{ id: 'a', label: 'A' }, { id: 'a', label: 'B' }] }), /used twice/);
  assert.match(err([{ id: 'a', title: 'x', start: '2027' }, { id: 'a', title: 'y', start: '2027' }]), /"a" is used twice/);
  assert.match(err([{ id: 'a', title: 'x', start: '2027', depends_on: ['nope'] }]), /names "nope"/);
  assert.match(err([{ id: 'a', title: 'x', start: '2027', depends_on: ['a'] }]), /depends on itself/);
  assert.match(err([{ title: 'x', start: '2027', depends_on: [] }]), /^$/);
  assert.match(err([{ title: 'x', start: '2027', depends_on: ['b'] }, { id: 'b', title: 'y', start: '2027' }]), /has "depends_on" but no "id"/);
  const loop = [
    { id: 'a', title: 'A', start: '2027', depends_on: ['c'] },
    { id: 'b', title: 'B', start: '2027', depends_on: ['a'] },
    { id: 'c', title: 'C', start: '2027', depends_on: ['b'] },
  ];
  assert.match(err(loop), /dependencies form a loop: a -> c -> b -> a/);
  const many = Array.from({ length: 45 }, (_, i) => ({ title: `T${i}`, start: '2027' }));
  assert.equal(validate({ title: 'x', items: many }).warnings.length, 1);
  assert.equal(validate({ title: 'x', items: many, paper: 'a3' }).warnings.length, 0);
  assert.equal(validate({ title: 'x', range: { start: '2027-06' }, items: [{ title: 'old', start: '2026' }] }).warnings.length, 1);
});

test('limits count characters, not UTF-16 units', () => {
  const t = (s) => validate({ title: 'x', items: [{ title: s, start: '2027' }] }).errors;
  assert.deepEqual(t('🗓'.repeat(ITEM_LIMITS.title)), []);
  assert.equal(t('🗓'.repeat(ITEM_LIMITS.title + 1)).length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/timeline-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/timeline-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/timeline-md.schema.json to skills/timeline-md/schema.json');
  const schema = JSON.parse(a);
  const P = schema.properties;
  assert.deepEqual(P.theme.enum, THEME_IDS);
  assert.deepEqual(P.paper.enum, PAPER_IDS);
  assert.deepEqual(P.layout.enum, LAYOUT_IDS);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(P.items.items.properties.status.enum, STATUS_IDS);
  assert.deepEqual(Object.keys(P.labels.properties), LABEL_KEYS);
  assert.deepEqual(Object.keys(DEFAULT_LABELS).sort(), [...LABEL_KEYS].sort());
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(P[k].maxLength, max, k);
  for (const [k, max] of Object.entries(ITEM_LIMITS)) assert.equal(P.items.items.properties[k].maxLength, max, `items.${k}`);
  const re = new RegExp(schema.$defs.date.pattern);
  for (const s of ['2027', '2027-03', '2027-03-14', '2027-W11', '2027-W11-3', '2027-Q2', '2027-H1']) {
    assert.ok(re.test(s) && parsePeriod(s), s);
  }
});

test('model: milestones, spans, slots, today and the visible range', () => {
  const m = buildModel(base);
  const [a, b, c] = m.items;
  assert.equal(a.s, day('2027-01-01'));
  assert.equal(a.eIncl, day('2027-02-28'));
  assert.equal(a.e, day('2027-03-01'));
  assert.equal(c.milestone, true);
  assert.equal(c.s, c.eIncl);
  assert.equal(b.progress, 30);
  assert.equal(m.today, day('2027-03-10'));
  assert.equal(m.range.s, day('2027-01-01'));
  assert.equal(m.range.e, day('2027-06-01'), 'rounded out to the month after the last item');
  assert.deepEqual(m.units, { minor: 'month', major: 'year' });
  assert.equal(buildModel(base, { today: day('2027-04-01') }).today, day('2027-04-01'));
  const ranged = buildModel({ ...base, range: { start: '2026-12', end: '2027-Q2' } });
  assert.equal(ranged.range.s, day('2026-12-01'));
  assert.equal(ranged.range.e, day('2027-07-01'));
  const weekly = buildModel({ ...base, scale: 'week' });
  assert.equal(weekly.units.minor, 'week');
  const tags = buildModel({ title: 'x', items: [{ title: 'a', start: '2027', tag: 'x' }, { title: 'b', start: '2027', tag: 'y' }, { title: 'c', start: '2027', tag: 'x' }] });
  assert.deepEqual(tags.items.map((i) => i.slot), [0, 1, 0]);
  assert.equal(buildModel({ title: 'x', items: [{ title: 'a', date: '2027-05-05' }] }).range.e > day('2027-05-05'), true);
});

test('board: horizon from the field, else from the dates', () => {
  const today = day('2027-03-10');
  const it = (o) => ({ s: day('2027-01-01'), e: day('2027-12-31'), status: null, horizon: null, ...o });
  assert.equal(horizonOf(it({ horizon: 'later' }), today), 'later');
  assert.equal(horizonOf(it({ status: 'done' }), today), null);
  assert.equal(horizonOf(it({}), today), 'now');
  assert.equal(horizonOf(it({ s: day('2027-04-01') }), today), 'next');
  assert.equal(horizonOf(it({ s: day('2027-09-01') }), today), 'later');
  assert.equal(horizonOf(it({ s: day('2027-09-01'), status: 'active' }), today), 'now');
});

test('strip: phases pack into rows; labels never overlap on a level', () => {
  assert.deepEqual(packRows([{ x0: 0, x1: 10 }, { x0: 5, x1: 12 }, { x0: 10, x1: 20 }, { x0: 11, x1: 30 }]), [0, 1, 0, 2]);
  const labels = Array.from({ length: 30 }, (_, i) => ({ x: 20 + i * 25, w: 90 + (i % 4) * 30 }));
  const placed = placeLabels(labels, { minX: 0, maxX: 800, gap: 6 });
  for (let i = 0; i < placed.length; i++) {
    assert.ok(placed[i].x0 >= 0 && placed[i].x1 <= 800 + 1e-9, `label ${i} inside`);
    for (let j = 0; j < i; j++) {
      const [p, q] = [placed[i], placed[j]];
      if (p.side === q.side && p.level === q.level) assert.ok(p.x1 + 6 <= q.x0 || p.x0 >= q.x1 + 6, `labels ${i} and ${j} overlap`);
    }
  }
});

test('render: every layout x theme x paper gives one page with the right size', () => {
  for (const layout of LAYOUT_IDS) {
    for (const theme of THEME_IDS) {
      for (const paper of PAPER_IDS) {
        const html = renderTimeline(base, { theme, paper, layout });
        const p = PAPERS[paper];
        assert.equal((html.match(/<article class="sheet/g) || []).length, 1);
        assert.match(html, new RegExp(`class="sheet[^"]*theme-${theme} layout-${layout}"`));
        if (p.w) assert.match(html, new RegExp(`@page\\{size:${p.w}mm ${p.h}mm;margin:0\\}`));
        else assert.match(html, /class="sheet sheet-web/);
        assert.match(html, /data-fit="pending"/);
        assert.match(html, /<title>Plan<\/title>/);
        assert.doesNotMatch(html, /NaN|undefined|Infinity/, `${layout}/${theme}/${paper}`);
      }
    }
  }
});

test('render: layout content', () => {
  const g = renderTimeline(base, { layout: 'gantt' });
  assert.match(g, /<svg class="chart chart-gantt"/);
  assert.equal((g.match(/marker-end=/g) || []).length, 2, 'two arrows');
  assert.match(g, /class="t-today"/);
  assert.match(g, /Today · Mar 10, 2027/);
  assert.match(g, /class="t-ms /);
  assert.doesNotMatch(renderTimeline({ ...base, today: '2030-01-01' }), /class="t-today"/, 'no today line out of range');
  const s = renderTimeline(base, { layout: 'strip' });
  assert.match(s, /chart-strip/);
  assert.match(s, /class="t-flag-title">Ship</);
  const h = renderTimeline(base, { layout: 'history' });
  assert.equal((h.match(/<li class="ev /g) || []).length, 3);
  const b = renderTimeline(base, { layout: 'board' });
  assert.match(b, /col-now[\s\S]*Build[\s\S]*col-next[\s\S]*Ship/);
  const pt = renderTimeline({ ...base, lang: 'pt-PT', labels: { today: 'Hoje', now: 'Agora' } }, { layout: 'board' });
  assert.match(pt, /Agora/);
  assert.match(pt, /Hoje · 10 mar\.? 2027/);
});

test('render: options override the document; unknown ids throw; web fonts optional', () => {
  assert.match(renderTimeline({ ...base, theme: 'navy' }), /theme-navy/);
  assert.match(renderTimeline({ ...base, theme: 'navy' }, { theme: 'museum' }), /class="sheet theme-museum/);
  assert.throws(() => renderTimeline(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderTimeline(base, { paper: 'a5' }), /unknown paper/);
  assert.throws(() => renderTimeline(base, { layout: 'pie' }), /unknown layout/);
  assert.doesNotMatch(renderTimeline(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderTimeline(base), /fonts\.googleapis/);
});

test('preview: three themes picked for the layout, or the ones asked for', () => {
  const html = renderPreview(base);
  assert.equal((html.match(/<figure class="preview">/g) || []).length, 3);
  for (const id of PREVIEW_THEMES.gantt) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.match(renderPreview(base, { layout: 'history' }), /museum <span>/);
  assert.equal((renderPreview(base, { themes: THEME_IDS }).match(/<figure/g) || []).length, 5);
  assert.doesNotMatch(renderPreview(base, { paper: 'web' }), /class="sheet sheet-web/, 'previews use a page size');
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('he-IL'), 'rtl');
  assert.equal(langDir('pt-PT'), 'ltr');
  const doc = {
    title: 'خطة الإطلاق',
    lang: 'ar',
    today: '2027-03-10',
    lanes: [{ id: 'x', label: 'المنتج' }],
    items: [
      { id: 'a', title: 'التصميم', lane: 'x', start: '2027-01', end: '2027-02', owner: 'سارة' },
      { id: 'b', title: 'الإطلاق', lane: 'x', date: '2027-04-01', depends_on: ['a'] },
    ],
  };
  assert.deepEqual(validate(doc).errors, []);
  for (const layout of LAYOUT_IDS) {
    const html = renderTimeline(doc, { layout });
    assert.match(html, /<html lang="ar" dir="rtl"/);
    assert.match(html, /<h1 class="hd-title" dir="auto">خطة الإطلاق<\/h1>/);
  }
  assert.match(renderTimeline(doc, { layout: 'gantt', theme: 'startup' }), /direction="rtl"[^>]*>التصميم</);
  const cjk = renderTimeline({ title: '新製品の発売計画', lang: 'ja', items: [{ title: '設計レビュー', start: '2027-01', end: '2027-03' }] });
  assert.match(cjk, /設計レビュー/);
  const ru = renderTimeline({ title: 'План запуска', lang: 'ru', items: [{ title: 'Проектирование', start: '2027-01', end: '2027-03' }] }, { layout: 'history' });
  assert.match(ru, /Проектирование/);
});

test('text width: wide characters count wider; fitText adds an ellipsis', () => {
  assert.ok(textWidth('設計', 10) > textWidth('ab', 10));
  assert.equal(fitText('short', 10, 1000), 'short');
  const cut = fitText('a very long title that will not fit', 10, 60);
  assert.ok(cut.endsWith('…') && textWidth(cut, 10) <= 60);
});

test('every theme has an id, label, mood, fonts, chart settings and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  const fonts = new Set();
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length >= 2, `${id}: a type pairing`);
    assert.ok(['column', 'bar', 'above'].includes(t.chart.labelMode), `${id}: label mode`);
    fonts.add(t.fonts.join('|'));
    assert.doesNotMatch(t.fonts.join(), /^Inter[:+]/, `${id}: no Inter`);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
  assert.equal(fonts.size, 5, 'each theme has its own type pairing');
});
