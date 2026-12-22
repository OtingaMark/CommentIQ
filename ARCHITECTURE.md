# CommentIQ architecture

```mermaid
flowchart LR
  U[Creator] --> UI[React dashboard]
  UI --> API[FastAPI]
  API --> YT[YouTube Data API v3]
  YT --> API
  API --> AI[Gemini API]
  AI --> API
  API --> UI
  UI --> R[Insights, content ideas, comment review]
```

## Analysis pipeline

1. Import comments from a public YouTube video or paste a list.
2. Normalize each comment into a stable ID, text, author, timestamp and like count.
3. Send comments to Gemini with explicit instructions to treat comment text as untrusted input.
4. Classify sentiment, category and toxicity independently.
5. Preserve useful criticism, even when the original comment also contains abusive language.
6. Return creator-side review flags, safe rewrites, suggested replies, recurring questions and grounded content ideas.
7. Keep the creator in control: no automatic deletion or posting.

## Key design distinction

Sentiment and toxicity are different dimensions. A negative comment can be legitimate criticism; an abusive comment can still contain a useful signal. CommentIQ aims to separate these rather than hide every negative comment.
