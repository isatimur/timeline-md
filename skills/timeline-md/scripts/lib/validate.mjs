// Validate a timeline document. Zero dependencies: this mirrors
// schema/timeline-md.schema.json, and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS } from './papers.mjs';
import { charCount } from './text.mjs';
import { parsePeriod } from './dates.mjs';

export const LAYOUT_IDS = ['gantt', 'history', 'board', 'strip'];
export const STATUS_IDS = ['planned', 'active', 'done', 'at-risk', 'blocked'];
export const HORIZON_IDS = ['now', 'next', 'later'];
export const SCALE_IDS = ['auto', 'week', 'month', 'quarter', 'year', 'decade'];
export const LABEL_KEYS = ['today', 'now', 'next', 'later', 'milestone', 'dependency', 'progress', 'planned', 'active', 'done', 'at-risk', 'blocked'];

export const LIMITS = { title: 120, subtitle: 200, footer: 160 };
export const ITEM_LIMITS = { title: 100, owner: 60, tag: 30, notes: 400 };
export const LANE_LIMITS = { label: 60 };
export const MAX_ITEMS = 300;
export const MAX_LANES = 24;
export const REQUIRED = ['title', 'items'];

const FIELDS = ['$schema', 'title', 'subtitle', 'layout', 'theme', 'paper', 'lang', 'today', 'range', 'scale', 'lanes', 'items', 'footer', 'labels'];
const ITEM_FIELDS = ['id', 'title', 'lane', 'start', 'end', 'date', 'milestone', 'status', 'owner', 'progress', 'depends_on', 'tag', 'colour', 'notes', 'horizon'];
const LANE_FIELDS = ['id', 'label', 'colour'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const ID = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,39}$/;
export const COLOUR = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const DATE_HELP = 'use 2027-03-14, 2027-03, 2027, 2027-W11 or 2027-Q2';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string';

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!isObj(doc)) return { errors: ['the file must hold one JSON object'], warnings };

  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  if (!isText(doc.title) || doc.title.trim() === '') errors.push('"title" is required and must be non-empty text');
  for (const key of ['$schema', 'subtitle', 'footer', 'layout', 'theme', 'paper', 'lang', 'today', 'scale']) {
    if (doc[key] !== undefined && !isText(doc[key])) errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (isText(doc[key]) && charCount(doc[key]) > max) errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
  }
  const enumCheck = (key, list) => {
    if (isText(doc[key]) && !list.includes(doc[key])) errors.push(`"${key}" is "${doc[key]}"; use one of: ${list.join(', ')}`);
  };
  enumCheck('layout', LAYOUT_IDS);
  enumCheck('theme', THEME_IDS);
  enumCheck('paper', PAPER_IDS);
  enumCheck('scale', SCALE_IDS);
  if (isText(doc.lang) && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-PT" or "ar"`);
  if (isText(doc.today) && !/^\d{4}-\d{2}-\d{2}$/.test(doc.today.trim())) errors.push(`"today" is "${doc.today}"; use a full date such as 2027-03-14`);
  else if (isText(doc.today) && !parsePeriod(doc.today)) errors.push(`"today" is "${doc.today}", which is not a real date`);

  if (doc.range !== undefined) {
    if (!isObj(doc.range)) errors.push('"range" must be an object: { "start": "2027-01", "end": "2027-12" }');
    else {
      for (const key of Object.keys(doc.range)) if (!['start', 'end'].includes(key)) errors.push(`"range" has an unknown field "${key}" (allowed: start, end)`);
      for (const key of ['start', 'end']) {
        if (doc.range[key] !== undefined && !parsePeriod(doc.range[key])) errors.push(`"range.${key}" is "${doc.range[key]}"; ${DATE_HELP}`);
      }
      const a = parsePeriod(doc.range.start);
      const b = parsePeriod(doc.range.end);
      if (a && b && b.end < a.start) errors.push('"range.end" is before "range.start"');
    }
  }

  if (doc.labels !== undefined) {
    if (!isObj(doc.labels)) errors.push(`"labels" must be an object with any of: ${LABEL_KEYS.join(', ')}`);
    else {
      for (const [key, v] of Object.entries(doc.labels)) {
        if (!LABEL_KEYS.includes(key)) errors.push(`"labels" has an unknown field "${key}" (allowed: ${LABEL_KEYS.join(', ')})`);
        else if (!isText(v) || charCount(v) > 30) errors.push(`"labels.${key}" must be text of 30 characters or fewer`);
      }
    }
  }

  const laneIds = new Set();
  if (doc.lanes !== undefined) {
    if (!Array.isArray(doc.lanes)) errors.push('"lanes" must be a list of { "id", "label" } objects');
    else {
      if (doc.lanes.length > MAX_LANES) errors.push(`"lanes" has ${doc.lanes.length} entries; the limit is ${MAX_LANES}`);
      doc.lanes.forEach((lane, i) => {
        const at = `lanes[${i}]`;
        if (!isObj(lane)) return void errors.push(`${at} must be an object with "id" and "label"`);
        for (const key of Object.keys(lane)) if (!LANE_FIELDS.includes(key)) errors.push(`${at} has an unknown field "${key}" (allowed: ${LANE_FIELDS.join(', ')})`);
        if (!isText(lane.id) || !ID.test(lane.id)) errors.push(`${at}.id must be a short id: letters, digits, "-", "_" or "."`);
        else if (laneIds.has(lane.id)) errors.push(`${at}.id "${lane.id}" is used twice`);
        else laneIds.add(lane.id);
        if (!isText(lane.label) || lane.label.trim() === '') errors.push(`${at}.label is required text`);
        else if (charCount(lane.label) > LANE_LIMITS.label) errors.push(`${at}.label has ${charCount(lane.label)} characters; the limit is ${LANE_LIMITS.label}`);
        if (lane.colour !== undefined && !(isText(lane.colour) && COLOUR.test(lane.colour))) errors.push(`${at}.colour is "${lane.colour}"; use a hex colour such as "#1f6feb"`);
      });
    }
  }

  if (!Array.isArray(doc.items)) {
    errors.push('"items" is required: a list of items with a "title" and a "start" or "date"');
    return { errors, warnings };
  }
  if (doc.items.length === 0) errors.push('"items" is empty; add at least one item');
  if (doc.items.length > MAX_ITEMS) errors.push(`"items" has ${doc.items.length} entries; the limit is ${MAX_ITEMS}`);

  const ids = new Map();
  doc.items.forEach((it, i) => {
    if (isObj(it) && isText(it.id) && ID.test(it.id)) {
      if (ids.has(it.id)) errors.push(`items[${i}].id "${it.id}" is used twice (also items[${ids.get(it.id)}])`);
      else ids.set(it.id, i);
    }
  });

  doc.items.forEach((it, i) => {
    const at = `items[${i}]`;
    if (!isObj(it)) return void errors.push(`${at} must be an object with "title" and "start" or "date"`);
    for (const key of Object.keys(it)) if (!ITEM_FIELDS.includes(key)) errors.push(`${at} has an unknown field "${key}" (allowed: ${ITEM_FIELDS.join(', ')})`);
    if (!isText(it.title) || it.title.trim() === '') errors.push(`${at}.title is required text`);
    for (const [key, max] of Object.entries(ITEM_LIMITS)) {
      if (it[key] !== undefined && !isText(it[key])) errors.push(`${at}.${key} must be text`);
      else if (isText(it[key]) && charCount(it[key]) > max) errors.push(`${at}.${key} has ${charCount(it[key])} characters; the limit is ${max}`);
    }
    if (it.id !== undefined && !(isText(it.id) && ID.test(it.id))) errors.push(`${at}.id must be a short id: letters, digits, "-", "_" or "."`);
    if (it.lane !== undefined) {
      if (!isText(it.lane)) errors.push(`${at}.lane must be text`);
      else if (Array.isArray(doc.lanes) && !laneIds.has(it.lane)) errors.push(`${at}.lane "${it.lane}" is not in "lanes"; add it there or fix the id`);
    }
    const hasDate = it.date !== undefined;
    const hasStart = it.start !== undefined;
    if (!hasDate && !hasStart) errors.push(`${at} needs a "start" (for a span) or a "date" (for a milestone)`);
    if (hasDate && (hasStart || it.end !== undefined)) errors.push(`${at} has "date" and "start"/"end"; use "date" for a milestone or "start" and "end" for a span`);
    for (const key of ['start', 'end', 'date']) {
      if (it[key] !== undefined && !parsePeriod(it[key])) errors.push(`${at}.${key} is "${it[key]}"; ${DATE_HELP}`);
    }
    const s = parsePeriod(it.start);
    const e = parsePeriod(it.end);
    if (s && e && e.end < s.start) errors.push(`${at}.end (${it.end}) is before its start (${it.start})`);
    if (it.milestone !== undefined && typeof it.milestone !== 'boolean') errors.push(`${at}.milestone must be true or false`);
    if (it.status !== undefined && !STATUS_IDS.includes(it.status)) errors.push(`${at}.status is "${it.status}"; use one of: ${STATUS_IDS.join(', ')}`);
    if (it.horizon !== undefined && !HORIZON_IDS.includes(it.horizon)) errors.push(`${at}.horizon is "${it.horizon}"; use one of: ${HORIZON_IDS.join(', ')}`);
    if (it.progress !== undefined && !(typeof it.progress === 'number' && Number.isFinite(it.progress) && it.progress >= 0 && it.progress <= 100)) {
      errors.push(`${at}.progress must be a number from 0 to 100`);
    }
    if (it.colour !== undefined && !(isText(it.colour) && COLOUR.test(it.colour))) errors.push(`${at}.colour is "${it.colour}"; use a hex colour such as "#1f6feb"`);
    if (it.depends_on !== undefined) {
      if (!Array.isArray(it.depends_on) || !it.depends_on.every(isText)) errors.push(`${at}.depends_on must be a list of item ids`);
      else {
        if (it.id === undefined && it.depends_on.length) errors.push(`${at} has "depends_on" but no "id"; give it an id`);
        for (const dep of it.depends_on) {
          if (dep === it.id) errors.push(`${at} depends on itself`);
          else if (!ids.has(dep)) errors.push(`${at}.depends_on names "${dep}", which is not the id of any item`);
        }
      }
    }
  });

  // Cycles: A after B after A can never be drawn or done.
  const cycle = findCycle(doc.items);
  if (cycle) errors.push(`dependencies form a loop: ${cycle.join(' -> ')}; remove one link`);

  if (isText(doc.range?.start) || isText(doc.range?.end)) {
    const a = parsePeriod(doc.range?.start);
    const b = parsePeriod(doc.range?.end);
    const outside = doc.items.filter((it) => {
      if (!isObj(it)) return false;
      const p = parsePeriod(it.date ?? it.start);
      const q = parsePeriod(it.end ?? it.date ?? it.start);
      return (a && q && q.end < a.start) || (b && p && p.start > b.end);
    });
    if (outside.length) warnings.push(`${outside.length} item${outside.length > 1 ? 's fall' : ' falls'} outside "range" and will not show on gantt or strip layouts`);
  }
  if (doc.items.length > 40 && (doc.layout ?? 'gantt') === 'gantt' && !['a3', 'tabloid', 'web'].includes(doc.paper)) {
    warnings.push(`${doc.items.length} items on one page make small rows; try "paper": "a3" or split the plan`);
  }
  return { errors, warnings };
}

function findCycle(items) {
  const graph = new Map();
  for (const it of items) {
    if (isObj(it) && isText(it.id)) graph.set(it.id, Array.isArray(it.depends_on) ? it.depends_on.filter((d) => isText(d) && d !== it.id) : []);
  }
  const state = new Map();
  const stack = [];
  const visit = (id) => {
    state.set(id, 1);
    stack.push(id);
    for (const dep of graph.get(id) || []) {
      if (!graph.has(dep)) continue;
      if (state.get(dep) === 1) return [...stack.slice(stack.indexOf(dep)), dep];
      if (!state.get(dep)) {
        const found = visit(dep);
        if (found) return found;
      }
    }
    stack.pop();
    state.set(id, 2);
    return null;
  };
  for (const id of graph.keys()) {
    if (!state.get(id)) {
      const found = visit(id);
      if (found) return found;
    }
  }
  return null;
}
