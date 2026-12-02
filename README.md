# timeline-md

[![CI](https://github.com/isatimur/timeline-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/timeline-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/timeline-md)](https://github.com/isatimur/timeline-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-101216)](https://isatimur.github.io/timeline-md/)

Describe your plan, get a roadmap or timeline you can print, present or put on the wall.

![A Gantt chart for a fictional app launch: four lanes, bars by status, dependency arrows and a red today line](site/shots/product-launch.jpg)

timeline-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/timeline-md/

## What it does

- Turns a plan or a history into a small JSON file, and the JSON into one HTML page.
- Draws four layouts: a Gantt chart with lanes, a today line and dependency arrows; a now-next-later board; a milestone strip; a vertical history timeline.
- Prints on one page of A4, A3, US Letter or Tabloid (landscape), or makes a 1920 x 1080 slide or a responsive web page.
- Exports every item to CSV and the milestones to an iCalendar file.
- Does its date maths in UTC, with ISO weeks and quarters. Tests cover leap years and plans that cross a year end.
- Ships five themes, each with its own type and look.
- Escapes all user text, and sets right-to-left pages for Arabic, Hebrew, Persian and Urdu.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF and PNG.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/timeline-md
/plugin install timeline-md@timeline-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/timeline-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/timeline-md render plan.json --out plan.html
```

## Ask your agent

> Make a plan for our kitchen redo. Strip out the week of 22 March, then plumbing and electrics, plaster, fit the kitchen, and a party on 21 May.

The skill will:

1. Ask for the details it does not have yet.
2. Write a small JSON file next to your notes.
3. Validate it and fix every problem it finds.
4. Show your plan in three themes, so you can pick one.
5. Render the page and open it for you to print or present.

The skill never invents dates, owners or progress.

## Layouts and themes

| | |
| --- | --- |
| ![Gantt chart with bright pill bars and dotted dependency arrows](site/shots/house-renovation.jpg) **gantt** in `startup` | ![Now, next, later board with sticker cards](site/shots/conference-planning.jpg) **board** in `startup` |
| ![Milestone strip on drafting blue](site/shots/phd-timeline.jpg) **strip** in `blueprint` | ![History timeline in gilt numerals on dark green](site/shots/company-history.jpg) **history** in `museum` |

The five themes are `swiss`, `navy`, `startup`, `museum` and `blueprint`. More in [skills/timeline-md/references/themes.md](skills/timeline-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/timeline-md.mjs <command>`. Without a clone, run `npx github:isatimur/timeline-md <command>`.

```text
timeline-md validate <timeline.json>
timeline-md render   <timeline.json> [--layout gantt|history|board|strip] [--theme <id>] [--paper a4|a3|letter|tabloid|slide|web] [--today YYYY-MM-DD] [--out plan.html]
timeline-md preview  <timeline.json> [--themes a,b,c|all] [--out previews.html]
timeline-md csv      <timeline.json> [--out plan.csv]
timeline-md ics      <timeline.json> [--all] [--out milestones.ics]
timeline-md pdf      <plan.html> [--out plan.pdf]          # only when Playwright is installed
timeline-md png      <timeline.json> [--out slide.png]     # 1920 x 1080, only when Playwright is installed
timeline-md themes
```

The input format is in [skills/timeline-md/references/schema.md](skills/timeline-md/references/schema.md) and [schema/timeline-md.schema.json](schema/timeline-md.schema.json). The six plans in [examples/](examples/) are fictional; one is in Portuguese.

## Develop

```bash
npm test             # engine, dates, routing, export, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper prints on one page (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
