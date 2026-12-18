---
name: timeline-md
description: Turn a plan or a history into a roadmap or timeline people can print, present or pin on a wall. Draws a Gantt chart with lanes, a today line and dependency arrows, a now-next-later roadmap board, a milestone strip, or a vertical history timeline, as one HTML file for A4, A3, Letter, Tabloid, a 1920 x 1080 slide or the web. Also exports CSV and an iCalendar file of milestones. Use when the user wants a project plan, product roadmap, Gantt chart, launch plan, renovation schedule, PhD or study plan, event plan, company or family history, or any timeline.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/timeline-md/
  repository: https://github.com/isatimur/timeline-md
---

# timeline-md

Turn the user's plan or history into one timeline page. The user describes the work, the dates and who does what. You write a small JSON file, and the engine draws it. The output is one HTML file the user prints, saves as PDF, shows as a slide or puts on the web.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/timeline-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/timeline-md.mjs" help`. Keep the quotes; the command works in bash and zsh. In a clone of the repository, `node cli/timeline-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/timeline-md.mjs`.

## Rules

- **Never invent facts.** Use only the tasks, dates, names and links the user gives. If a date is missing, ask. Do not guess durations, owners or progress.
- **Keep the user's words.** Fix spelling and shorten long titles. Do not add claims or slogans.
- **Keep the user's files.** Do not overwrite or delete their notes or JSON.
- Write the page in the user's language. Set `lang`, and set `labels` for words the page prints (Today, Now, Done and so on) when the language is not English. Arabic, Hebrew, Persian and Urdu read right to left.

## Workflow

### 1. Collect the details

From the user's text, list the items: a title, a start and an end (or one date for a milestone), and, when the user says so, a lane, owner, status, progress and what each item waits for. Ask in one message for anything you cannot read from the text. Ask for the layout and the paper only if the user cares.

Pick the layout from the request:

| The user wants | Layout |
| --- | --- |
| A project plan, schedule or Gantt chart | `gantt` |
| A roadmap for a team or the public, without exact dates | `board` (now, next, later) |
| Key dates on one line: a study plan, a release train | `strip` |
| The story of a company, a family or a product over years | `history` |

If the user says "no questions", take the defaults: layout `gantt`, theme `swiss`, paper `a4`, today from the clock. Say which defaults you took.

### 2. Write the JSON

Write `timeline.json` next to the user's notes. Every field is in [references/schema.md](references/schema.md).

```json
{
  "title": "Website relaunch",
  "today": "2027-03-10",
  "lanes": [{ "id": "build", "label": "Build" }, { "id": "launch", "label": "Launch" }],
  "items": [
    { "id": "design", "title": "Design", "lane": "build", "start": "2027-02-01", "end": "2027-03-12", "status": "active", "progress": 60 },
    { "id": "code", "title": "Build pages", "lane": "build", "start": "2027-03-15", "end": "2027-04-23", "depends_on": ["design"] },
    { "id": "live", "title": "Go live", "lane": "launch", "date": "2027-04-30", "depends_on": ["code"] }
  ]
}
```

Dates can be a day (`2027-03-14`), a month (`2027-03`), a year (`2027`), an ISO week (`2027-W11`), a quarter (`2027-Q2`) or a half (`2027-H1`). A start means the first day of the period; an end means the last day. Set `today` when the user names a date, so the page does not change from day to day.

### 3. Validate

```bash
node "ENGINE" validate timeline.json
```

Fix every error and run it again. Read the warnings too: many items on A4 make small rows.

### 4. Show three themes

Skip this step when the user named a theme. Otherwise render three themes side by side and ask the user to pick one. The engine picks three that suit the layout; `--themes all` shows all five. The themes are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview timeline.json --out timeline-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

### 5. Render and open

```bash
node "ENGINE" render timeline.json --layout gantt --theme swiss --paper a4 --out timeline.html
```

Papers: `a4`, `a3`, `letter`, `tabloid` (all landscape), `slide` (1920 x 1080) and `web` (a responsive page). Open the file. To print: margins "None", "Background graphics" on, scale 100%.

These need Playwright. If it is missing, the command says so; tell the user to print from the browser instead.

```bash
node "ENGINE" pdf timeline.html --out timeline.pdf
node "ENGINE" png timeline.json --out timeline.png   # a 1920 x 1080 slide image
```

### 6. Export, when asked

```bash
node "ENGINE" csv timeline.json --out timeline.csv   # every item, for a spreadsheet
node "ENGINE" ics timeline.json --out milestones.ics # milestones, for a calendar; --all adds every item
```

## Report back

Tell the user the output path, the layout, the theme and the paper, and any warnings. Keep it short.

## Troubleshooting

- **Rows look thin.** The plan has many items. Use `--paper a3`, or split the plan into two files.
- **An item is missing from the Gantt.** It falls outside `range`. Widen the range or remove it.
- **The today line is gone.** Today is outside the range. Set `today`, or pass `--today 2027-03-10`.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.

## Related skills

When the job grows past timeline-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/timeline-md.

- `proposal-md`, when the plan goes into a client proposal: `/plugin install proposal-md@artifacts`
- `calendar-md`, when the dates need a calendar: `/plugin install calendar-md@artifacts`
- `changelog-md`, when the history is a software changelog: `/plugin install changelog-md@artifacts`

From other collections:

- `archify` from tt-a1i/archify, when the plan is a workflow or system diagram: `npx skills add tt-a1i/archify --skill archify`
