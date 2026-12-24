import { test } from 'node:test';
import assert from 'node:assert/strict';
import { highlights } from './report.js';
import { validateFindings } from './workspace.js';

const group = (key, ...ids) => ({key, label:key, suggestion:'Check evidence', evidence_ids:ids});

test('summary uses distinct verified evidence and never quotes originals', () => {
  const rows = [{id:'x',status:'classified', original_text:'Hidden'}, {id:'y',status:'unresolved'}];
  const {groups} = validateFindings([group('praise','x','x'), group('auth','missing'),
    group('praise-audio','y'), group('unknown','y')], rows);
  const lines = highlights(groups);
  assert.match(lines.appreciation, /^1 comment expressed appreciation without a clear reason/);
  assert.equal(lines.requests, '');
  assert.equal(lines.care, '1 comment needs interpretation.');
  assert.doesNotMatch(JSON.stringify(lines), /Hidden|sound|tutorial|harm/);
});

test('conflict, question and safety summaries stay distinct', () => {
  const lines = highlights([group('quiet','1'),group('loud','2'),group('questions','3'),
    group('care','1'),group('promotion','4')]);
  assert.match(lines.changes, /differs.*quiet in 1 comment, too loud in 1 comment/);
  assert.equal(lines.requests, 'Check replies to 1 question.');
  assert.match(lines.care, /2 comments/);
  assert.equal(lines.appreciation, undefined);
  assert.ok(!Object.values(highlights([])).some(Boolean));
});

test('observations report comment counts without assuming unique people or consensus', () => {
  const lines = highlights([group('quiet','a','b'), group('loud','c'), group('auth','d')]);
  assert.match(lines.changes, /quiet in 2 comments, too loud in 1 comment/);
  assert.match(lines.requests, /^1 comment asked/);
  assert.doesNotMatch(JSON.stringify(lines), /everyone|majority|consensus/);
});
