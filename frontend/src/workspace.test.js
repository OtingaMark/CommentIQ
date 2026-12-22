import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePaste, bindAnalysis, decisionKey, selectFindings, updateDecision, reviewRows, copyDraft } from './workspace.js';
import { getCommentPresentation } from './commentViews.js';
import { analysisRequest, checkBackend, sectionView, validCompletion } from './workspace.js';

const comments = parsePaste('  Great!  \n\nPlease cover API authentication');
const analyses = comments.map((item, i) => ({
  id: item.id, status: 'classified', original_text: item.text,
  toxicity: 'none', should_filter: false, category: i ? 'content_request' : 'praise', sentiment: i ? 'neutral' : 'positive',
}));
const group = {key: 'auth', label: 'Login requests', suggestion: 'Check login', evidence_ids: ['pasted-2']};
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
  assert.equal(bindAnalysis(data, [...comments].reverse()).analyses[0].id, comments[1].id);
  assert.throws(() => bindAnalysis(data, [{...comments[0], text:'changed'}, comments[1]]), /match/);
  const missing = bindAnalysis({...data, analyses: []}, comments);
  assert.equal(missing.unresolved_count, 2);
  assert.equal(missing.total_comments, 0);
  assert.equal(missing.findings[0].key, 'unknown');
  for (const invalid of [null, {}, {...group, evidence_ids: []}, {...group, evidence_ids:['unknown',1,null]}]) {
    const checked = bindAnalysis({...data, findings: [invalid]}, comments);
    assert.equal(checked.findings.length, 0);
    assert.ok(checked.warnings.length);
  }
  const checked = bindAnalysis({...data, findings: [{...group, evidence_ids:['pasted-2',null,'pasted-2','unknown']}]}, comments);
  assert.deepEqual(checked.findings[0].evidence_ids, ['pasted-2']);
  assert.ok(checked.warnings.length);
});

test('search, section evidence, contrast and clearing share stable counts', () => {
  const loud = {...group, key:'loud', label:'Audio too loud', contrast:'Audio too quiet'};
  const quiet = {...group, key:'quiet', label:'Audio too quiet', evidence_ids:['pasted-1']};
  const result = bindAnalysis({...data, findings:[quiet, loud]}, comments);
  for (const section of ['all','feedback']) {
    const view = sectionView(result, section, {}, 'summary', 'LOUD');
    assert.equal(view.groups[0].contrast, quiet.label);
    assert.equal(view.rows[0].id, 'pasted-2');
    assert.equal(sectionView(result, section, {}, 'all', 'impossible').rows.length, 0);
    assert.equal(sectionView(result, section, {}, 'all', '').rows.length, 2);
  }
  assert.equal(sectionView(result, 'filtered', {}, 'all', 'audio').groups.length, 0);
  assert.equal(sectionView(result, 'all', {}, 'summary', 'great').rows.length, 0);
  assert.equal(sectionView(result, 'all', {}, 'all', 'great').rows.length, 1);
});

test('separate decisions and clear do not mutate another group', () => {
  for (const text of [' ', '...', 'done', '12345678', 'a b']) assert.equal(validCompletion(text), false);
  const other = {...group, key:'other'};
  const both = updateDecision(updateDecision({}, group, 'Planned','one'), other, 'Planned','two');
  const remaining = updateDecision(both, group, 'Clear', '');
  assert.equal(remaining[decisionKey(other)].note, 'two');
  assert.equal(both[decisionKey(group)].note, 'one');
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
