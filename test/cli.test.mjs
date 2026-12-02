// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/timeline-md/scripts/timeline-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'timeline-md.mjs');
const ENGINE = path.join(root, 'skills', 'timeline-md', 'scripts', 'timeline-md.mjs');
const example = path.join(root, 'examples', 'product-launch.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'timeline-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp, env: { ...process.env, PLAYWRIGHT_PATH: '/nonexistent' } });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const small = { title: 'T', today: '2027-03-10', items: [{ title: 'A', start: '2027-01', end: '2027-02' }, { title: 'M', date: '2027-03-01' }] };

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid \(17 items\)/);
  const bad = run(['validate', write('bad.json', { title: '', items: [{ title: 'x', start: '2027-13' }], theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /4 problems/);
  assert.match(bad.stderr, /items\[0\].start is "2027-13"; use 2027-03-14/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(small))]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('render writes the HTML file; layout, theme, paper and today flags apply', () => {
  const out = path.join(tmp, 'out', 'plan.html');
  const r = run(['render', example, '--layout', 'strip', '--theme', 'museum', '--paper', 'a3', '--today', '2027-04-01', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /strip layout, theme museum, A3 landscape/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="sheet theme-museum layout-strip"/);
  assert.match(html, /@page\{size:420mm 297mm/);
  assert.match(html, /Today · Apr 1, 2027/);
  const web = path.join(tmp, 'web.html');
  assert.equal(run(['render', example, '--paper', 'web', '--out', web]).status, 0);
  assert.match(fs.readFileSync(web, 'utf8'), /sheet-web/);
});

test('render defaults the output next to the input file', () => {
  const input = write('note.json', small);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'note.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('preview renders three themes by default, or the ones asked for', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /3 theme previews \(swiss, navy, blueprint\)/);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
  assert.match(run(['preview', example, '--themes', 'all', '--out', out]).stdout, /5 theme previews/);
  assert.match(run(['preview', example, '--themes', 'startup', '--out', out]).stdout, /1 theme preview \(startup\)/);
});

test('csv and ics exports', () => {
  const csv = path.join(tmp, 'plan.csv');
  const r = run(['csv', example, '--out', csv]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /17 rows/);
  assert.equal(fs.readFileSync(csv, 'utf8').trimEnd().split('\r\n').length, 18);
  const ics = path.join(tmp, 'plan.ics');
  const i = run(['ics', example, '--out', ics]);
  assert.equal(i.status, 0, i.stderr);
  assert.match(i.stdout, /4 events/);
  assert.match(fs.readFileSync(ics, 'utf8'), /SUMMARY:◆ Public launch/);
  assert.match(run(['ics', example, '--all', '--out', ics]).stdout, /17 events/);
  const none = run(['ics', write('nomilestones.json', { title: 'T', items: [{ title: 'A', start: '2027' }] }), '--out', ics]);
  assert.match(none.stdout, /0 events \(no milestones; use --all/);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--layout', 'pie']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--today', 'tomorrow']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
  assert.equal(run(['png']).status, 2);
});

test('pdf and png: a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
  assert.match(run(['png', 'nope.json']).stderr, /no such file/);
});
