# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `timeline-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes a JSON file, validates it, shows three theme previews and renders the page.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `csv`, `ics`, `pdf`, `png` and `themes`.
- Four layouts: a Gantt chart with lanes, a today line, milestones and dependency arrows that route around the bars; a now-next-later board; a milestone strip; a vertical history timeline.
- Print-ready pages for A4, A3, US Letter and Tabloid in landscape, a 1920 x 1080 slide, and a responsive web page. Every example prints on one page.
- CSV export of every item and iCalendar export of the milestones.
- Date maths in UTC with days, months, years, ISO weeks, quarters and halves.
- Five themes: `swiss`, `navy`, `startup`, `museum` and `blueprint`.
- Six fictional examples, one in Portuguese.
- Right-to-left pages for Arabic, Hebrew, Persian and Urdu, and localised month names. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/timeline-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/timeline-md/releases/tag/v0.1.0
