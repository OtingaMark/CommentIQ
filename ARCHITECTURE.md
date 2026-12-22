# CommentIQ architecture

```mermaid
flowchart LR
  U[Creator] --> UI[React dashboard]
  UI --> API[FastAPI]
  API --> YT[YouTube Data API v3]
  YT --> API
  API --> AI[Optional Gemini API]
  API --> Rules[Local English rules]
  AI --> Check[Validate and reconcile]
  Rules --> Check
  Check --> Findings[Group current batch by evidence ID]
  Findings --> UI
  UI --> R[Insights, content ideas, comment review]
```

## Analysis pipeline

1. Import comments from a public YouTube video or paste a list.
2. Normalize each comment into a stable ID, text, author, timestamp and like count.
3. Use local rules by default. Explicit Gemini selection without a key fails with 503. With consent and a key send IDs and text to Gemini with explicit instructions to treat comment text as untrusted input.
4. Classify sentiment, category and toxicity independently.
5. Preserve useful criticism, even when the original comment also contains abusive language.
6. Return review flags, rewrites and optional reply suggestions. Build findings deterministically from current rows. Legacy model insight strings are excluded from the protected briefing.
7. Keep the creator in control: no automatic deletion or posting.

## Trust boundaries

The API normalises IDs within one batch. YouTube uses the top-level comment ID and returns the video ID separately. The browser joins author, date and like metadata from the loaded source after verifying IDs, order and original text. Findings reference existing IDs only. Counts use distinct references within a group. Some groups overlap. Risk priority precedes frequency.

React keeps a session map keyed by finding type and its ordered evidence IDs. A source replacement or new successful result clears it. Requests have cancellation and stale-response guards. A native dialog isolates imports. Protected views suppress free-form Gemini explanations, rewrites and drafts. Protected comments require individual reveal even in All comments.

CORS wraps the process-wide rolling POST budget and bounded ASGI body reader. The configured frontend origin replaces development defaults. CORS cannot authenticate callers. The Interactions client retry override depends on a private SDK attribute and is tested with a simulated HTTP 503. YouTube uses a fixed endpoint, no redirects and at most five pages. Do not log bodies, credentials or provider URLs.

The browser binds evidence by ID and verifies original text, reports missing or duplicate references, and drops unsupported findings. Search retains all supporting IDs for matching findings. Candidate request keys strip common English wrappers and compare remaining word sequences. They do not influence classification.

## Future memory design

Start with creator-authored notes only after opt-in and source permission review. Model workspace, source permission, analysis run, evidence membership, topic revisions, decision events and outcome confirmations separately. Scope source identity by connector and account, deduplicate native IDs and store observation dates separately from publication dates. Pasted position IDs cannot link sessions.

Pilot SQLite on one private host if repeat usage justifies persistence. Use versioned migrations and synthetic restore tests. Before shared hosting, add workspace access checks, tested expiry and deletion, backup policy and role separation. Move to PostgreSQL when concurrent writes or managed recovery justify it. Rehearse export, referential checks, tenant isolation and rollback first. See [policy gates and roadmap](docs/SPRINT_HANDOVER.md).

## Key design distinction

Sentiment and toxicity are different dimensions. A negative comment can be legitimate criticism; an abusive comment can still contain a useful signal. CommentIQ aims to separate these rather than hide every negative comment.
