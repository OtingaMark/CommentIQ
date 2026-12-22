import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowUpRight, BarChart3, Check, ChevronDown, CircleHelp, Heart, Lightbulb, MessageCircle, MessageSquareText, Play, RefreshCw, ShieldCheck, Sparkles, Upload, Youtube, AlertTriangle, Search, X } from 'lucide-react';
import { analysisCounts, getCommentPresentation } from './commentViews.js';
import './styles.css';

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
];

function App() {
  const [comments, setComments] = useState(samples);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [viewMode, setViewMode] = useState('positive');
  const [retryItems, setRetryItems] = useState(null);
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('sample');
  const [videoUrl, setVideoUrl] = useState('');
  const [paste, setPaste] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  const analyses = result?.analyses || [];
  const counts = useMemo(() => analysisCounts(analyses), [analyses]);
  const presentation = useMemo(
    () => getCommentPresentation(analyses, viewMode, filter, query),
    [analyses, viewMode, filter, query],
  );
  const visible = presentation.comments;

  async function analyze(items = comments) {
    setBusy(true); setError(''); setRetryItems(items);
    try {
      const response = await fetch(`${API}/api/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comments: items }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || 'Analysis failed.');
      setResult(data);
      setRetryItems(null);
    } catch (e) {
      setError(e instanceof TypeError
        ? 'CommentIQ could not reach its backend. Start it from the backend folder with “uvicorn app.main:app --reload”, then try again.'
        : e.message);
    }
    finally { setBusy(false); }
  }

  function openView(mode, nextFilter = 'all') {
    setViewMode(mode);
    setFilter(nextFilter);
    setQuery('');
    if (!result && !busy) analyze();
    document.getElementById('comment-review')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function importYouTube() {
    setBusy(true); setError('');
    try {
      const response = await fetch(`${API}/api/youtube/import`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ video_url: videoUrl, max_comments: 100 }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || 'Could not import comments.');
      setComments(data.video_comments); setSource('youtube'); setShowImport(false); setResult(null);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  function importPasted() {
    const lines = paste.split('\n').map(x => x.trim()).filter(Boolean);
    if (!lines.length) return;
    const items = lines.map((text, i) => ({ id: `pasted-${i + 1}`, author: `Comment ${i + 1}`, text, like_count: 0 }));
    setComments(items); setSource('paste'); setShowImport(false); setResult(null);
  }

  function loadSample() { setComments(samples); setSource('sample'); setResult(null); setError(''); }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Activity size={19}/></div><span>comment<span className="brand-iq">IQ</span></span></div>
      <div className="workspace-label">WORKSPACE</div>
      <button className={`nav-item ${viewMode === 'positive' ? 'active' : ''}`} aria-label="Audience overview" onClick={() => openView('positive')}><BarChart3 size={17}/> Audience overview</button>
      <button className={`nav-item ${viewMode === 'all' && filter === 'filtered' ? 'active' : ''}`} aria-label="Community care" onClick={() => openView('all', 'filtered')}><ShieldCheck size={17}/> Community care <span className="nav-count">{counts.filtered + counts.unresolved || '—'}</span></button>
      <button className={`nav-item ${filter === 'questions' ? 'active' : ''}`} aria-label="Audience questions" onClick={() => openView('all', 'questions')}><MessageCircle size={17}/> Audience questions</button>
      <button className={`nav-item ${filter === 'feedback' ? 'active' : ''}`} aria-label="Content opportunities" onClick={() => openView('all', 'feedback')}><Lightbulb size={17}/> Content opportunities</button>
      <div className="sidebar-bottom"><div className="avatar">M</div><div><strong>Creator workspace</strong><small>Personal account</small></div><ChevronDown size={15}/></div>
    </aside>

    <main className="main-content">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>Audience overview</strong></div><div className="top-actions"><span className="live-dot"></span><span className="top-status">Private workspace</span><button className="icon-button" title="Help"><CircleHelp size={18}/></button></div></header>
      <div className="page-wrap">
        <section className="hero-row"><div><div className="eyebrow"><Sparkles size={14}/> AUDIENCE INTELLIGENCE</div><h1>Understand the conversation.</h1><p className="subhead">Turn comments into clearer decisions, healthier communities and better content.</p></div><button className="primary-button" onClick={() => setShowImport(true)}><Upload size={16}/> Import comments</button></section>

        <p className="scope-note">English comments only. Mixed or unclear wording may need your review.
          If Gemini is configured, analysis sends comments to Google. Otherwise, local demo rules run.</p>
        <section className="source-strip"><div className="source-left"><div className="source-icon"><Youtube size={18}/></div><div><strong>{source === 'youtube' ? 'YouTube comments imported' : source === 'paste' ? 'Pasted comments' : 'Synthetic sample comments'}</strong><small>{comments.length} {comments.length === 1 ? 'comment' : 'comments'} ready for analysis</small></div></div><div className="source-actions"><button className="text-button" onClick={loadSample}><RefreshCw size={14}/> Load sample</button><button className="analyze-button" onClick={() => analyze()} disabled={busy || !comments.length}>{busy ? <><span className="spinner"/> Analysing</> : <><Sparkles size={15}/> Analyse comments</>}</button></div></section>
        {error && <div className="error-banner" role="alert"><AlertTriangle size={16}/><span>{error}</span>{retryItems && <button className="retry-button" onClick={() => analyze(retryItems)} disabled={busy}>Try again</button>}<button aria-label="Dismiss error" onClick={() => { setError(''); setRetryItems(null); }}><X size={15}/></button></div>}

        {!result ? <section className="empty-state"><div className="empty-art"><div className="art-bubble bubble-a"><Heart size={17}/></div><div className="art-bubble bubble-b"><MessageSquareText size={18}/></div><div className="art-core"><Activity size={35}/></div><div className="art-bubble bubble-c"><ShieldCheck size={17}/></div></div><h2>Your audience has a lot to say.</h2><p>Analyse the comments to uncover sentiment, spot useful criticism, surface questions and identify harmful content without losing valuable feedback.</p><button className="primary-button" onClick={() => analyze()} disabled={busy}>{busy ? 'Analysing…' : <><Play size={15} fill="currentColor"/> Analyse sample comments</>}</button><div className="micro-note">Sample data is included so you can explore CommentIQ immediately.</div></section> : <>
          <section className="metric-grid">
            <Metric label="COMMENTS CLASSIFIED" value={counts.total} icon={<MessageCircle size={17}/>} tone="blue" hint={`Of ${analyses.length} submitted`}/>
            <Metric label="POSITIVE SENTIMENT" value={counts.positive} icon={<Heart size={17}/>} tone="green" hint="Praise and appreciation"/>
            <Metric label="QUESTIONS TO ANSWER" value={counts.questions} icon={<CircleHelp size={17}/>} tone="purple" hint="Audience curiosity"/>
            <Metric label="FLAGGED FOR REVIEW" value={counts.filtered} icon={<ShieldCheck size={17}/>} tone="orange" hint="Not automatically deleted"/>
          </section>
          {result.warnings?.length > 0 && <section className="analysis-warning" role="status">
            <strong>{counts.unresolved ? 'Some comments need human review' : 'Analysis notice'}</strong>
            {result.warnings.map(message => <p key={message}>{message}</p>)}
          </section>}
          <section className="insight-grid"><div className="panel insights-panel"><div className="panel-heading"><div><div className="panel-kicker">WHAT YOUR AUDIENCE IS SAYING</div><h3>Audience insights</h3></div><span className="ai-chip"><Sparkles size={12}/> {result.provider === 'gemini' ? 'Gemini AI' : 'Demo · local rules'}</span></div><div className="insight-list">{(result.insights || []).map((line, i) => <div className="insight-line" key={i}><span className="insight-bullet">{i + 1}</span>{line}</div>)}</div></div>
            <div className="panel ideas-panel"><div className="panel-heading"><div><div className="panel-kicker">TURN FEEDBACK INTO ACTION</div><h3>Content opportunities</h3></div><Lightbulb size={18} className="idea-icon"/></div>{(result.content_ideas || []).length ? (result.content_ideas || []).map((idea, i) => <div className="idea-item" key={i}><ArrowUpRight size={15}/>{idea}</div>) : <p className="muted-copy">{result.warnings?.length ? 'Content ideas unavailable for this response.' : 'No clear content requests surfaced yet. Try importing more comments.'}</p>}</div></section>
          <section className="panel comments-panel" id="comment-review"><div className="panel-heading comments-heading"><div><div className="panel-kicker">COMMENT REVIEW</div><h3>Choose what you want to read</h3><p className="panel-sub">Negative sentiment is not the same as harmful content. Original comments stay hidden in summary views.</p></div><div className="search-wrap"><Search size={15}/><input aria-label="Search visible comments" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search visible comments" disabled={viewMode === 'summary'}/></div></div>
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
                  ? 'Original wording is hidden. Summaries use the analysis labels and explanations for both positive and negative comments.'
                  : 'Showing original comments from all sentiment groups. Review each suggestion yourself.'}</div>
            {presentation.pending.length > 0 && <section className="analysis-warning" aria-label="Unresolved comments">
              <strong>Unresolved ({presentation.pending.length})</strong>
              <p>Choose All comments to read the originals. Their sentiment and safety are unknown.</p>
              {presentation.pending.map(row => <p key={row.position}>Comment {row.position}. {row.explanation}</p>)}
            </section>}
            {presentation.summaries.map(summary => <SentimentSummary key={summary.sentiment} summary={summary}/>)}
            <div className="comment-list">{visible.length ? visible.map(item => <CommentCard key={item.id} item={item}/>) : (!query && (presentation.summaries.length || presentation.pending.length)) ? null : <div className="no-results">{query ? 'No visible comments match your search.' : viewMode === 'positive' ? 'No positive comments in this set.' : viewMode === 'negative' ? 'No negative comments in this set.' : 'No comments match this view.'}</div>}</div>
            <div className="moderation-note"><ShieldCheck size={15}/>{result.moderation_note}</div>
          </section>
        </>}
        <footer className="footer"><span>CommentIQ <span className="footer-dot">·</span> Built for healthier conversations</span><span>AI can make mistakes. Human review matters.</span></footer>
      </div>
    </main>
    {!ageConfirmed && <div className="age-gate"><div className="age-card"><div className="brand-mark age-mark"><Activity size={20}/></div><div className="eyebrow"><ShieldCheck size={14}/> RESPONSIBLE ACCESS</div><h2>Built for adult professional creators.</h2><p>CommentIQ's AI-powered workspace is intended for people aged 18 or older using it for professional or business creator work.</p><button className="primary-button" onClick={() => setAgeConfirmed(true)}><Check size={15}/> I am 18+ and using this professionally</button><small>For this demo, use public or synthetic comments only. Do not submit sensitive, confidential or personal information through an unpaid AI API key.</small><a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Gemini API terms</a></div></div>}
    {showImport && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowImport(false)}><div className="modal"><div className="modal-head"><div><div className="panel-kicker">ADD YOUR AUDIENCE</div><h2>Import comments</h2></div><button className="icon-button" onClick={() => setShowImport(false)}><X size={18}/></button></div><div className="import-option"><div className="import-icon youtube"><Youtube size={19}/></div><div className="import-content"><strong>Import from YouTube</strong><p>Fetch public comments from a video using the YouTube Data API.</p><input value={videoUrl} onChange={e => setVideoUrl(e.target.value)} placeholder="Paste a YouTube video URL"/><button className="secondary-button" onClick={importYouTube} disabled={busy || !videoUrl.trim()}>{busy ? 'Importing…' : 'Fetch comments'}</button></div></div><div className="or-divider"><span>OR</span></div><div className="import-option"><div className="import-icon paste"><MessageSquareText size={18}/></div><div className="import-content"><strong>Paste comments</strong><p>One English comment per line. Unclear wording may need your review.</p><textarea value={paste} onChange={e => setPaste(e.target.value)} placeholder={'The tutorial was really helpful!\nCould you explain the last step?\nThe audio is too quiet.'}/><button className="secondary-button" onClick={importPasted} disabled={!paste.trim()}>Use pasted comments</button></div></div><div className="modal-foot">You can also load the included sample dataset from the dashboard.</div></div></div>}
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
  if (item.status === 'unresolved') {
    return <article className="comment-card unresolved">
      <div className="comment-body">
        <strong>Unresolved · Human review needed</strong>
        <p>{item.explanation}</p>
        <p className="comment-text">{item.original_text}</p>
      </div>
    </article>;
  }
  const categoryLabels = { praise: 'Praise', constructive_criticism: 'Constructive feedback', question: 'Question', content_request: 'Content request', spam: 'Spam', abusive: 'Abusive', other: 'Other' };
  return <article className={`comment-card ${item.should_filter ? 'flagged' : ''}`}><div className="comment-avatar">{(item.author || 'V').slice(0,1).toUpperCase()}</div><div className="comment-body"><div className="comment-meta"><strong>{item.author || 'Viewer'}</strong><span className="comment-dot">·</span><span>{item.like_count || 0} likes</span><div className="tag-group"><span className={`tag sentiment-${item.sentiment}`}>{item.sentiment}</span><span className="tag category-tag">{categoryLabels[item.category] || item.category}</span><span className="tag safety-tag">Safety: {item.toxicity || 'uncertain'}</span>{item.should_filter && <span className="tag tag-warning"><ShieldCheck size={11}/> Review suggestion</span>}</div></div><p className="comment-text">{item.original_text}</p>{item.useful_feedback && <div className="feedback-box"><div className="feedback-label"><Lightbulb size={13}/> USEFUL SIGNAL PRESERVED</div><p>{item.useful_feedback}</p>{item.safe_rewrite && <button className="rewrite-toggle" onClick={() => setShowOriginal(!showOriginal)}>{showOriginal ? 'Hide' : 'Show'} respectful rewrite</button>}{showOriginal && item.safe_rewrite && <div className="rewrite-text">“{item.safe_rewrite}”</div>}</div>}{item.suggested_reply && <div className="reply-suggestion"><span>Suggested reply</span><p>{item.suggested_reply}</p></div>}{item.explanation && <div className="comment-explanation">{item.explanation}</div>}</div></article>;
}

createRoot(document.getElementById('root')).render(<App/>);
