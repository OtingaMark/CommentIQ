export function parsePaste(value) {
  const lines = value.split(/\r?\n/).filter(line => line.trim());
  if (!lines.length || lines.length > 100) throw new Error('Paste 1 to 100 nonblank lines.');
  if (lines.some(line => [...line].length > 5000)) throw new Error('Each comment can have up to 5,000 characters.');
  return lines.map((text, index) => ({ id: 'pasted-' + (index + 1), text }));
}

export function analysisRequest(comments, localOnly = true) {
  return {comments: comments.map(({id, text}) => ({id, text})), local_only: localOnly !== false};
}

export async function checkBackend(api, signal, request = fetch) {
  const response = await request(api + '/api/health', {signal, cache: 'no-store'});
  const health = response.ok && await response.json().catch(() => null);
  if (health?.analysis_contract !== 2) {
    throw new Error('Incompatible backend. Stop duplicate servers and restart CommentIQ. No comments submitted.');
  }
}

export function bindAnalysis(data, comments, localOnly = true) {
  if (data?.provider !== (localOnly ? 'demo_rules' : 'gemini')) {
    throw new Error('Unexpected analysis provider. Check the backend before retrying.');
  }
  const rows = data?.analyses;
  if (!Array.isArray(rows) || rows.length !== comments.length ||
      !Array.isArray(data.findings) || !['gemini', 'demo_rules'].includes(data.provider)) {
    throw new Error('Incomplete analysis response. Please retry.');
  }
  const ids = new Set(comments.map(item => item.id));
  if (ids.size !== comments.length || data.findings.some(group =>
      !Array.isArray(group.evidence_ids) || !group.evidence_ids.length ||
      group.evidence_ids.some(id => !ids.has(id)) ||
      new Set(group.evidence_ids).size !== group.evidence_ids.length)) {
    throw new Error('Evidence could not be verified. Please retry.');
  }
  const analyses = rows.map((row, index) => {
    const original = comments[index];
    if (row?.id !== original.id || row.original_text !== original.text ||
        !['classified', 'unresolved'].includes(row.status)) {
      throw new Error('Analysis does not match this import. Please retry.');
    }
    return { ...row, author: original.author, like_count: original.like_count,
      published_at: original.published_at, position: index + 1 };
  });
  return { ...data, analyses };
}

export function decisionKey(group) {
  return JSON.stringify([group.key, group.evidence_ids]);
}

export function selectFindings(groups, filter, decisions) {
  return groups.filter(group => {
    if (filter === 'filtered') return ['unknown', 'urgent', 'care', 'promotion'].includes(group.key);
    if (filter === 'questions') return ['questions', 'auth', 'postgres', 'requests'].includes(group.key);
    if (filter === 'feedback') return !['unknown', 'urgent', 'care', 'promotion', 'questions', 'praise'].includes(group.key);
    if (filter === 'follow') return Boolean(decisions[decisionKey(group)]);
    return true;
  });
}

// Provider-generated prose can quote any comment in a batch. Keep it out
// of protected views, even if it came from another row's explanation.
export function reviewRows(result, filter, decisions, mode) {
  if (!result) return [];
  const selected = selectFindings(result.findings, filter, decisions);
  const ids = new Set(selected.flatMap(group => group.evidence_ids));
  const rows = filter === 'all' ? result.analyses : result.analyses.filter(row => ids.has(row.id));
  if (result.provider !== 'gemini' || mode === 'all') return rows;
  return rows.map(row => row.status === 'unresolved' ? row : {
    ...row, explanation: null, useful_feedback: null, safe_rewrite: null, suggested_reply: null,
  });
}

export function updateDecision(decisions, group, state, note) {
  const next = { ...decisions };
  const key = decisionKey(group);
  if (state === 'Clear') delete next[key];
  else if (state !== 'Addressed' || note.trim()) next[key] = { state, note: note.trim() };
  return next;
}

export async function copyDraft(text, clipboard) {
  if (!text.trim()) return 'Enter a message first.';
  try {
    await clipboard.writeText(text);
    return 'Copied. Nothing was published.';
  } catch {
    return 'Copy failed. Select the message and copy it manually.';
  }
}
