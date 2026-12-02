// Date maths in UTC. A date is a whole day number: days since 1970-01-01.
// No time zones and no clocks: the same input gives the same day everywhere.
//
// Accepted input (start of the period for a start, last day for an end):
//   2027            a year
//   2027-03         a month
//   2027-03-14      a day
//   2027-W11        an ISO week (Monday to Sunday)
//   2027-W11-3      a day in an ISO week (1 = Monday)
//   2027-Q2         a quarter
//   2027-H1         a half year

const MS_PER_DAY = 86400000;

/** Day number of a calendar date. Month 1 to 12. */
export function dayOf(y, m, d) {
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d);
  return Math.floor(t.getTime() / MS_PER_DAY);
}

/** Calendar date of a day number. */
export function ymd(day) {
  const t = new Date(day * MS_PER_DAY);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

const pad = (n, w = 2) => String(n).padStart(w, '0');

/** ISO 8601 text: 2027-03-14. */
export function isoDate(day) {
  const { y, m, d } = ymd(day);
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

export const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function daysInMonth(y, m) {
  return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

/** ISO weekday: 1 = Monday ... 7 = Sunday. Day 0 (1970-01-01) was a Thursday. */
export function weekday(day) {
  return ((((day + 3) % 7) + 7) % 7) + 1;
}

/** ISO week of a day: the week belongs to the year that holds its Thursday. */
export function isoWeek(day) {
  const thursday = day - weekday(day) + 4;
  const year = ymd(thursday).y;
  return { year, week: Math.floor((thursday - dayOf(year, 1, 1)) / 7) + 1 };
}

/** Monday of ISO week `week` in ISO year `year`. Week 1 holds 4 January. */
export function isoWeekStart(year, week) {
  const jan4 = dayOf(year, 1, 4);
  return jan4 - (weekday(jan4) - 1) + (week - 1) * 7;
}

/** 52 or 53. 28 December is always in the last week. */
export function weeksInYear(year) {
  return isoWeek(dayOf(year, 12, 28)).week;
}

export function quarterOf(day) {
  const { y, m } = ymd(day);
  return { year: y, q: Math.floor((m - 1) / 3) + 1 };
}

const FORMS = [
  [/^(\d{4})$/, 'year'],
  [/^(\d{4})-(\d{2})$/, 'month'],
  [/^(\d{4})-(\d{2})-(\d{2})$/, 'day'],
  [/^(\d{4})-W(\d{2})$/, 'week'],
  [/^(\d{4})-W(\d{2})-([1-7])$/, 'weekday'],
  [/^(\d{4})-Q([1-4])$/, 'quarter'],
  [/^(\d{4})-H([12])$/, 'half'],
];

/**
 * Parse a date text. Returns { start, end, precision } with both ends
 * inclusive day numbers, or null when the text is not a valid date.
 */
export function parsePeriod(text) {
  if (typeof text !== 'string') return null;
  const s = text.trim();
  for (const [re, precision] of FORMS) {
    const m = s.match(re);
    if (!m) continue;
    const y = Number(m[1]);
    if (y < 1000) return null;
    const n = Number(m[2]);
    switch (precision) {
      case 'year':
        return { start: dayOf(y, 1, 1), end: dayOf(y, 12, 31), precision };
      case 'month':
        if (n < 1 || n > 12) return null;
        return { start: dayOf(y, n, 1), end: dayOf(y, n, daysInMonth(y, n)), precision };
      case 'day': {
        const d = Number(m[3]);
        if (n < 1 || n > 12 || d < 1 || d > daysInMonth(y, n)) return null;
        const day = dayOf(y, n, d);
        return { start: day, end: day, precision };
      }
      case 'week': {
        if (n < 1 || n > weeksInYear(y)) return null;
        const mon = isoWeekStart(y, n);
        return { start: mon, end: mon + 6, precision };
      }
      case 'weekday': {
        if (n < 1 || n > weeksInYear(y)) return null;
        const day = isoWeekStart(y, n) + Number(m[3]) - 1;
        return { start: day, end: day, precision: 'day' };
      }
      case 'quarter': {
        const first = (n - 1) * 3 + 1;
        return { start: dayOf(y, first, 1), end: dayOf(y, first + 2, daysInMonth(y, first + 2)), precision };
      }
      case 'half': {
        const first = n === 1 ? 1 : 7;
        return { start: dayOf(y, first, 1), end: dayOf(y, first + 5, daysInMonth(y, first + 5)), precision };
      }
    }
  }
  return null;
}

/** Today as a day number, from the clock. Used only when the document gives no "today". */
export function todayUTC(now = Date.now()) {
  return Math.floor(now / MS_PER_DAY);
}

// ---- Calendar units for axes -------------------------------------------------

export const UNITS = ['day', 'week', 'month', 'quarter', 'year', 'decade'];

/** First day of the unit that holds `day`. */
export function startOf(day, unit) {
  const { y, m } = ymd(day);
  switch (unit) {
    case 'day':
      return day;
    case 'week':
      return day - weekday(day) + 1;
    case 'month':
      return dayOf(y, m, 1);
    case 'quarter':
      return dayOf(y, Math.floor((m - 1) / 3) * 3 + 1, 1);
    case 'year':
      return dayOf(y, 1, 1);
    case 'decade':
      return dayOf(Math.floor(y / 10) * 10, 1, 1);
    default:
      throw new Error(`unknown unit ${unit}`);
  }
}

/** First day of the next unit after the one that starts at or holds `day`. */
export function nextStart(day, unit) {
  const s = startOf(day, unit);
  const { y, m } = ymd(s);
  switch (unit) {
    case 'day':
      return s + 1;
    case 'week':
      return s + 7;
    case 'month':
      return m === 12 ? dayOf(y + 1, 1, 1) : dayOf(y, m + 1, 1);
    case 'quarter':
      return m >= 10 ? dayOf(y + 1, 1, 1) : dayOf(y, m + 3, 1);
    case 'year':
      return dayOf(y + 1, 1, 1);
    case 'decade':
      return dayOf(y + 10, 1, 1);
    default:
      throw new Error(`unknown unit ${unit}`);
  }
}

/** Every unit start in [from, to). The first entry is the unit that holds `from`. */
export function unitStarts(from, to, unit) {
  const out = [];
  for (let d = startOf(from, unit); d < to; d = nextStart(d, unit)) {
    out.push(d);
    if (out.length > 5000) break;
  }
  return out;
}

/** The axis unit (minor) and its group (major) for a span of days. */
export function pickUnits(spanDays) {
  if (spanDays <= 63) return { minor: 'week', major: 'month' };
  if (spanDays <= 640) return { minor: 'month', major: 'year' };
  if (spanDays <= 1600) return { minor: 'quarter', major: 'year' };
  if (spanDays <= 366 * 24) return { minor: 'year', major: 'decade' };
  return { minor: 'decade', major: null };
}

export const MAJOR_OF = { day: 'week', week: 'month', month: 'year', quarter: 'year', year: 'decade', decade: null };
