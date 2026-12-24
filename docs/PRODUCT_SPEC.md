# CommentIQ — product specification

## The problem

Creators receive a mix of praise, genuine questions, useful criticism, spam, and personal attacks. Reading everything manually takes time. Basic positive/negative sentiment tools flatten the conversation and can cause legitimate criticism to be mistaken for abuse.

## What CommentIQ does

CommentIQ provides an English-language briefing for one submitted batch. Creators can inspect specific observations, review potentially harmful interactions and record a next step. Repeated demand across uploads and historical outcomes are outside the current release.

## Intended users

Adult professional content creators, YouTubers, channel managers, and small publishing teams. The first integration is YouTube public comments. Other platforms are future work, not MVP claims.

## Core workflow

1. Choose a YouTube video or paste a small set of comments.
2. See the source and number of comments being imported.
3. Run analysis and see whether the result came from a real AI provider or the clearly labelled local demo mode.
4. Choose whether to read positive comments first, see summaries only, focus on negative comments, or view all original comments.
5. Open any flagged comment to see the original text, category, safety reason, uncertainty, and any extracted useful feedback.
6. Review questions and content requests grounded in this sample. The current import excludes replies, so answer status is unknown.
7. Edit/copy a suggested reply. The MVP never publishes it automatically.
8. Creator decides what, if anything, to do on the original platform.

## Evidence and follow-up acceptance criteria

- Start in summaries-only mode with local processing selected. Navigation returns to protected reading. Use explicit reveal controls for evidence. Preserve all originals through the all-comments view in the unfiltered briefing.
- Unresolved, flagged and medium/high toxicity originals require individual reveal even in All comments. Unknown meaning does not imply danger. Changing section, search, mode or dataset conceals them again.
- Search checks finding labels, classifications, uncertainty reasons and readable unprotected wording. Matching one row keeps the entire finding available. Counts use unique evidence and show batch and section scope separately. Questions includes requests. Improvements is a filter in Feedback for issues and alternative viewpoints. Each finding appears in one report section. A comment can support multiple findings. Community care includes ambiguous comments, possible harm and promotion. My follow-up shows decisions. Changing section clears search.
- Gemini requires explicit one-request consent. Local processing remains the default after a failure. Never substitute a different provider. Validate original text and IDs before attaching evidence or metadata.
- Decisions belong to this page and batch only. Refresh, replacement or successful reanalysis clears them. Addressed requires a new explanation with at least two words and eight characters. This minimum cannot establish that the action occurred. Closing a draft loses edits. There is no publishing action.
- Show the source, scope, processing mode and unresolved count. Every finding must reference distinct IDs in the current batch. Do not infer viewer counts or long-term demand. Unknown items can support a manual-review queue only.
- Rank potential serious harm above high-volume praise. Show conflicting audio reports separately. A caption issue can deserve attention even if reported once.
- Distinguish the observed words, a tentative interpretation, suggested action, creator decision and audience outcome. A recorded action does not establish successful resolution.
- Support investigating, clarification, planning, work in progress, addressed and not pursuing. No selection creates a commitment without a creator action. Addressed requires a note. Decisions can be revised or cleared.
- The session prototype clears decisions on reload, replacement import and successful reanalysis. No background tracking, automatic replies or source moderation.

## Separate classification dimensions

The current release analyses English only. Mixed, unsupported or uncertain language and insufficient context require an unresolved result with the original text and a reason. Processing status is separate from classification. Unresolved rows have null classification fields and do not contribute to sentiment or filtering counts.

- **Sentiment:** positive, neutral, negative, mixed, or uncertain.
- **Intent:** praise, question, constructive criticism, content request, discussion, spam, or other.
- **Safety signals:** targeted harassment, threats, identity-based abuse, sexual harassment, profanity, spam, none, or uncertain.

These are not interchangeable. A negative comment can be helpful. Profanity without a target or abusive intent is not automatically harassment. Some comments require human context.

## Human-review policy

- Keep the original comment visible and preserve context.
- Let creators choose whether original negative comments are shown; summary views must not reveal their original wording.
- Explain that emoji can signal tone but, by itself, does not establish intent or toxicity.
- Explain the reason for each review suggestion.
- Show uncertainty; avoid false precision.
- If a comment combines abuse with a useful point, preserve the useful point separately without excusing the abuse.
- Provide review suggestions only. Never delete, hide, or publish anything automatically.
- Clearly distinguish a local review state from a moderation action completed on YouTube.

## UX direction

Build a practical creator workspace, not a generic AI showcase. Prioritise comment density, fast filtering, original context, accessible controls, and useful next steps. Avoid generic gradients, glass effects, decorative stats, fake charts, and repetitive card grids. Use plain, precise language.

## MVP acceptance criteria

- Sample data is visibly labelled as synthetic.
- A user can import public top-level YouTube comments or paste comments.
- Import errors, disabled comments, quota errors, network failures, and partial results are handled clearly.
- A user can analyse a bounded set of comments.
- Sentiment, intent, and toxicity are represented independently.
- Constructive criticism remains accessible even when negative.
- Positive-first and summary-only views hide negative original wording while preserving grounded summaries; creators can opt into reading negative originals.
- Emoji-only and ambiguous emoji cues do not, on their own, trigger toxicity or a review recommendation.
- Profanity alone does not trigger a strong toxicity flag.
- Abuse-plus-feedback preserves the useful point.
- Every model result maps to a submitted comment; missing/duplicate/unknown IDs are handled safely.
- Insights and content ideas are grounded in the loaded dataset and do not imply unsupported demographic knowledge.
- Suggested replies are editable/copyable, not auto-published.
- All external API use and demo-mode behaviour is transparent.
- Backend tests and frontend production build pass before public demo deployment.
