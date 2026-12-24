import React, { useState } from 'react';
import { Heart, SlidersHorizontal, MessageCircle, ShieldCheck, ArrowDownRight } from 'lucide-react';
import { highlights, sectionFor } from './report.js';
import Draft from './Draft.jsx';
import { decisionKey, selectFindings, updateDecision, validateFindings, validCompletion } from './workspace.js';

const chapters = [
  ['appreciation', 'What viewers appreciated', Heart, 'Keep'],
  ['changes', 'What needs improvement', SlidersHorizontal, 'Check'],
  ['requests', 'Questions & follow-up content', MessageCircle, 'Respond'],
  ['care', 'Community care', ShieldCheck, 'Review'],
];

export function Overview({result}) {
  const lines = highlights(validateFindings(result.findings, result.analyses).groups);
  return <section className="overview" aria-label="Audience summary">
    {chapters.map(([key, , Icon, verb]) => lines[key] &&
      <a key={key} href={'#chapter-' + key} className={key}>
        <strong><Icon size={18}/>{verb}</strong><span>{lines[key]}</span><ArrowDownRight size={17}/>
      </a>)}
    {!Object.values(lines).some(Boolean) && <p>No supported themes yet. Review the comments individually.</p>}
  </section>;
}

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
      <div>
      {sectionFor(group.key) === 'requests' && <small>{group.key === 'questions' ? 'Reply first' : 'Direct request'}</small>}
      {group.key === 'unknown' && <small>Unresolved · no safety judgement</small>}
      {group.key === 'disagree' && <small>Different viewpoint</small>}
      <h3>{group.label}</h3></div>
      <p>{group.suggestion}</p>
      <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Close review' : 'Review evidence'} · {evidence.length} of {rows.size}
      </button>
    </div>
    {group.contrast && <p className="contrast">Contrasting feedback · {group.contrast}</p>}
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
  return <section className="briefing" aria-label="Feedback briefing">
    {verified.warnings.map(message => <p key={message} role="alert">{message}</p>)}
    <p className="fine">Counts can overlap. Decisions stay on this page until reload, import or successful reanalysis. Nothing changes on YouTube.</p>
    {!groups.length && <p role="status">{selection?.searching ? 'No matching findings. Clear search to see this section.' : filter === 'follow' ?
      'No decisions yet. Review evidence in the briefing to record a next step.' :
      'No findings in this section. Return to Feedback briefing for all comments.'}</p>}
    {chapters.map(([key, title, Icon]) => {
      const items = groups.filter(group => sectionFor(group.key) === key);
      if (!items.length && (filter !== 'all' || selection?.searching)) return null;
      return <section className={'chapter ' + key} id={'chapter-' + key} key={key}>
        <h2><Icon size={21}/>{title}</h2>
        {!items.length && <p>No matching evidence in this batch.</p>}
        {items.map(group => <Finding key={decisionKey(group)} group={group} rows={rows}
      decision={decisions[decisionKey(group)]}
      change={(state, note) => setDecisions(old => updateDecision(old, group, state, note))}/>)}
      </section>;
    })}
  </section>;
}
