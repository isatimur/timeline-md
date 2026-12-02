// Dependency arrows for the Gantt layout. Simple, deterministic routing.
// An arrow leaves the first bar from its edge facing the target row, near
// the bar's end (so it never runs through the label beside the bar), and
// enters the second bar from the left, at its middle.
//
// 1. Straight drop: when the exit point is left of the target start and the
//    rows between are free at that x, go down, then right into the target.
// 2. Elbow: else drop into the gutter under the source row, run along it to
//    a free channel left of the target, then down and right into the target.
// 3. Detour: when the target starts before the exit point, run along the
//    gutter to a free channel, down to the gutter beside the target row, back
//    to just before the target and into it.
//
// Gutters hold no bars, channels are tested against every bar in the rows
// between, and each row holds one item, so arrows never cross a bar.

const r1 = (n) => Math.round(n * 10) / 10;

/**
 * Route one arrow. `rows[i]` is { top, bottom } for visual row i.
 * `bars` lists every bar as { row, x0, x1, top?, bottom?, y?, cx? }; `src`
 * and `dst` are bars. Returns the polyline points, from `src` to the start of `dst`.
 */
export function routePoints(src, dst, rows, bars, { gap = 8, pad = 4, minX = 0, maxX = 1000 } = {}) {
  const mid = (row) => (rows[row].top + rows[row].bottom) / 2;
  const down = dst.row >= src.row;
  const sy = src.y ?? mid(src.row);
  const sTop = src.top ?? sy;
  const sBottom = src.bottom ?? sy;
  // Exit near the end of the bar (the centre of a milestone), on the side that faces the target.
  const ex = src.cx ?? src.x1 - Math.min(gap * 0.8, Math.max(0, (src.x1 - src.x0) / 2));
  const ey = down ? sBottom : sTop;
  const x2 = dst.x0;
  const y2 = dst.y ?? mid(dst.row);
  const lo = Math.min(src.row, dst.row);
  const hi = Math.max(src.row, dst.row);
  const between = (b) => b.row > lo && b.row < hi;
  const blockedBetween = bars.filter(between).map((b) => [b.x0 - pad, b.x1 + pad]);
  const free = (x, list = blockedBetween) => x >= minX && x <= maxX && !list.some(([a, b]) => x >= a && x <= b);
  const edges = blockedBetween.flatMap(([a, b]) => [a - 0.5, b + 0.5]);
  const xb = x2 - gap;
  const ygA = down ? rows[src.row].bottom : rows[src.row].top;
  const ygB = down ? rows[dst.row].top : rows[dst.row].bottom;

  if (src.row === dst.row) return [[src.x1, sy], [x2, y2]];

  // 1. Straight drop.
  if (ex <= xb && free(ex)) return [[ex, ey], [ex, y2], [x2, y2]];

  // 2. Elbow through the gutter under the source row.
  if (ex <= xb) {
    const inRange = [xb, ...edges.filter((x) => x > ex && x < xb)].sort((p, q) => q - p);
    const xv = inRange.find((x) => free(x));
    if (xv !== undefined) return [[ex, ey], [ex, ygA], [xv, ygA], [xv, y2], [x2, y2]];
  }

  // 3. Detour.
  if (Math.abs(dst.row - src.row) <= 1 || ygA === ygB) {
    return [[ex, ey], [ex, ygA], [xb, ygA], [xb, y2], [x2, y2]];
  }
  const target = Math.min(ex, xb);
  const candidates = [xb, target, ...edges, minX, maxX].sort((p, q) => Math.abs(p - target) - Math.abs(q - target) || p - q);
  const xv = candidates.find((x) => free(x)) ?? maxX;
  return [[ex, ey], [ex, ygA], [xv, ygA], [xv, ygB], [xb, ygB], [xb, y2], [x2, y2]];
}

/** Drop repeated and collinear points. */
export function simplify(points) {
  const out = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (last && Math.abs(last[0] - p[0]) < 0.01 && Math.abs(last[1] - p[1]) < 0.01) continue;
    out.push(p);
    while (out.length >= 3) {
      const [a, b, c] = out.slice(-3);
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cross) > 0.01) break;
      out.splice(out.length - 2, 1);
    }
  }
  return out;
}

/** An SVG path through the points with rounded corners of radius `radius`. */
export function pathData(points, radius = 4) {
  const pts = simplify(points);
  if (pts.length < 2) return '';
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [cx, cy] = pts[i];
    const [nx, ny] = pts[i + 1];
    const lin = Math.hypot(cx - px, cy - py);
    const lout = Math.hypot(nx - cx, ny - cy);
    const r = Math.min(radius, lin / 2, lout / 2);
    if (r < 0.5) {
      d += ` L${r1(cx)} ${r1(cy)}`;
      continue;
    }
    const ax = cx - ((cx - px) / lin) * r;
    const ay = cy - ((cy - py) / lin) * r;
    const bx = cx + ((nx - cx) / lout) * r;
    const by = cy + ((ny - cy) / lout) * r;
    d += ` L${r1(ax)} ${r1(ay)} Q${r1(cx)} ${r1(cy)} ${r1(bx)} ${r1(by)}`;
  }
  const last = pts[pts.length - 1];
  return d + ` L${r1(last[0])} ${r1(last[1])}`;
}
