// Now / next / later roadmap board. An item's "horizon" decides its column.
// Without one, the dates decide: running today (or overdue) is now, starting
// within 90 days is next, anything after that is later. Done items without a
// horizon leave the board; the footer counts them.

import { esc, escLines } from '../text.mjs';
import { HORIZON_IDS } from '../validate.mjs';

export const NEXT_WINDOW_DAYS = 90;
const CARDS_PER_COLUMN = 7;

/** The column for one item, given today as a day number. Null means done and off the board. */
export function horizonOf(it, today) {
  if (it.horizon) return it.horizon;
  if (it.status === 'done') return null;
  if (it.status === 'active' || it.s <= today) return 'now';
  if (it.s - today <= NEXT_WINDOW_DAYS) return 'next';
  return 'later';
}

export function board(model) {
  const lanes = new Map(model.lanes.map((l) => [l.id, l]));
  const cols = Object.fromEntries(HORIZON_IDS.map((h) => [h, []]));
  let done = 0;
  for (const it of model.items) {
    const h = horizonOf(it, model.today);
    if (h) cols[h].push(it);
    else done++;
  }
  const legend = { statuses: new Set(), milestones: false, deps: false, today: false, progress: false, done };
  const card = (it) => {
    if (it.status) legend.statuses.add(it.status);
    const lane = it.lane ? lanes.get(it.lane) : null;
    const style = it.colour ? ` style="--ev:${esc(it.colour)}"` : lane?.colour ? ` style="--ev:${esc(lane.colour)}"` : '';
    const chips = [
      lane ? `<span class="bc-lane" dir="auto">${esc(lane.label)}</span>` : '',
      it.tag ? `<span class="bc-tag" dir="auto">${esc(it.tag)}</span>` : '',
      it.status ? `<span class="bc-status st-${it.status}">${esc(model.labels[it.status])}</span>` : '',
    ].join('');
    return `<li class="bc k${it.slot}${it.milestone ? ' bc-ms' : ''}"${style}>
${chips ? `<p class="bc-chips">${chips}</p>` : ''}<h3 class="bc-title" dir="auto">${esc(it.title)}</h3>
<p class="bc-when" dir="auto">${esc(it.when)}${it.owner ? ` · <span class="bc-owner">${esc(it.owner)}</span>` : ''}</p>
${it.progress !== null ? `<p class="bc-prog" aria-label="${esc(it.progress)}% done"><span style="width:${Number(it.progress)}%"></span></p>` : ''}${it.notes ? `<p class="bc-notes" dir="auto">${escLines(it.notes)}</p>` : ''}
</li>`;
  };
  // A crowded column gets more width and flows its cards into sub-columns.
  const spans = HORIZON_IDS.map((h) => Math.max(1, Math.ceil(cols[h].length / CARDS_PER_COLUMN)));
  const html = `<div class="board" style="grid-template-columns:${spans.map((s) => `minmax(0,${s}fr)`).join(' ')}">
${HORIZON_IDS.map((h, i) => {
  const list = cols[h].sort((a, b) => a.s - b.s || a.index - b.index);
  return `<section class="col col-${h}">
<h2 class="col-head"><span class="col-n">${String(i + 1).padStart(2, '0')}</span><span class="col-name" dir="auto">${esc(model.labels[h])}</span><span class="col-count">${list.length}</span></h2>
<ol class="cards${spans[i] > 1 ? ' cards-multi' : ''}"${spans[i] > 1 ? ` style="--cc:${spans[i]}"` : ''}>${list.map(card).join('\n')}</ol>
</section>`;
}).join('\n')}
</div>`;
  return { html, legend };
}
