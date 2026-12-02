// Turn a valid document into a model the layouts can draw: day numbers,
// lanes in order, colour slots, the visible range, axis units and labels.

import { parsePeriod, todayUTC, pickUnits, MAJOR_OF, startOf, nextStart, unitStarts, ymd, isoWeek, quarterOf } from './dates.mjs';

export const PALETTE_SIZE = 8;
export const DEFAULT_LABELS = {
  today: 'Today',
  now: 'Now',
  next: 'Next',
  later: 'Later',
  milestone: 'Milestone',
  dependency: 'Depends on',
  progress: 'Progress',
  planned: 'Planned',
  active: 'In progress',
  done: 'Done',
  'at-risk': 'At risk',
  blocked: 'Blocked',
};

/** A locale Intl accepts. Falls back to English. */
export function safeLocale(lang) {
  try {
    return Intl.getCanonicalLocales(lang || 'en')[0] && new Intl.DateTimeFormat(lang).resolvedOptions().locale;
  } catch {
    return 'en';
  }
}

const toDate = (day) => new Date(day * 86400000);

export function formatter(locale) {
  const cache = new Map();
  const fmt = (opts) => {
    const key = JSON.stringify(opts);
    if (!cache.has(key)) cache.set(key, new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...opts }));
    return cache.get(key);
  };
  const OPTS = {
    day: { day: 'numeric', month: 'short', year: 'numeric' },
    month: { month: 'short', year: 'numeric' },
    year: { year: 'numeric' },
  };
  // Some locales print short dates as digits only (pt-PT: 2/07/2027). A wall
  // chart reads better with month names, so those get "2 jul. 2027" instead.
  const LETTER = /\p{L}/u;
  const mon = (day) => fmt({ month: 'short' }).format(toDate(day));
  const numericDays = !LETTER.test(fmt(OPTS.day).format(toDate(0)));
  const numericMonths = !LETTER.test(fmt(OPTS.month).format(toDate(0)));
  const manual = (day, precision) => {
    const { y, d } = ymd(day);
    return precision === 'month' ? `${mon(day)} ${y}` : `${d} ${mon(day)} ${y}`;
  };
  const point = (day, precision = 'day') => {
    const { y } = ymd(day);
    if (precision === 'quarter') return `Q${quarterOf(day).q} ${y}`;
    if (precision === 'half') return `H${ymd(day).m <= 6 ? 1 : 2} ${y}`;
    if (precision === 'week') {
      const w = isoWeek(day);
      return `W${String(w.week).padStart(2, '0')} ${w.year}`;
    }
    if ((precision === 'day' && numericDays) || (precision === 'month' && numericMonths)) return manual(day, precision);
    return fmt(OPTS[precision] || OPTS.day).format(toDate(day));
  };
  const rank = { day: 0, week: 1, month: 2, quarter: 3, half: 3, year: 4 };
  const span = (s, eIncl, ps = 'day', pe = ps) => {
    if (eIncl <= s) return point(s, ps);
    const cal = ['day', 'month', 'year'];
    if (cal.includes(ps) && cal.includes(pe)) {
      const finer = rank[ps] <= rank[pe] ? ps : pe;
      if ((finer === 'day' && numericDays) || (finer === 'month' && numericMonths)) {
        const a = ymd(s);
        const b = ymd(eIncl);
        if (a.y !== b.y) return `${manual(s, finer)} – ${manual(eIncl, finer)}`;
        return finer === 'month' ? `${mon(s)} – ${mon(eIncl)} ${a.y}` : `${a.d} ${mon(s)} – ${b.d} ${mon(eIncl)} ${a.y}`;
      }
      const f = fmt(OPTS[finer]);
      return f.formatRange ? f.formatRange(toDate(s), toDate(eIncl)) : `${f.format(toDate(s))} – ${f.format(toDate(eIncl))}`;
    }
    return `${point(s, ps)} – ${point(eIncl, pe)}`;
  };
  const tick = (day, unit, style = 'short') => {
    const { y } = ymd(day);
    switch (unit) {
      case 'day':
        return String(ymd(day).d);
      case 'week':
        return `W${String(isoWeek(day).week).padStart(2, '0')}`;
      case 'month':
        return fmt({ month: style === 'narrow' ? 'narrow' : 'short' }).format(toDate(day)).replace(/\.$/, '');
      case 'quarter':
        return `Q${quarterOf(day).q}`;
      case 'year':
        return style === 'narrow' ? `’${String(y).slice(2)}` : String(y);
      case 'decade':
        return `${y}s`;
      default:
        return '';
    }
  };
  return { point, span, tick };
}

/** The model every layout reads. `opts.today` (a day number) overrides the document. */
export function buildModel(doc, opts = {}) {
  const locale = safeLocale(doc.lang);
  const f = formatter(locale);
  const labels = { ...DEFAULT_LABELS, ...(doc.labels || {}) };

  const lanes = (Array.isArray(doc.lanes) ? doc.lanes : []).map((l, i) => ({
    id: l.id,
    label: l.label,
    colour: l.colour,
    slot: i % PALETTE_SIZE,
    index: i,
  }));
  const laneById = new Map(lanes.map((l) => [l.id, l]));
  const tagSlots = new Map();

  const items = doc.items.map((it, i) => {
    const p = parsePeriod(it.date ?? it.start);
    const q = it.end !== undefined ? parsePeriod(it.end) : null;
    const milestone = it.date !== undefined || it.milestone === true;
    const s = p.start;
    const eIncl = milestone ? s : q ? q.end : p.end;
    let lane = it.lane !== undefined ? laneById.get(it.lane) : undefined;
    if (it.lane !== undefined && !lane) {
      lane = { id: it.lane, label: it.lane, slot: lanes.length % PALETTE_SIZE, index: lanes.length };
      lanes.push(lane);
      laneById.set(lane.id, lane);
    }
    let slot = lane ? lane.slot : 0;
    if (!lanes.length && it.tag) {
      if (!tagSlots.has(it.tag)) tagSlots.set(it.tag, tagSlots.size % PALETTE_SIZE);
      slot = tagSlots.get(it.tag);
    }
    return {
      index: i,
      key: it.id ?? `item-${i}`,
      id: it.id,
      title: it.title,
      lane: lane ? lane.id : null,
      laneIndex: lane ? lane.index : -1,
      s,
      e: eIncl + 1,
      eIncl,
      milestone,
      precision: p.precision,
      endPrecision: milestone ? p.precision : (q || p).precision,
      status: it.status || null,
      owner: it.owner || '',
      progress: typeof it.progress === 'number' ? it.progress : null,
      deps: Array.isArray(it.depends_on) ? it.depends_on : [],
      tag: it.tag || '',
      colour: it.colour || (lane && lane.colour) || null,
      slot,
      notes: it.notes || '',
      horizon: it.horizon || null,
      when: milestone ? f.point(s, p.precision) : f.span(s, eIncl, p.precision, (q || p).precision),
    };
  });

  const today = Number.isFinite(opts.today) ? opts.today : doc.today ? parsePeriod(doc.today).start : todayUTC();

  // The visible range: given, or every item rounded out to whole axis units.
  let rs;
  let re;
  if (doc.range?.start) rs = parsePeriod(doc.range.start).start;
  if (doc.range?.end) re = parsePeriod(doc.range.end).end + 1;
  const minS = Math.min(...items.map((x) => x.s));
  const maxE = Math.max(...items.map((x) => x.e));
  let lo = rs ?? minS;
  let hi = re ?? maxE;
  if (hi - lo < 14) {
    lo -= 7;
    hi += 7;
  }
  let units = pickUnits(hi - lo);
  if (doc.scale && doc.scale !== 'auto') {
    const minor = doc.scale;
    if (unitStarts(lo, hi, minor).length <= 160) units = { minor, major: MAJOR_OF[minor] };
  }
  if (rs === undefined) lo = startOf(lo, units.minor);
  if (re === undefined) hi = hi === startOf(hi, units.minor) ? hi : nextStart(hi, units.minor);

  return { doc, locale, f, labels, lanes, items, today, range: { s: lo, e: hi }, units, dir: null };
}
