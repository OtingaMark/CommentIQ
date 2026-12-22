const CATEGORY_LABELS = {
  praise: 'Praise',
  constructive_criticism: 'Constructive feedback',
  question: 'Question',
  content_request: 'Content request',
  spam: 'Spam',
  abusive: 'Abusive',
  other: 'Other',
};

function summarize(items, sentiment, label) {
  const categories = items.reduce((counts, item) => {
    const category = CATEGORY_LABELS[item.category] || 'Other';
    counts[category] = (counts[category] || 0) + 1;
    return counts;
  }, {});
  const explanations = [...new Set(items.map(item => item.explanation).filter(Boolean))];

  return {
    sentiment,
    label,
    count: items.length,
    flaggedCount: items.filter(item => item.should_filter).length,
    categories,
    explanations,
    usefulFeedback: [...new Set(items.map(item => item.useful_feedback).filter(Boolean))],
  };
}

export function getCommentPresentation(analyses, mode) {
  const positive = analyses.filter(item => item.sentiment === 'positive');
  const negative = analyses.filter(item => item.sentiment === 'negative');
  const other = analyses.filter(item => item.sentiment !== 'positive' && item.sentiment !== 'negative');
  const otherSummary = summarize(other, 'other', 'Neutral, mixed, or unclear comments, summarized');

  if (mode === 'positive') {
    return {
      comments: positive,
      summaries: [
        summarize(negative, 'negative', 'Negative comments, summarized'),
        otherSummary,
      ].filter(summary => summary.count),
    };
  }
  if (mode === 'negative') {
    return {
      comments: negative,
      summaries: [
        summarize(positive, 'positive', 'Positive comments, summarized'),
        otherSummary,
      ].filter(summary => summary.count),
    };
  }
  if (mode === 'summary') {
    return {
      comments: [],
      summaries: [
        summarize(positive, 'positive', 'Positive comments'),
        summarize(negative, 'negative', 'Negative comments'),
        otherSummary,
      ].filter(summary => summary.count),
    };
  }
  return { comments: analyses, summaries: [] };
}
