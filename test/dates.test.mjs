// Date maths in UTC: parsing, leap years, ISO weeks, quarters, axis units.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dayOf, ymd, isoDate, isLeap, daysInMonth, weekday, isoWeek, isoWeekStart, weeksInYear, quarterOf,
  parsePeriod, startOf, nextStart, unitStarts, pickUnits,
} from '../skills/timeline-md/scripts/lib/dates.mjs';
import { formatter } from '../skills/timeline-md/scripts/lib/model.mjs';

const d = (s) => parsePeriod(s).start;

test('day numbers round-trip, from 1000 to 9999', () => {
  assert.equal(dayOf(1970, 1, 1), 0);
  assert.equal(isoDate(0), '1970-01-01');
  for (const s of ['1000-01-01', '1899-12-31', '2000-02-29', '2024-02-29', '2027-12-31', '9999-12-31']) {
    assert.equal(isoDate(parsePeriod(s).start), s);
  }
  for (let day = dayOf(1999, 12, 1); day < dayOf(2001, 3, 1); day++) {
    const { y, m, d: dd } = ymd(day);
    assert.equal(dayOf(y, m, dd), day);
  }
});

test('leap years', () => {
  assert.equal(isLeap(2024), true);
  assert.equal(isLeap(2000), true);
  assert.equal(isLeap(1900), false);
  assert.equal(isLeap(2027), false);
  assert.equal(daysInMonth(2028, 2), 29);
  assert.equal(daysInMonth(2100, 2), 28);
  assert.equal(parsePeriod('2027-02-29'), null);
  assert.equal(parsePeriod('2028-02-29').start, dayOf(2028, 2, 29));
  assert.equal(parsePeriod('2028-02').end, dayOf(2028, 2, 29));
  assert.equal(parsePeriod('2028').end - parsePeriod('2028').start + 1, 366);
  assert.equal(parsePeriod('2027').end - parsePeriod('2027').start + 1, 365);
});

test('weekday and ISO weeks, including weeks that cross a year end', () => {
  assert.equal(weekday(d('1970-01-01')), 4);
  assert.equal(weekday(d('2027-03-15')), 1);
  assert.equal(weekday(d('2027-03-21')), 7);
  // 2026 has 53 weeks; 1 Jan 2027 is a Friday in week 53 of 2026.
  assert.equal(weeksInYear(2026), 53);
  assert.equal(weeksInYear(2027), 52);
  assert.equal(weeksInYear(2020), 53);
  assert.deepEqual(isoWeek(d('2027-01-01')), { year: 2026, week: 53 });
  assert.deepEqual(isoWeek(d('2027-01-04')), { year: 2027, week: 1 });
  // 29 Dec 2025 (a Monday) is week 1 of 2026.
  assert.deepEqual(isoWeek(d('2025-12-29')), { year: 2026, week: 1 });
  assert.deepEqual(isoWeek(d('2024-12-30')), { year: 2025, week: 1 });
  assert.equal(isoDate(isoWeekStart(2026, 1)), '2025-12-29');
  assert.equal(isoDate(isoWeekStart(2026, 53)), '2026-12-28');
  const w = parsePeriod('2026-W53');
  assert.equal(isoDate(w.start), '2026-12-28');
  assert.equal(isoDate(w.end), '2027-01-03');
  assert.equal(parsePeriod('2027-W53'), null);
  assert.equal(isoDate(parsePeriod('2027-W11-3').start), '2027-03-17');
  // Every Monday over ten years starts a week whose Thursday names the year.
  for (let day = isoWeekStart(2020, 1); day < dayOf(2031, 1, 1); day += 7) {
    const { year, week } = isoWeek(day);
    assert.equal(isoWeekStart(year, week), day);
    assert.ok(week >= 1 && week <= weeksInYear(year));
  }
});

test('quarters and halves', () => {
  assert.deepEqual(quarterOf(d('2027-03-31')), { year: 2027, q: 1 });
  assert.deepEqual(quarterOf(d('2027-04-01')), { year: 2027, q: 2 });
  const q4 = parsePeriod('2027-Q4');
  assert.equal(isoDate(q4.start), '2027-10-01');
  assert.equal(isoDate(q4.end), '2027-12-31');
  const q1 = parsePeriod('2028-Q1');
  assert.equal(isoDate(q1.end), '2028-03-31');
  assert.equal(q1.end - q1.start + 1, 91, 'Q1 of a leap year has 91 days');
  assert.equal(isoDate(parsePeriod('2027-H2').start), '2027-07-01');
  assert.equal(isoDate(parsePeriod('2027-H1').end), '2027-06-30');
});

test('parsePeriod rejects bad text', () => {
  for (const bad of ['', '27', '2027-13', '2027-00-10', '2027-04-31', '2027-Q5', '2027-W00', '2027-W11-8', '999-01-01', '2027/03/01', ' 2027-03-01x', null, 2027]) {
    assert.equal(parsePeriod(bad), null, String(bad));
  }
  assert.equal(parsePeriod(' 2027-03 ').precision, 'month');
});

test('axis units: start, next and lists across year ends', () => {
  const day = d('2027-12-30');
  assert.equal(isoDate(startOf(day, 'week')), '2027-12-27');
  assert.equal(isoDate(nextStart(day, 'week')), '2028-01-03');
  assert.equal(isoDate(startOf(day, 'quarter')), '2027-10-01');
  assert.equal(isoDate(nextStart(day, 'quarter')), '2028-01-01');
  assert.equal(isoDate(nextStart(d('2027-01-31'), 'month')), '2027-02-01');
  assert.equal(isoDate(nextStart(d('2027-12-31'), 'month')), '2028-01-01');
  assert.equal(isoDate(startOf(d('1994-05-05'), 'decade')), '1990-01-01');
  const months = unitStarts(d('2027-11-15'), d('2028-03-01'), 'month').map(isoDate);
  assert.deepEqual(months, ['2027-11-01', '2027-12-01', '2028-01-01', '2028-02-01']);
  assert.deepEqual(pickUnits(40), { minor: 'week', major: 'month' });
  assert.deepEqual(pickUnits(180), { minor: 'month', major: 'year' });
  assert.deepEqual(pickUnits(1400), { minor: 'quarter', major: 'year' });
  assert.deepEqual(pickUnits(365 * 15), { minor: 'year', major: 'decade' });
  assert.equal(pickUnits(365 * 60).major, null);
});

test('formatting: points, spans and ticks in UTC', () => {
  const f = formatter('en-GB');
  assert.equal(f.point(d('2027-03-14')), '14 Mar 2027');
  assert.equal(f.point(d('2027-03'), 'month'), 'Mar 2027');
  assert.equal(f.point(d('2027-Q3'), 'quarter'), 'Q3 2027');
  assert.equal(f.point(d('2027-W01'), 'week'), 'W01 2027');
  assert.equal(f.point(d('2026-W53'), 'week'), 'W53 2026');
  assert.match(f.span(d('1994'), parsePeriod('2001').end, 'year', 'year'), /^1994\s?–\s?2001$/);
  assert.match(f.span(d('2027-12-28'), d('2028-01-09')), /28 Dec 2027.+9 Jan 2028/);
  assert.equal(f.tick(d('2027-03-01'), 'month'), 'Mar');
  assert.equal(f.tick(d('2027-04-01'), 'quarter'), 'Q2');
  assert.equal(f.tick(d('1990-01-01'), 'decade'), '1990s');
  const pt = formatter('pt-PT');
  assert.match(pt.point(d('2027-07-02')), /^2 jul\.? 2027$/);
  assert.match(pt.tick(d('2027-04-01'), 'month'), /^abr/);
});
