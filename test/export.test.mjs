// CSV and iCalendar exports.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toCsv, toIcs, csvCell, icsText, foldLine } from '../skills/timeline-md/scripts/lib/export.mjs';

const doc = {
  title: 'Launch, phase 1; "beta"',
  today: '2027-03-10',
  lanes: [{ id: 'p', label: 'Product' }],
  items: [
    { id: 'a', title: 'Build', lane: 'p', start: '2027-Q1', end: '2027-02', owner: 'Ada', status: 'active', progress: 40 },
    { id: 'b', title: 'Gate, final', lane: 'p', date: '2027-02-28', depends_on: ['a'], notes: 'Line one\nLine two; with, commas' },
    { title: '=HYPERLINK("x")', start: '2027-12-30', end: '2028-01-02' },
  ],
};

test('csv: one row per item with resolved ISO dates', () => {
  const csv = toCsv(doc);
  const lines = csv.trimEnd().split('\r\n');
  assert.equal(lines[0], 'id,title,lane,start,end,milestone,status,owner,progress,depends_on,tag,notes');
  assert.equal(lines[1], 'a,Build,Product,2027-01-01,2027-02-28,no,active,Ada,40,,,');
  assert.match(csv, /b,"Gate, final",Product,2027-02-28,2027-02-28,yes,,,,a,,"Line one\nLine two; with, commas"/);
  assert.match(csv, /,"'=HYPERLINK\(""x""\)",,2027-12-30,2028-01-02,no/);
});

test('csv cells guard formulas and quote when needed', () => {
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('=1+1'), "'=1+1");
  assert.equal(csvCell('-5'), "'-5");
  assert.equal(csvCell('@cmd'), "'@cmd");
  assert.equal(csvCell(' pad'), '" pad"');
});

test('ics: milestones as all-day events, CRLF, escaped and folded', () => {
  const { text, count } = toIcs(doc);
  assert.equal(count, 1);
  assert.ok(text.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(text.endsWith('END:VCALENDAR\r\n'));
  assert.doesNotMatch(text.replace(/\r\n/g, ''), /\n/);
  assert.match(text, /DTSTART;VALUE=DATE:20270228\r\nDTEND;VALUE=DATE:20270301\r\n/);
  assert.match(text, /DTSTAMP:20270310T000000Z/);
  assert.match(text, /SUMMARY:◆ Gate\\, final/);
  assert.match(text, /X-WR-CALNAME:Launch\\, phase 1\\; "beta"/);
  for (const line of text.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, `line over 75 octets: ${line}`);
  const all = toIcs(doc, { all: true });
  assert.equal(all.count, 3);
  assert.match(all.text, /DTSTART;VALUE=DATE:20271230\r\nDTEND;VALUE=DATE:20280103/);
  const uids = [...all.text.matchAll(/^UID:(.+)$/gm)].map((m) => m[1]);
  assert.equal(new Set(uids).size, uids.length, 'unique UIDs');
});

test('ics helpers', () => {
  assert.equal(icsText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
  const long = 'DESCRIPTION:' + 'é'.repeat(80);
  const folded = foldLine(long);
  for (const part of folded.split('\r\n')) assert.ok(Buffer.byteLength(part) <= 75);
  assert.equal(folded.replace(/\r\n /g, ''), long, 'unfolds to the original');
});
