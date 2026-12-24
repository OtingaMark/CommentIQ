import { sectionFor } from './report.js';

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
  if (!Array.isArray(rows) ||
      !Array.isArray(data.findings) || !['gemini', 'demo_rules'].includes(data.provider)) {
    throw new Error('Incomplete analysis response. Please retry.');
  }
  const ids = new Set(comments.map(item => item.id));
  if (ids.size !== comments.length) throw new Error('Duplicate source IDs. Reload this batch.');
  const byId = new Map();
  for (const row of rows) {
    if (!ids.has(row?.id) || byId.has(row.id)) throw new Error('Analysis does not match this import. Please retry.');
    byId.set(row.id, row);
  }
  const warnings = Array.isArray(data.warnings) ? data.warnings.filter(w => typeof w === 'string') : [];
  const analyses = comments.map((original, index) => {
    const row = byId.get(original.id);
    const metadata = { author: original.author, like_count: original.like_count,
      published_at: original.published_at, position: index + 1 };
    if (row && row.original_text !== original.text) throw new Error('Analysis does not match this import. Please retry.');
    if (!row || !['classified', 'unresolved'].includes(row.status) ||
        [row.explanation, row.useful_feedback, row.safe_rewrite, row.suggested_reply]
          .some(value => value != null && typeof value !== 'string') ||
        (row.status === 'classified' && (!['positive','negative','neutral','mixed'].includes(row.sentiment)
          || typeof row.category !== 'string' || !row.category.trim()
          || !['none','low','medium','high'].includes(row.toxicity) || typeof row.should_filter !== 'boolean'))) {
      warnings.push('Missing or invalid assessment for comment ' + (index + 1) + '. Review manually.');
      return { ...metadata, id: original.id, original_text: original.text, status: 'unresolved',
        explanation: 'Assessment unavailable. Review the original or retry.' };
    }
    if (row.status === 'unresolved') {
      return { ...metadata, id: row.id, original_text: original.text, status: row.status,
        explanation: typeof row.explanation === 'string' && !row.explanation.includes(original.text)
          ? row.explanation : 'No reliable interpretation. Review the original manually.' };
    }
    return { ...row, ...metadata };
  });
  const verified = validateFindings(data.findings, analyses);
  const pending = analyses.filter(row => row.status === 'unresolved');
  if (pending.length) {
    const unknown = verified.groups.find(group => group.key === 'unknown');
    if (unknown) unknown.evidence_ids = pending.map(row => row.id);
    else verified.groups.push({key:'unknown', label:'Unresolved comments', priority:2,
      suggestion:'Review the context before drawing conclusions.', evidence_ids:pending.map(row => row.id)});
  }
  return { ...data, analyses, findings: verified.groups, warnings: [...new Set([...warnings, ...verified.warnings])],
    moderation_note: typeof data.moderation_note === 'string' ? data.moderation_note : '',
    submitted_count: analyses.length, total_comments: analyses.length - pending.length,
    unresolved_count: pending.length, filtered_count: analyses.filter(row => row.should_filter).length };
}

export function validateFindings(findings, analyses) {
  const rows = new Map(analyses.filter(row => typeof row?.id === 'string' && row.id.trim()).map(row => [row.id, row]));
  const groups = [], warnings = [];
  const keys = new Set();
  for (const group of Array.isArray(findings) ? findings : []) {
    if (!group || ![group.key, group.label, group.suggestion].every(v => typeof v === 'string' && v.trim())
        || keys.has(group.key) || !Array.isArray(group.evidence_ids)) {
      warnings.push('An invalid or duplicate finding was withheld.');
      continue;
    }
    const valid = [...new Set(group.evidence_ids.filter(id => rows.has(id) &&
      (rows.get(id).status === 'unresolved') === (group.key === 'unknown')))];
    if (!valid.length) {
      warnings.push('A finding was withheld because no supporting comments could be verified.');
      continue;
    }
    if (valid.length !== group.evidence_ids.length) {
      warnings.push('Incomplete evidence for “' + group.label + '”. Missing, invalid or duplicate references were excluded.');
    }
    keys.add(group.key);
    groups.push({ ...group, evidence_ids: valid });
  }
  for (const group of groups) {
    if (!groups.some(other => other !== group && other.label === group.contrast)) group.contrast = null;
  }
  return { groups, warnings: [...new Set(warnings)] };
}

export function decisionKey(group) {
  return JSON.stringify([group.key, group.evidence_ids]);
}

export function selectFindings(groups, filter, decisions) {
  return groups.filter(group => {
    if (filter === 'filtered') return ['unknown', 'urgent', 'care', 'promotion'].includes(group.key);
    if (filter === 'questions') return group.key.startsWith('request-') || ['questions', 'auth', 'postgres', 'requests'].includes(group.key);
    if (filter === 'improvements') return sectionFor(group.key) === 'changes';
    if (filter === 'feedback') return ['changes', 'requests'].includes(sectionFor(group.key)) && group.key !== 'questions';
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

export function protectedRow(row) {
  return row.status === 'unresolved' || row.should_filter || ['medium', 'high'].includes(row.toxicity);
}

export function sectionView(result, filter, decisions, mode, query) {
  const text = query.trim().toLowerCase();
  const section = reviewRows(result, filter, decisions, mode);
  const selected = selectFindings(result.findings, filter, decisions);
  const matches = new Set();
  for (const row of section) {
    const readable = !protectedRow(row) && (mode === 'all' || row.sentiment === mode);
    const fields = [row.category?.replaceAll('_', ' '), row.sentiment, row.status,
      readable ? row.original_text : '', row.status === 'unresolved' ? row.explanation : ''];
    if (!text || fields.some(value => value?.toLowerCase().includes(text))) matches.add(row.id);
  }
  // A matching row brings its entire finding into view, without cascading
  // into unrelated groups through other shared evidence.
  const groups = selected.filter(group => !text || group.label.toLowerCase().includes(text)
    || group.evidence_ids.some(id => matches.has(id)));
  for (const group of groups) for (const id of group.evidence_ids) matches.add(id);
  return { groups, rows: section.filter(row => matches.has(row.id)), sectionSize: section.length, searching: !!text };
}

export function validCompletion(note) {
  return (note.match(/[a-z]+/gi) || []).length >= 2 && note.trim().length >= 8;
}

export function updateDecision(decisions, group, state, note) {
  const next = { ...decisions };
  const key = decisionKey(group);
  if (state === 'Clear') delete next[key];
  else if (state !== 'Addressed' || validCompletion(note)) next[key] = { state, note: note.trim() };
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
