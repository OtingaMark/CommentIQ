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

export function analysisCounts(rows) {
  const classified = rows.filter(row => row.status !== 'unresolved');
  return {
    total: classified.length,
    unresolved: rows.length - classified.length,
    positive: classified.filter(row => row.sentiment === 'positive').length,
    questions: classified.filter(row => row.category === 'question').length,
    filtered: classified.filter(row => row.should_filter).length,
  };
}

export function getCommentPresentation(rows, mode, filter = 'all', query = '') {
  const view = readingMode(rows.filter(row => row.status !== 'unresolved'), mode);
  const showReview = mode === 'all' && ['all', 'filtered'].includes(filter);
  const originals = mode === 'all' ? rows : view.comments;
  const comments = originals.filter(item => {
    const unresolved = item.status === 'unresolved';
    if (unresolved && !showReview) return false;
    const labels = unresolved ? 'unresolved ' + item.explanation : item.category + ' ' + item.sentiment;
    if (!(item.original_text + ' ' + labels).toLowerCase().includes(query.toLowerCase())) return false;
    if (filter === 'filtered') return unresolved || item.should_filter;
    if (filter === 'feedback') return item.category === 'constructive_criticism' || item.useful_feedback;
    if (filter === 'questions') return item.category === 'question';
    return true;
  });
  const pending = showReview ? [] : rows.flatMap((item, index) =>
    item.status === 'unresolved' ? [{ position: index + 1, explanation: item.explanation }] : []);
  return { comments, summaries: view.summaries, pending };
}

function readingMode(analyses, mode) {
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
