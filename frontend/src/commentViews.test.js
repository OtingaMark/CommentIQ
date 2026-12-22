import test from 'node:test';
import assert from 'node:assert/strict';
import { analysisCounts, getCommentPresentation } from './commentViews.js';

const analyses = [
  {
    id: 'positive-1',
    original_text: 'A positive original comment',
    sentiment: 'positive',
    category: 'praise',
    explanation: 'A grounded positive explanation.',
    should_filter: false,
  },
  {
    id: 'negative-1',
    original_text: 'A negative original comment',
    sentiment: 'negative',
    category: 'constructive_criticism',
    explanation: 'A grounded negative explanation.',
    useful_feedback: 'The audio could be clearer.',
    should_filter: false,
  },
  {
    id: 'negative-2',
    original_text: 'A negative comment for review',
    sentiment: 'negative',
    category: 'abusive',
    explanation: 'A second grounded explanation.',
    should_filter: true,
  },
  {
    id: 'uncertain-1',
    original_text: 'An uncertain comment',
    sentiment: 'mixed',
    category: 'other',
    explanation: 'Context is unclear.',
    should_filter: false,
  },
];

const unresolved = {
  id: 'missing', status: 'unresolved', original_text: 'hidden wording',
  explanation: 'Missing result. Review manually.', sentiment: null, category: null,
  toxicity: null, should_filter: null, confidence: null,
};
const partial = [analyses[0], unresolved, ...analyses.slice(1)];

test('all-unresolved import stays accessible without classifying unknown language', () => {
  const row = { ...unresolved, explanation: 'Reliable English-language analysis is unavailable.' };
  assert.deepEqual(analysisCounts([row]), {total: 0, unresolved: 1, positive: 0, questions: 0, filtered: 0});
  for (const filter of ['all', 'filtered']) {
    assert.deepEqual(getCommentPresentation([row], 'all', filter, 'English').comments, [row]);
  }
  for (const mode of ['positive', 'negative', 'summary']) {
    const view = getCommentPresentation([row], mode, 'all', 'hidden');
    assert.deepEqual(view.comments, []);
    assert.deepEqual(view.summaries, []);
    assert.deepEqual(view.pending, [{position: 1, explanation: row.explanation}]);
    assert.equal(JSON.stringify(view).includes(row.original_text), false);
  }
});

for (const mode of ['positive', 'negative', 'summary']) {
  test(mode + ' keeps unresolved explanations separate and hides originals', () => {
    const view = getCommentPresentation(partial, mode);
    assert.deepEqual(view.pending, [{ position: 2, explanation: unresolved.explanation }]);
    assert.equal(JSON.stringify(view).includes(unresolved.original_text), false);
    assert.equal(view.comments.length + view.summaries.reduce((n, s) => n + s.count, 0), 4);
  });
}

test('all and community care show unresolved originals without adding flags', () => {
  assert.deepEqual(getCommentPresentation(partial, 'all').comments, partial);
  assert.deepEqual(getCommentPresentation(partial, 'all', 'filtered').comments, [unresolved, analyses[2]]);
  assert.deepEqual(getCommentPresentation(partial, 'all', 'all', 'hidden').comments, [unresolved]);
  assert.deepEqual(analysisCounts(partial), {total: 4, unresolved: 1, positive: 1, questions: 0, filtered: 1});
});

test('question and feedback filters separate pending rows from category matches', () => {
  for (const filter of ['questions', 'feedback']) {
    const view = getCommentPresentation(partial, 'all', filter);
    assert.equal(view.pending.length, 1);
    assert.equal(view.comments.includes(unresolved), false);
  }
});

test('positive view shows positive originals and only a summary of negative comments', () => {
  const view = getCommentPresentation(analyses, 'positive');
  assert.deepEqual(view.comments.map(item => item.id), ['positive-1']);
  assert.equal(view.summaries[0].count, 2);
  assert.equal(view.summaries[0].flaggedCount, 1);
  assert.deepEqual(view.summaries[0].usefulFeedback, ['The audio could be clearer.']);
  assert.equal(JSON.stringify(view.summaries).includes('A negative original comment'), false);
});

test('summary view never returns original comment text', () => {
  const view = getCommentPresentation(analyses, 'summary');
  assert.deepEqual(view.comments, []);
  assert.equal(view.summaries[0].count, 1);
  assert.equal(view.summaries[1].count, 2);
  assert.equal(view.summaries[2].count, 1);
  assert.equal(view.summaries[2].label, 'Neutral, mixed, or unclear comments, summarized');
  assert.equal(JSON.stringify(view.summaries).includes('original comment'), false);
});

test('negative view shows negative originals and summarizes positive comments', () => {
  const view = getCommentPresentation(analyses, 'negative');
  assert.deepEqual(view.comments.map(item => item.id), ['negative-1', 'negative-2']);
  assert.equal(view.summaries[0].count, 1);
  assert.equal(JSON.stringify(view.summaries).includes('A positive original comment'), false);
});
