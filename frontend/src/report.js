export function sectionFor(key) {
  if (key === 'praise' || key.startsWith('praise-')) return 'appreciation';
  if (['urgent', 'promotion', 'care', 'unknown'].includes(key)) return 'care';
  if (['questions', 'auth', 'postgres', 'requests'].includes(key) || key.startsWith('request-')) return 'requests';
  return 'changes';
}

const count = n => n + (n === 1 ? ' comment' : ' comments');
const unique = groups => new Set(groups.flatMap(g => g.evidence_ids)).size;

// Only verified, batch-wide groups enter this summary. Never include original text.
export function highlights(groups) {
  const inSection = section => groups.filter(g => sectionFor(g.key) === section)
    .sort((a,b) => b.evidence_ids.length - a.evidence_ids.length);
  const find = key => groups.find(g => g.key === key);
  const praise = inSection('appreciation')[0];
  const issue = inSection('changes')[0];
  const request = inSection('requests').find(g => g.key !== 'questions');
  const question = find('questions');
  const pending = find('unknown');
  const safety = inSection('care').filter(g => g.key !== 'unknown');
  const size = group => count(group.evidence_ids.length);
  const message = {
    'praise-clarity': 'praised the way the topic was explained',
    'praise-example': 'praised examples or demonstrations',
    'praise-audio': 'praised the sound',
    praise: 'expressed appreciation without a clear reason',
  };
  const ideas = {
    auth: 'asked about login or authentication. Consider a step-by-step login tutorial.',
    postgres: 'requested PostgreSQL coverage. Consider a worked example.',
  };
  return {
    appreciation: praise && size(praise) + ' ' + (message[praise.key] || 'expressed appreciation') + '.',
    changes: find('quiet') && find('loud')
      ? 'Volume feedback differs. Too quiet in ' + size(find('quiet')) + ', too loud in ' + size(find('loud')) + '. Compare sections.'
      : issue && issue.label + ' (' + size(issue) + ').',
    requests: [request && size(request) + ' ' + (ideas[request.key] || 'asked for more content. Check the details before planning a video.'),
      question && 'Check replies to ' + question.evidence_ids.length + (question.evidence_ids.length === 1 ? ' question.' : ' questions.')].filter(Boolean).join(' '),
    care: [safety.length && (find('urgent') ? 'Review possible serious harm first. ' : '') +
      'Review ' + count(unique(safety)) + ' for possible ' + safety.map(g =>
        ({care:'attacks', promotion:'promotion', urgent:'serious harm'})[g.key]).join(' or ') + '.',
      pending && size(pending) + (pending.evidence_ids.length === 1 ? ' needs' : ' need') + ' interpretation.'].filter(Boolean).join(' '),
  };
}
