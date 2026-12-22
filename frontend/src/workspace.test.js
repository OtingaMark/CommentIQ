import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePaste, bindAnalysis, decisionKey, selectFindings, updateDecision, reviewRows, copyDraft } from './workspace.js';
import { getCommentPresentation } from './commentViews.js';
import { analysisRequest, checkBackend } from './workspace.js';

const comments = parsePaste('  Great!  \n\nPlease cover API authentication');
const analyses = comments.map((item, i) => ({
  id: item.id, status: 'classified', original_text: item.text,
  category: i ? 'content_request' : 'praise', sentiment: i ? 'neutral' : 'positive',
}));
const group = {key: 'auth', evidence_ids: ['pasted-2']};
const data = {analyses, findings: [group], provider: 'demo_rules'};

test('one-shot provider selection, metadata minimisation and provider mismatch', async () => {
  const request = analysisRequest([{...comments[0], author: 'private'}], false);
  assert.deepEqual(request, {comments: [comments[0]], local_only: false});
  assert.equal(analysisRequest(comments).local_only, true);
  assert.equal(analysisRequest(comments, null).local_only, true);
  assert.throws(() => bindAnalysis(data, comments, false), /provider/);
  const health = version => async () => ({ok: true, json: async () => ({analysis_contract: version})});
  await assert.rejects(checkBackend('', undefined, health(1)), /No comments submitted/);
  await checkBackend('', undefined, health(2));
});

test('only a nonblank edited draft is copied and failures offer a manual fallback', async () => {
  const writes = [];
  const clipboard = { writeText: async text => writes.push(text) };
  assert.match(await copyDraft(' ', clipboard), /first/);
  assert.match(await copyDraft('My own reply', clipboard), /Copied/);
  assert.deepEqual(writes, ['My own reply']);
  assert.match(await copyDraft('Reply', undefined), /manually/);
  assert.match(await copyDraft('Reply', { writeText: async () => { throw Error(); } }), /failed/);
});

test('filtered evidence and follow-up use the exact same membership as the briefing', () => {
  const decisions = updateDecision({}, group, 'Planned', '');
  assert.deepEqual(reviewRows(data, 'follow', {}, 'all'), []);
  for (const filter of ['questions', 'feedback', 'follow']) {
    assert.deepEqual(reviewRows(data, filter, decisions, 'all'), [analyses[1]]);
  }
  assert.deepEqual(reviewRows(data, 'all', {}, 'all'), analyses);
});

test('generated quotations cannot reveal another original in protected views', () => {
  const unsafe = {...data, provider: 'gemini', analyses: analyses.map(row => ({
    ...row, useful_feedback: 'hostile quote', explanation: 'hostile quote', suggested_reply: 'hostile quote',
  }))};
  for (const mode of ['positive', 'negative', 'summary']) {
    assert.doesNotMatch(JSON.stringify(reviewRows(unsafe, 'all', {}, mode)), /hostile quote/);
  }
  assert.equal(reviewRows(unsafe, 'all', {}, 'all')[0].explanation, 'hostile quote');
});

test('paste preserves nonblank wording and applies backend limits by Unicode character', () => {
  assert.equal(comments[0].text, '  Great!  ');
  assert.equal(parsePaste('x\n'.repeat(100)).length, 100);
  assert.equal(parsePaste('😊'.repeat(5000)).length, 1);
  for (const value of [' ', 'x\n'.repeat(101), 'x'.repeat(5001)]) assert.throws(() => parsePaste(value));
});

test('only matching evidence can be joined to source metadata', () => {
  const enriched = bindAnalysis(data, [{...comments[0], author: 'Fixture', like_count: 7}, comments[1]]);
  assert.equal(enriched.analyses[0].author, 'Fixture');
  assert.equal(enriched.analyses[0].like_count, 7);
  assert.equal(enriched.analyses[1].like_count, undefined);
  assert.throws(() => bindAnalysis(data, [...comments].reverse()));
  assert.throws(() => bindAnalysis({...data, analyses: []}, comments));
  for (const ids of [[], ['unknown'], ['pasted-2','pasted-2']]) {
    assert.throws(() => bindAnalysis({...data, findings: [{evidence_ids: ids}]}, comments));
  }
});

test('addressing requires an explicit record and new evidence cannot inherit it', () => {
  let decisions = updateDecision({}, group, 'Planned', 'Example');
  decisions = updateDecision(decisions, group, 'Addressed', ' ');
  assert.equal(decisions[decisionKey(group)].state, 'Planned');
  decisions = updateDecision(decisions, group, 'Addressed', 'Added section');
  assert.equal(decisions[decisionKey(group)].state, 'Addressed');
  const changed = {...group, evidence_ids: ['pasted-1']};
  assert.deepEqual(selectFindings([group, changed], 'follow', decisions), [group]);
  assert.deepEqual(updateDecision(decisions, group, 'Clear', ''), {});
});

test('requests and care filters apply to summaries and originals', () => {
  for (const filter of ['questions','feedback']) {
    const summary = getCommentPresentation(analyses, 'summary', filter);
    assert.equal(summary.summaries.length, 1);
    assert.equal(summary.summaries[0].categories['Content request'], 1);
    assert.deepEqual(getCommentPresentation(analyses, 'all', filter).comments, [analyses[1]]);
  }
  assert.deepEqual(getCommentPresentation(analyses, 'summary', 'filtered').summaries, []);
});
