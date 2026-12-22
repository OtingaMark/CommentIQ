import React, { useState } from 'react';
import Draft from './Draft.jsx';
import { decisionKey, selectFindings, updateDecision, validateFindings, validCompletion } from './workspace.js';

function Evidence({ row }) {
  const [open, setOpen] = useState(false);
  return <li>
    <span>Comment {row.position} · {row.status === 'unresolved' ? 'Unresolved' :
      row.category.replaceAll('_', ' ')}{row.should_filter ? ' · Review suggested' : ''}
      {row.published_at && ' · ' + row.published_at.slice(0, 10)}</span>
    {row.status === 'unresolved' && <p>{row.explanation}</p>}
    <button aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? 'Hide original' : 'Reveal original'} #{row.position}
    </button>
    {open && <div className="original"><blockquote>{row.original_text}</blockquote>
      {row.status !== 'unresolved' && <p>{row.explanation}</p>}
      {row.useful_feedback && <p>Useful point · {row.useful_feedback}</p>}
      {row.safe_rewrite && <p>Suggested rewrite · {row.safe_rewrite}</p>}</div>}
  </li>;
}

function Finding({ group, rows, decision, change }) {
  const [expanded, setExpanded] = useState(false);
  const [stage, setStage] = useState(decision?.state || 'Investigating');
  const [note, setNote] = useState(decision?.note || '');
  const evidence = group.evidence_ids.map(id => rows.get(id));
  const completion = stage === 'Addressed';
  return <article className={'finding' + (group.priority === 0 ? ' urgent' : '')}>
    <div className="finding-head">
      <h3>{group.label}</h3>
      <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Close review' : 'Review evidence'} · {evidence.length} of {rows.size}
      </button>
    </div>
    <p>{group.suggestion}</p>
    {group.contrast && <p className="contrast">Another observation in this sample · {group.contrast}</p>}
    {decision && <p className="record" role="status"><strong>{decision.state}</strong> {decision.note}
      {decision.state === 'Addressed' && ' · Audience outcome unknown'}</p>}
    {expanded && <div className="review-body">
      <p>Originals may contain hostile wording. Reveal only what you want to read.</p>
      <ul>{evidence.map(row => <Evidence key={row.id} row={row}/>)}</ul>
      <form onSubmit={event => {
        event.preventDefault();
        change(stage, note);
        setExpanded(false);
      }}>
        <label>My decision<select value={stage} onChange={e => {
          if (e.target.value === 'Addressed' && stage !== 'Addressed') setNote('');
          setStage(e.target.value);
        }}>
          {['Investigating', 'Needs clarification', 'Planned', 'In progress', 'Addressed', 'Not pursuing']
            .map(state => <option key={state}>{state}</option>)}
        </select></label>
        <label>{completion ? 'What did you do? (at least two words and 8 characters)' : 'Next step or note'}
          <input value={note} maxLength={300} required={completion} onChange={e => setNote(e.target.value)}/>
        </label>
        <button disabled={completion && !validCompletion(note)}>{completion ? 'Confirm I addressed this' : 'Record decision'}</button>
        {decision && <button type="button" onClick={() => {
          change('Clear', ''); setStage('Investigating'); setNote(''); setExpanded(false);
        }}>Clear decision</button>}
      </form>
      {decision?.state === 'Addressed' && <Draft label="Write an audience update in your own words"/>}
    </div>}
  </article>;
}

export default function Briefing({ result, filter, decisions, setDecisions, source, selection }) {
  const rows = new Map(result.analyses.map(row => [row.id, row]));
  const verified = validateFindings(result.findings, result.analyses);
  const groups = selectFindings(verified.groups, filter, decisions)
    .filter(group => !selection || selection.groups.some(item => item.key === group.key));
  const heading = { all: 'Feedback briefing', questions: 'Questions and requests',
    feedback: 'Improvements and requests', filtered: 'Community care', follow: 'My follow-up' };
  return <section className="briefing" aria-label="Feedback briefing">
    <h2>{heading[filter]}</h2>
    {verified.warnings.map(message => <p key={message} role="alert">{message}</p>)}
    <p>{source} · {result.provider === 'gemini' ? 'Gemini' : 'Local demo rules'} · {rows.size} submitted
      {' · '}{result.total_comments} classified · {result.unresolved_count} unresolved · {result.filtered_count} flagged</p>
    <p>Suggested themes from this batch only. Counts are comments, may overlap and do not establish consensus.</p>
    <p>Decisions clear on reload, a new import or successful reanalysis. Decisions have no effect on YouTube.</p>
    {!groups.length && <p role="status">{selection?.searching ? 'No matching findings. Clear search to see this section.' : filter === 'follow' ?
      'No decisions yet. Review evidence in the briefing to record a next step.' :
      'No findings in this section. Return to Feedback briefing for all comments.'}</p>}
    {groups.map(group => <Finding key={decisionKey(group)} group={group} rows={rows}
      decision={decisions[decisionKey(group)]}
      change={(state, note) => setDecisions(old => updateDecision(old, group, state, note))}/>)}
  </section>;
}
