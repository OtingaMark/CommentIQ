import test from 'node:test';
import assert from 'node:assert/strict';
import { getCommentPresentation } from './commentViews.js';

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
