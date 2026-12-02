# Timeline JSON

One timeline is one JSON object. The JSON Schema is in [../schema.json](../schema.json). Any field not listed here is an error.

## The page

| Field | Required | Type | What it holds |
| --- | --- | --- | --- |
| `title` | yes | text, 120 characters | The headline. |
| `items` | yes | list, 1 to 300 | The work, the events and the milestones. See below. |
| `subtitle` | no | text, 200 characters | One line under the title. |
| `layout` | no | `gantt`, `history`, `board` or `strip` | Default `gantt`. |
| `theme` | no | `swiss`, `navy`, `startup`, `museum` or `blueprint` | Default `swiss`. See [themes.md](themes.md). |
| `paper` | no | `a4`, `a3`, `letter`, `tabloid`, `slide` or `web` | Default `a4`. Print sizes are landscape. `slide` is 1920 x 1080. `web` is a responsive page. |
| `lang` | no | language tag | Default `en`. Sets month names. `ar`, `he`, `fa` and `ur` read right to left. |
| `today` | no | `YYYY-MM-DD` | The today line, and the split into now, next and later. Default: the clock. |
| `range` | no | `{ "start", "end" }` | The window of the Gantt and the strip. Default: every item, rounded out to whole months, quarters or years. |
| `scale` | no | `auto`, `week`, `month`, `quarter`, `year` or `decade` | The axis unit. Default `auto`. |
| `lanes` | no | list, up to 24 | `{ "id", "label", "colour"? }`. Lanes group items and give them a colour. |
| `labels` | no | object | Words the page prints, for other languages: `today`, `now`, `next`, `later`, `milestone`, `dependency`, `progress`, `planned`, `active`, `done`, `at-risk`, `blocked`. 30 characters each. |
| `footer` | no | text, 160 characters | One line at the foot of the page. |

## Items

| Field | Type | What it holds |
| --- | --- | --- |
| `title` | text, 100 characters, required | What happens. |
| `start` | date | The first day of a span. Without `end`, the span covers the whole period: `"start": "2027-Q2"` is April to June. |
| `end` | date | The last day of a span, inclusive. |
| `date` | date | A milestone on one day. Use `date` or `start`, not both. |
| `milestone` | true or false | Draw a span's start as a milestone. |
| `id` | short id | Needed when another item names this one in `depends_on`. |
| `lane` | lane id | Must match an id in `lanes`. |
| `status` | `planned`, `active`, `done`, `at-risk` or `blocked` | Changes the bar style and shows in the legend. |
| `owner` | text, 60 characters | Who does it. |
| `progress` | 0 to 100 | Drawn as a strip inside the bar. |
| `depends_on` | list of ids | Items that must finish first. Drawn as arrows on the Gantt. Loops are an error. |
| `tag` | text, 30 characters | A short label. Without lanes, tags pick the colours. |
| `colour` | hex, such as `#1f6feb` | Overrides the lane colour. |
| `notes` | text, 400 characters | Shown on the history and the board. |
| `horizon` | `now`, `next` or `later` | The board column. Without it, the dates decide (see below). |

## Dates

| Text | Start | End |
| --- | --- | --- |
| `2027-03-14` | 14 March 2027 | 14 March 2027 |
| `2027-03` | 1 March | 31 March |
| `2027` | 1 January | 31 December |
| `2027-W11` | Monday of ISO week 11 | Sunday of that week |
| `2027-W11-3` | Wednesday of ISO week 11 | the same day |
| `2027-Q2` | 1 April | 30 June |
| `2027-H2` | 1 July | 31 December |

All maths is in UTC with whole days, so a plan looks the same in every time zone. ISO weeks start on Monday; week 1 holds 4 January.

## The board

An item's `horizon` picks its column. Without one: an item running today, overdue or `active` is **now**; one that starts within 90 days is **next**; anything later is **later**. Items with status `done` and no horizon leave the board, and the footer counts them.

## Exports

- `csv`: one row per item: id, title, lane, start, end, milestone, status, owner, progress, depends_on, tag, notes. Dates are resolved ISO dates. A cell that starts with `=`, `+`, `-` or `@` gets a leading `'` so spreadsheets do not run it.
- `ics`: one all-day event per milestone. `--all` adds every span as a multi-day event.

## Example

```json
{
  "title": "Kitchen and bathroom makeover",
  "layout": "gantt",
  "theme": "startup",
  "today": "2027-03-24",
  "scale": "week",
  "lanes": [{ "id": "build", "label": "Build" }, { "id": "finish", "label": "Finishes" }],
  "items": [
    { "id": "plumb", "title": "First fix plumbing", "lane": "build", "start": "2027-03-29", "end": "2027-04-09", "owner": "Priya" },
    { "id": "units", "title": "Fit kitchen", "lane": "finish", "start": "2027-04-28", "end": "2027-05-07", "depends_on": ["plumb"] },
    { "id": "done", "title": "Party in the new kitchen", "lane": "finish", "date": "2027-05-21", "depends_on": ["units"] }
  ]
}
```
