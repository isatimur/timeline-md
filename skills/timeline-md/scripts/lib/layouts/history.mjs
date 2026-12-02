// Vertical history timeline: events in date order down a spine, flowed into
// columns on a printed page and one column on a narrow screen. Big year
// numerals, the title, the exact date, then the notes.

import { esc, escLines } from '../text.mjs';
import { ymd } from '../dates.mjs';

export function history(model, theme) {
  const items = [...model.items].sort((a, b) => a.s - b.s || a.index - b.index);
  const lanes = new Map(model.lanes.map((l) => [l.id, l]));
  const legend = { statuses: new Set(), milestones: false, deps: false, today: false, progress: false, lanes: [] };
  const used = new Set();
  let lastYear = null;
  const events = items.map((it) => {
    const y = ymd(it.s).y;
    const yEnd = ymd(it.eIncl).y;
    const repeat = y === lastYear;
    // A year already shown above gives way to the month, which says more.
    const fine = it.precision !== 'year';
    let big = it.milestone || yEnd === y ? `<span>${y}</span>` : `<span>${y}</span><small>–${yEnd}</small>`;
    if (repeat && fine && yEnd === y) big = `<span class="ev-month">${esc(model.f.tick(it.s, 'month'))}</span>`;
    const showWhen = !(it.precision === 'year' && (it.milestone || it.endPrecision === 'year'));
    const lane = it.lane ? lanes.get(it.lane) : null;
    if (lane) used.add(lane.id);
    lastYear = y;
    const style = it.colour ? ` style="--ev:${esc(it.colour)}"` : lane?.colour ? ` style="--ev:${esc(lane.colour)}"` : '';
    return `<li class="ev k${it.slot}${it.milestone ? ' ev-ms' : ''}${repeat ? ' ev-same' : ''}"${style}>
<p class="ev-year">${big}</p>
<div class="ev-body">
${lane ? `<p class="ev-lane" dir="auto">${esc(lane.label)}</p>` : it.tag ? `<p class="ev-lane" dir="auto">${esc(it.tag)}</p>` : ''}<h3 class="ev-title" dir="auto">${esc(it.title)}</h3>
${showWhen || it.owner ? `<p class="ev-when" dir="auto">${showWhen ? esc(it.when) : ''}${showWhen && it.owner ? ' · ' : ''}${esc(it.owner)}</p>` : ''}${it.notes ? `<p class="ev-notes" dir="auto">${escLines(it.notes)}</p>` : ''}
</div>
</li>`;
  });
  legend.lanes = model.lanes.filter((l) => used.has(l.id));
  void theme;
  return { html: `<ol class="hist">\n${events.join('\n')}\n</ol>`, legend };
}
