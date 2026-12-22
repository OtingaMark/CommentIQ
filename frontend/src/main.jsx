import React, { useMemo, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, BarChart3, Check, CircleHelp, Heart, Lightbulb, MessageCircle, Play, RefreshCw, ShieldCheck, Sparkles, Upload, Youtube, AlertTriangle, Search, X } from 'lucide-react';
import { analysisCounts, getCommentPresentation } from './commentViews.js';
import Draft from './Draft.jsx';
import Briefing from './Briefing.jsx';
import { analysisRequest, bindAnalysis, checkBackend, parsePaste, protectedRow, sectionView } from './workspace.js';
import './styles.css';
import './briefing.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const samples = [
  { id: 'demo-1', author: 'Amina K.', text: 'This tutorial finally made database normalization make sense. Thank you!', like_count: 24 },
  { id: 'demo-2', author: 'Brian M.', text: 'Could you make a follow-up showing how this works with PostgreSQL?', like_count: 13 },
  { id: 'demo-3', author: 'Viewer 03', text: 'You suck, the audio is too quiet and the explanation is confusing.', like_count: 2 },
  { id: 'demo-4', author: 'Njeri W.', text: 'The sound is a little low on my phone. Please improve the audio in the next video.', like_count: 8 },
  { id: 'demo-5', author: 'TechDaily', text: 'DM me for guaranteed 10x crypto returns. WhatsApp me now!', like_count: 0 },
  { id: 'demo-6', author: 'Kelvin', text: 'Please cover API authentication and rate limiting next!', like_count: 17 },
  { id: 'demo-7', author: 'Lydia', text: 'I love how you explain difficult topics in simple language.', like_count: 31 },
  { id: 'demo-8', author: 'Sam', text: 'I disagree with the approach in minute 4. A queue would be more reliable here.', like_count: 5 },
  { id: 'demo-9', author: 'Viewer 09', text: 'Can you show login with a working example next?', like_count: 3 },
  { id: 'demo-10', author: 'Viewer 10', text: 'Interesting...', like_count: 0 },
  { id: 'demo-11', author: 'Viewer 11', text: 'The audio is too loud in the intro on headphones.', like_count: 1 },
  { id: 'demo-12', author: 'Viewer 12', text: 'Why do you use two tables here?', like_count: 2 },
];

function App() {
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  if (!ageConfirmed) return <div className="age-gate"><div className="age-card"><div className="brand-mark age-mark"><Activity size={20}/></div><div className="eyebrow"><ShieldCheck size={14}/> RESPONSIBLE ACCESS</div><h2>Built for adult professional creators.</h2><p>CommentIQ's AI-powered workspace is intended for people aged 18 or older using it for professional or business creator work.</p><button className="primary-button" onClick={() => setAgeConfirmed(true)}><Check size={15}/> I am 18+ and using this professionally</button><small>For this demo, use public or synthetic comments only. Do not submit sensitive, confidential or personal information through an unpaid AI API key.</small><a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Gemini API terms</a></div></div>;
  return <Workspace/>;
}

export function Workspace() {
  const [comments, setComments] = useState(samples);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [viewMode, setViewMode] = useState('summary');
  const [retryLocal, setRetryLocal] = useState(null);
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('Synthetic sample comments');
  const [videoUrl, setVideoUrl] = useState('');
  const [paste, setPaste] = useState('');

  const analyses = result?.analyses || [];
  const counts = useMemo(() => analysisCounts(analyses), [analyses]);
  const [localOnly, setLocalOnly] = useState(true);
  const [decisions, setDecisions] = useState({});
  const [importError, setImportError] = useState('');
  const [warnings, setWarnings] = useState([]);
  const [revision, setRevision] = useState(0);
  const dialog = useRef(null);
  const request = useRef(null);
  const selection = useMemo(() => result && sectionView(result, filter, decisions, viewMode, query),
    [result, filter, decisions, viewMode, query]);
  const presentation = getCommentPresentation(selection?.rows || [], viewMode);
  const visible = presentation.comments;
  const viewKey = JSON.stringify([revision, filter, viewMode, query]);

  function cancel() {
    request.current?.abort();
    request.current = null;
    setBusy(false);
  }

  function replaceBatch(items, name, notices = []) {
    cancel();
    setComments(items); setSource(name); setWarnings(notices);
    setLocalOnly(true);
    setResult(null); setDecisions({}); setError(''); setRetryLocal(null);
    setFilter('all'); setViewMode('summary'); setQuery('');
    setVideoUrl(''); setPaste(''); setImportError('');
    dialog.current?.close();
  }

  async function run(kind, payload, onSuccess) {
    cancel();
    const controller = new AbortController();
    request.current = controller;
    setBusy(kind);
    setError(''); setImportError('');
    const timer = setTimeout(() => controller.abort(), kind === 'import' ? 90000 : 45000);
    try {
      const path = kind === 'import' ? '/api/youtube/import' : '/api/analyze';
      if (kind !== 'import') await checkBackend(API, controller.signal);
      const response = await fetch(API + path, { method: 'POST', signal: controller.signal,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => null);
      if (request.current !== controller) return;
      if (!response.ok || !data) throw new Error(typeof data?.detail === 'string'
        ? data.detail : 'No usable response. Please retry.');
      onSuccess(data);
    } catch (e) {
      if (request.current !== controller) return;
      const report = kind === 'import' ? setImportError : setError;
      report(controller.signal.aborted ? 'The request timed out. Retry or use a smaller batch.'
        : e instanceof TypeError ? 'Could not reach CommentIQ. Check your connection and backend, then retry.' : e.message);
    } finally {
      clearTimeout(timer);
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }

  function analyze() {
    if (Object.keys(decisions).length && !window.confirm('A successful new analysis will clear these decisions. Continue?')) return;
    const payload = analysisRequest(comments, localOnly);
    setRetryLocal(localOnly);
    setLocalOnly(true);
    run(localOnly ? 'local' : 'gemini', payload, data => {
      setResult(bindAnalysis(data, comments, payload.local_only)); setDecisions({});
      setRevision(old => old + 1);
      setRetryLocal(null);
      setViewMode('summary'); setFilter('all'); setQuery('');
    });
  }

  function openView(mode) {
    setViewMode(mode);
    document.getElementById('comment-review')?.scrollIntoView();
  }

  function navigate(nextFilter) {
    setViewMode('summary'); setFilter(nextFilter); setQuery('');
    document.querySelector('.briefing')?.scrollIntoView();
  }

  function importYouTube() {
    run('import', {video_url: videoUrl.trim(), max_comments: 100}, data => {
      if (!Array.isArray(data.video_comments) || !data.video_comments.length || !data.video_id)
        throw new Error('No usable comments. Check the link and retry.');
      replaceBatch(data.video_comments, 'YouTube · ' + data.video_id + ' · top-level comments', data.warnings);
    });
  }

  function importPasted() {
    try { replaceBatch(parsePaste(paste), 'Pasted comments'); }
    catch (e) { setImportError(e.message); }
  }


  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Activity size={19}/></div><span>comment<span className="brand-iq">IQ</span></span></div>
      <div className="workspace-label">WORKSPACE</div>
      {[
        ['all', 'Feedback briefing', BarChart3],
        ['questions', 'Questions & requests', MessageCircle],
        ['feedback', 'Improvements', Lightbulb],
        ['filtered', 'Community care', ShieldCheck],
        ['follow', 'My follow-up', Check],
      ].map(([key, label, Icon]) => <button key={key} aria-label={label} title={label}
        className={'nav-item ' + (filter === key ? 'active' : '')} disabled={!result}
        aria-current={filter === key ? 'page' : undefined} onClick={() => navigate(key)}>
        <Icon size={17}/> {label}</button>)}
    </aside>

    <main className="main-content">
      <div className="page-wrap">
        <section className="hero-row"><div><div className="eyebrow"><Sparkles size={14}/> AUDIENCE INTELLIGENCE</div><h1>Audience feedback</h1><p className="subhead">Review a sample, inspect the evidence and choose a next step.</p></div><button className="primary-button" disabled={Boolean(busy)} onClick={() => dialog.current.showModal()}><Upload size={16}/> Import comments</button></section>

        <p className="scope-note">English comments only. Mixed or unclear wording may need your review.
          Local rules keep analysis on this backend. Optional Gemini processing sends comment IDs and text to Google.</p>
        <label className="provider-choice"><input type="checkbox" disabled={Boolean(busy)} checked={!localOnly}
          onChange={e => setLocalOnly(!e.target.checked)}/> Use Gemini once · send IDs and text to Google</label>
        <p role="status">{busy === 'gemini' ? 'Requesting Gemini analysis…' :
          busy === 'local' ? 'Applying local rules…' :
          localOnly ? 'Next analysis · Local rules only' : 'Next analysis · Gemini (Google)'}</p>
        {error && retryLocal === false && <p>Gemini did not complete. Select Gemini again to retry, or choose local analysis.</p>}
        {warnings.map(warning => <p key={warning} className="analysis-warning" role="status">{warning}</p>)}
        <section className="source-strip"><div className="source-left"><div className="source-icon"><Youtube size={18}/></div><div><strong>{source}</strong><small>{comments.length} {comments.length === 1 ? 'comment' : 'comments'} ready for analysis</small></div></div><div className="source-actions"><button className="text-button" disabled={Boolean(busy)} onClick={() => {
          if (!Object.keys(decisions).length || window.confirm('Load the sample and clear your decisions?'))
            replaceBatch(samples, 'Synthetic sample comments');
        }}><RefreshCw size={14}/> Load sample</button><button className="analyze-button" onClick={() => analyze()} disabled={Boolean(busy) || !comments.length}>{busy && busy !== 'import' ? <><span className="spinner"/> Analysing</> : <><Sparkles size={15}/> Analyse comments</>}</button></div></section>
        {error && <div className="error-banner" role="alert"><AlertTriangle size={16}/><span>{error}</span>{retryLocal && localOnly && <button className="retry-button" onClick={() => analyze()} disabled={Boolean(busy)}>Retry locally</button>}<button aria-label="Dismiss error" onClick={() => { setError(''); setRetryLocal(null); }}><X size={15}/></button></div>}

        {!result ? <section className="empty-state">
          <h2>Start with a protected briefing</h2>
          <p>Review possible issues, questions and requests before revealing any original comments.</p>
          <button className="primary-button" onClick={analyze} disabled={Boolean(busy)}>
            <Play size={15}/> {busy && busy !== 'import' ? 'Analysing…' : 'Prepare briefing'}
          </button>
        </section> : <>
          <section className="metric-grid">
            <Metric label="COMMENTS CLASSIFIED" value={counts.total} icon={<MessageCircle size={17}/>} tone="blue" hint={`Of ${analyses.length} submitted`}/>
            <Metric label="POSITIVE SENTIMENT" value={counts.positive} icon={<Heart size={17}/>} tone="green" hint="Classified comments only"/>
            <Metric label="QUESTION LABELS" value={counts.questions} icon={<CircleHelp size={17}/>} tone="purple" hint="Reply status unknown"/>
            <Metric label="FLAGGED FOR REVIEW" value={counts.filtered} icon={<ShieldCheck size={17}/>} tone="orange" hint="Not automatically deleted"/>
          </section>
          {result.warnings?.length > 0 && <section className="analysis-warning" role="status">
            <strong>{counts.unresolved ? 'Some comments need human review' : 'Analysis notice'}</strong>
            {result.warnings.map(message => <p key={message}>{message}</p>)}
          </section>}
          <div className="section-search">
            <label><Search size={15}/> Search findings and visible comments
              <input type="search" value={query} onChange={e => setQuery(e.target.value)}/>
            </label>
            {query && <button onClick={() => setQuery('')}>Clear search</button>}
            <p role="status">{selection.rows.length} comments in view · {selection.sectionSize} in section · {analyses.length} submitted</p>
            <small>Matches include all evidence for a finding. Hidden original wording is excluded from search.</small>
          </div>
          <Briefing key={viewKey} selection={selection} result={result} filter={filter} decisions={decisions}
            setDecisions={setDecisions} source={source}/>
          <section className="panel comments-panel" id="comment-review"><div className="panel-heading comments-heading"><div><div className="panel-kicker">COMMENT REVIEW</div><h3>Choose what you want to read</h3><p className="panel-sub">Negative sentiment is not the same as harmful content. Original comments stay hidden in summary views.</p></div></div>
            {filter !== 'all' && <button className="text-button" onClick={() => navigate('all')}>Clear section filter</button>}
            <div className="view-options" role="group" aria-label="Comment display">
              <button aria-pressed={viewMode === 'positive'} className={viewMode === 'positive' ? 'selected' : ''} onClick={() => openView('positive')}>Positive first</button>
              <button aria-pressed={viewMode === 'summary'} className={viewMode === 'summary' ? 'selected' : ''} onClick={() => openView('summary')}>Summaries only</button>
              <button aria-pressed={viewMode === 'negative'} className={viewMode === 'negative' ? 'selected' : ''} onClick={() => openView('negative')}>Negative first</button>
              <button aria-pressed={viewMode === 'all'} className={viewMode === 'all' ? 'selected' : ''} onClick={() => openView('all')}>All comments</button>
            </div>
            <div className="view-description">{viewMode === 'positive'
              ? 'Showing positive originals. Negative comments are summarized with their explanations; their original wording is hidden.'
              : viewMode === 'negative'
                ? 'Showing negative originals and their explanations. Positive comments are summarized. Negative does not mean toxic.'
                : viewMode === 'summary'
                  ? 'Original wording is hidden. Review the labels below or reveal individual comments in the briefing.'
                  : 'Flagged and unresolved originals stay concealed until you reveal them.'}</div>
            {presentation.pending.length > 0 && <section className="analysis-warning" aria-label="Unresolved comments">
              <strong>Unresolved ({presentation.pending.length})</strong>
              <p>Choose All comments and reveal individual originals. Their sentiment and safety are unknown.</p>
              {presentation.pending.map(row => <p key={row.position}>Comment {row.position}. {row.explanation}</p>)}
            </section>}
            {presentation.summaries.map(summary => <SentimentSummary key={summary.sentiment} summary={summary}/>)}
            <div className="comment-list">{visible.length ? visible.map(item => <CommentCard key={JSON.stringify([viewKey, item.id])} item={item}/>) : (!query && (presentation.summaries.length || presentation.pending.length)) ? null : <div className="no-results">{query ? 'No visible comments match your search.' : viewMode === 'positive' ? 'No positive comments in this set.' : viewMode === 'negative' ? 'No negative comments in this set.' : 'No comments match this view.'}</div>}</div>
            <div className="moderation-note"><ShieldCheck size={15}/>{result.moderation_note}</div>
          </section>
        </>}
        <footer className="footer"><span>CommentIQ <span className="footer-dot">·</span> Built for healthier conversations</span><span>AI can make mistakes. Human review matters.</span></footer>
      </div>
    </main>
    <dialog className="modal import-dialog" ref={dialog} aria-labelledby="import-heading"
      onClose={() => { if (busy === 'import') cancel(); setImportError(''); }}>
      <div className="modal-head">
        <h2 id="import-heading">Import comments</h2>
        <button className="icon-button" aria-label="Close import" onClick={() => dialog.current.close()}><X size={18}/></button>
      </div>
      <p>English only · Up to 100 comments. A new import clears decisions from this batch.</p>
      {importError && <p className="error-banner" role="alert">{importError}</p>}
      <label>YouTube video URL or ID
        <input value={videoUrl} onChange={e => setVideoUrl(e.target.value)}/>
      </label>
      <button className="secondary-button" onClick={importYouTube} disabled={Boolean(busy) || !videoUrl.trim()}>
        {busy === 'import' ? 'Importing…' : 'Fetch public comments'}
      </button>
      <div className="or-divider">OR</div>
      <label>Paste one comment per line
        <textarea rows={6} value={paste} onChange={e => setPaste(e.target.value)}/>
      </label>
      <button className="secondary-button" onClick={importPasted} disabled={Boolean(busy) || !paste.trim()}>Use pasted comments</button>
    </dialog>
  </div>;
}

function Metric({ label, value, icon, tone, hint }) { return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className={`metric-icon ${tone}`}>{icon}</span></div><div className="metric-value">{value}</div><div className="metric-hint">{hint}</div></div>; }
function SentimentSummary({ summary }) {
  if (!summary.count) return null;
  const categories = Object.entries(summary.categories);
  return <section className={`sentiment-summary summary-${summary.sentiment}`} aria-label={summary.label}>
    <div className="summary-heading"><strong>{summary.label}</strong><span>{summary.count} comments{summary.flaggedCount ? ` · ${summary.flaggedCount} suggested for review` : ''}</span></div>
    <div className="summary-categories">{categories.map(([category, count]) => <span key={category}>{category}: {count}</span>)}</div>
    {summary.usefulFeedback.map((feedback, index) => <p className="summary-feedback" key={`feedback-${index}`}>Useful point: {feedback}</p>)}
    {summary.explanations.map((explanation, index) => <p className="summary-explanation" key={`explanation-${index}`}>{explanation}</p>)}
  </section>;
}
function CommentCard({ item }) {
  const [showOriginal, setShowOriginal] = useState(false);
  const [revealed, setRevealed] = useState(false);
  if (protectedRow(item) && !revealed) {
    const unknown = item.status === 'unresolved';
    return <article className="comment-card unresolved">
      <div className="comment-body">
        <strong>{unknown ? 'Unresolved · No safety assessment' : 'Review suggested · Original hidden'}</strong>
        <p>{unknown ? item.explanation : 'Inspect the source wording only when ready.'}</p>
        <button aria-expanded="false" onClick={() => setRevealed(true)}>Reveal comment #{item.position}</button>
      </div>
    </article>;
  }
  const hide = revealed && <button aria-expanded="true" onClick={() => setRevealed(false)}>Hide comment #{item.position}</button>;
  if (item.status === 'unresolved') return <article className="comment-card unresolved">
    <div className="comment-body">{hide}<p>{item.explanation}</p><p className="comment-text">{item.original_text}</p></div>
  </article>;
  const categoryLabels = { praise: 'Praise', constructive_criticism: 'Constructive feedback', question: 'Question', content_request: 'Content request', spam: 'Spam', abusive: 'Abusive', other: 'Other' };
  return <article className={`comment-card ${item.should_filter ? 'flagged' : ''}`}><div className="comment-body">{hide}<div className="comment-meta"><strong>{item.author || 'Comment ' + item.position}</strong>{item.like_count != null && <span>{item.like_count} likes</span>}<div className="tag-group"><span className={`tag sentiment-${item.sentiment}`}>{item.sentiment}</span><span className="tag category-tag">{categoryLabels[item.category] || item.category}</span><span className="tag safety-tag">Safety: {item.toxicity || 'uncertain'}</span>{item.should_filter && <span className="tag tag-warning"><ShieldCheck size={11}/> Review suggestion</span>}</div></div><p className="comment-text">{item.original_text}</p>{item.useful_feedback && <div className="feedback-box"><div className="feedback-label"><Lightbulb size={13}/> USEFUL SIGNAL PRESERVED</div><p>{item.useful_feedback}</p>{item.safe_rewrite && <button className="rewrite-toggle" onClick={() => setShowOriginal(!showOriginal)}>{showOriginal ? 'Hide' : 'Show'} respectful rewrite</button>}{showOriginal && item.safe_rewrite && <div className="rewrite-text">“{item.safe_rewrite}”</div>}</div>}{item.suggested_reply && <Draft initial={item.suggested_reply} label="Suggested reply · edit before copying"/>}{item.explanation && <div className="comment-explanation">{item.explanation}</div>}</div></article>;
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<App/>);
