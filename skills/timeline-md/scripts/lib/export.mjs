// Exports: CSV of every item, and iCalendar (.ics) of the milestones.
// Both use resolved ISO dates, so "2027-Q2" becomes 2027-04-01 to 2027-06-30.

import { isoDate } from './dates.mjs';
import { buildModel } from './model.mjs';

const CSV_COLUMNS = ['id', 'title', 'lane', 'start', 'end', 'milestone', 'status', 'owner', 'progress', 'depends_on', 'tag', 'notes'];

/** One CSV cell. Quotes when needed; a leading = + - @ gets a ' so spreadsheets do not run it as a formula. */
export function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(doc) {
  const model = buildModel(doc, { today: 0 });
  const laneLabel = new Map(model.lanes.map((l) => [l.id, l.label]));
  const rows = model.items.map((it) =>
    [
      it.id ?? '',
      it.title,
      it.lane ? laneLabel.get(it.lane) : '',
      isoDate(it.s),
      isoDate(it.eIncl),
      it.milestone ? 'yes' : 'no',
      it.status ?? '',
      it.owner,
      it.progress ?? '',
      it.deps.join(' '),
      it.tag,
      it.notes,
    ].map(csvCell).join(','),
  );
  return [CSV_COLUMNS.join(','), ...rows].join('\r\n') + '\r\n';
}

/** Escape a TEXT value (RFC 5545 3.3.11). */
export function icsText(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n?|\n/g, '\\n');
}

/** Fold a content line at 75 octets, never inside a UTF-8 character (RFC 5545 3.1). */
export function foldLine(line) {
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    const limit = out.length ? 74 : 75;
    if (bytes + b > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const compact = (day) => isoDate(day).replace(/-/g, '');
const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'item';

/**
 * Milestones as all-day events. `all` adds every span as a multi-day event.
 * `stamp` (a day number) sets DTSTAMP; it defaults to the document's today.
 */
export function toIcs(doc, { all = false, stamp } = {}) {
  const model = buildModel(doc, {});
  const laneLabel = new Map(model.lanes.map((l) => [l.id, l.label]));
  const dtstamp = `${compact(Number.isFinite(stamp) ? stamp : model.today)}T000000Z`;
  const calSlug = slug(doc.title);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//timeline-md//timeline-md//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${icsText(doc.title)}`];
  const items = model.items.filter((it) => all || it.milestone);
  for (const it of items) {
    const desc = [it.when, it.owner && `Owner: ${it.owner}`, it.status && `Status: ${model.labels[it.status]}`, it.notes].filter(Boolean).join('\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${slug(it.id ?? `${it.index}-${it.title}`)}-${it.index}@${calSlug}.timeline-md`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${compact(it.s)}`,
      `DTEND;VALUE=DATE:${compact(it.eIncl + 1)}`,
      `SUMMARY:${icsText(it.milestone ? `◆ ${it.title}` : it.title)}`,
    );
    if (desc) lines.push(`DESCRIPTION:${icsText(desc)}`);
    const cat = it.lane ? laneLabel.get(it.lane) : it.tag;
    if (cat) lines.push(`CATEGORIES:${icsText(cat)}`);
    lines.push('TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return { text: lines.map(foldLine).join('\r\n') + '\r\n', count: items.length };
}
