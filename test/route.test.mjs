// Dependency routing: every path is finite, starts at the source, ends at the
// target, and no segment crosses a bar in the rows it passes through.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routePoints, pathData, simplify } from '../skills/timeline-md/scripts/lib/route.mjs';
import { renderTimeline } from '../skills/timeline-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/timeline-md/scripts/themes/index.mjs';

const ROW = 30;
const rowsOf = (n) => Array.from({ length: n }, (_, i) => ({ top: i * ROW, bottom: (i + 1) * ROW }));
const bar = (row, x0, x1) => ({ row, x0, x1, y: row * ROW + ROW / 2, top: row * ROW + 8, bottom: row * ROW + 22 });

/** True when the segment a-b passes through the inside of bar b (shrunk by 0.5 so touching edges is fine). */
function hits(a, c, b) {
  const [x0, x1] = [Math.min(a[0], c[0]), Math.max(a[0], c[0])];
  const [y0, y1] = [Math.min(a[1], c[1]), Math.max(a[1], c[1])];
  return x1 > b.x0 + 0.5 && x0 < b.x1 - 0.5 && y1 > b.top + 0.5 && y0 < b.bottom - 0.5;
}

function assertClean(pts, src, dst, bars, label) {
  for (const [x, y] of pts) assert.ok(Number.isFinite(x) && Number.isFinite(y), `${label}: finite point`);
  const last = pts[pts.length - 1];
  assert.deepEqual(last, [dst.x0, dst.y], `${label}: ends at the start of the target`);
  const prev = pts[pts.length - 2];
  assert.ok(prev[1] === last[1] && prev[0] < last[0], `${label}: enters the target from the left`);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const c = pts[i];
    assert.ok(a[0] === c[0] || a[1] === c[1], `${label}: segments are horizontal or vertical`);
    for (const b of bars) {
      if (b === dst && i === pts.length - 1) continue;
      assert.ok(!hits(a, c, b), `${label}: segment ${JSON.stringify([a, c])} crosses bar ${JSON.stringify([b.row, b.x0, b.x1])}`);
    }
  }
}

test('a straight drop when the target starts after the source ends', () => {
  const src = bar(0, 100, 200);
  const dst = bar(1, 260, 320);
  const pts = routePoints(src, dst, rowsOf(2), [src, dst], { gap: 8 });
  assert.equal(pts.length, 3);
  assertClean(pts, src, dst, [src, dst], 'drop');
});

test('a bar in the way moves the channel; a target that starts earlier gets a detour', () => {
  const src = bar(0, 100, 200);
  const wall = bar(1, 150, 400);
  const dst = bar(2, 420, 500);
  const bars = [src, wall, dst];
  assertClean(routePoints(src, dst, rowsOf(3), bars, { gap: 8, maxX: 1000 }), src, dst, bars, 'around');
  const early = bar(2, 60, 140);
  const bars2 = [src, wall, early];
  assertClean(routePoints(src, early, rowsOf(3), bars2, { gap: 8, maxX: 1000 }), src, early, bars2, 'detour');
  const adj = bar(1, 50, 90);
  assertClean(routePoints(src, adj, rowsOf(2), [src, adj], { gap: 8 }), src, adj, [src, adj], 'adjacent detour');
});

test('upward links work too', () => {
  const src = bar(3, 100, 200);
  const dst = bar(0, 260, 300);
  const mid = bar(1, 180, 280);
  const bars = [src, dst, mid, bar(2, 0, 40)];
  assertClean(routePoints(src, dst, rowsOf(4), bars, { gap: 8, maxX: 1000 }), src, dst, bars, 'up');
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

test('property: random charts route without NaN and without crossing bars', () => {
  const SEED = 20270310;
  const r = rng(SEED);
  for (let c = 0; c < 400; c++) {
    const n = 2 + Math.floor(r() * 12);
    const rows = rowsOf(n);
    const bars = rows.map((_, i) => {
      const x0 = 20 + r() * 700;
      return bar(i, x0, x0 + 4 + r() * 250);
    });
    const a = Math.floor(r() * n);
    let b = Math.floor(r() * n);
    if (b === a) b = (a + 1) % n;
    const pts = routePoints(bars[a], bars[b], rows, bars, { gap: 8, pad: 3, minX: 10, maxX: 1190 });
    assertClean(pts, bars[a], bars[b], bars, `seed ${SEED} case ${c}`);
    assert.doesNotMatch(pathData(pts, 5), /NaN|Infinity/);
  }
});

test('simplify drops repeats and straight-through points; pathData rounds corners', () => {
  assert.deepEqual(simplify([[0, 0], [0, 0], [5, 0], [10, 0], [10, 10]]), [[0, 0], [10, 0], [10, 10]]);
  assert.equal(pathData([[0, 0], [10, 0], [10, 10]], 4), 'M0 0 L6 0 Q10 0 10 4 L10 10');
  assert.equal(pathData([[0, 0]]), '');
});

test('every rendered Gantt path is free of NaN, in every theme', () => {
  const items = [];
  for (let i = 0; i < 24; i++) {
    const m = 1 + (i % 12);
    items.push({ id: `t${i}`, title: `Task ${i}`, lane: i % 3 ? 'a' : 'b', start: `2027-${String(m).padStart(2, '0')}`, ...(i % 5 === 4 ? {} : { end: `2027-${String(Math.min(12, m + 1)).padStart(2, '0')}` }), depends_on: i ? [`t${(i * 7) % i}`] : [] });
  }
  items.push({ id: 'ms', title: 'Gate', date: '2027-06-15', lane: 'a', depends_on: ['t3', 't9'] });
  const doc = { title: 'Routing', lanes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], items, today: '2027-05-01' };
  for (const theme of THEME_IDS) {
    for (const paper of ['a4', 'slide', 'web']) {
      const html = renderTimeline(doc, { theme, paper });
      const paths = [...html.matchAll(/class="t-dep"/g)];
      assert.ok(paths.length >= 20, `${theme}/${paper}: draws the arrows`);
      assert.doesNotMatch(html, /NaN|Infinity|undefined/, `${theme}/${paper}`);
    }
  }
});
