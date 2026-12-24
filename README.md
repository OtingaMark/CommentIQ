# CommentIQ

**Find useful feedback, check the evidence and decide what to do next.**

CommentIQ analyses social-media comments to help creators understand audience sentiment, find questions and content opportunities, preserve constructive criticism, and identify toxic or spam content for human review.

## ForgeHacks scope

This repository is the new work being built for ForgeHacks December 2026. The project is targeting **Open Innovation**. The hackathon submission must clearly describe the work added during the event.

## What works in this MVP

The dashboard starts with local English rules and a protected, single-batch briefing. Choose **Analyse comments** to try the synthetic sample. Open **Review evidence** on a finding, reveal an original if useful, and record a decision. **My follow-up** lists those decisions. To mark work addressed, enter what you did and confirm. This records your action only. The audience outcome remains unknown.

The briefing groups specific wording and category cues. Counts are comments in the submitted sample. One comment can support multiple findings. Topic matches can reflect different needs. Compare the evidence before planning a tutorial. No history is saved. A reload, replacement import or successful reanalysis clears decisions. Draft edits disappear when their view closes.

- React dashboard with audience metrics, insights, content opportunities, comment explorer, and review queue.
- Comment analysis API using Google’s current Gemini Interactions API with structured JSON output.
- Local rules by default in the dashboard. Opt into Gemini for a single analysis if configured.
- YouTube public comment import using the YouTube Data API v3.
- Pasted comment import for quick testing.
- Comment-reading controls for positive-first, summary-only, negative-first, or all-original views.
- Toxicity handling that distinguishes harmful attacks from negative or constructive criticism.
- Extraction of useful feedback from abusive comments, with a respectful rewrite suggestion.
- Editable reply drafts for supported comments and manual audience updates on addressed findings. Copying does not publish.

## Reading the report

Feedback opens with links to supported observations about appreciation, improvements, possible replies or follow-ups and community care. Improvements is a filter within Feedback. Questions & requests separates direct requests from questions that may need a reply. Community care keeps interpretation separate from possible harm. My follow-up shows recorded actions. Reopen Analysis options to run another batch.

The report uses validated evidence and English wording cues. Explicit praise for explanations, examples and sound can produce specific observations. General thanks stay general. The overview highlights selected findings and the detailed sections retain other viewpoints. A possible tutorial is a suggestion based on this batch. The app cannot tell whether someone already replied.

## Product principles

0. **Provider terms and audience.** The Gemini API is intended for professional or business use and its current additional terms prohibit API clients directed toward or likely to be accessed by under-18s. The demo includes an 18+ professional-use confirmation. Keep the product adult/professional-only if using Gemini; reassess the provider before broad consumer or teen access.

1. **Criticism is not toxicity.** Negative, blunt, or disagreeing comments should remain visible when they contain legitimate feedback.
2. **Preserve signal.** If an abusive comment contains useful feedback, extract that feedback and optionally show a respectful rewrite.
3. **Human moderation.** Flags are recommendations for creator review. The MVP never deletes comments or takes moderation action on the creator's behalf.
4. **Privacy.** API keys stay on the backend. Do not commit `.env` files or real private comment exports.
5. **AI honesty.** Demo heuristics are clearly labelled. Configure Gemini to demonstrate contextual AI analysis.

## Requirements

- Python 3.10+
- Node.js 20+
- A Gemini API key for AI analysis (Google AI Studio)
- A YouTube Data API key for importing public video comments (optional; pasted/sample comments work without it)

## Run locally

For a founder or independent creator session, use the [private walkthrough guide](docs/CREATOR_WALKTHROUGH.md). It starts at the ordinary app entry with provider credentials disabled and uses the synthetic sample. Keep participant notes outside version control.

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\\Scripts\\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
copy ..\\.env.example .env
# Fill in GEMINI_API_KEY and optionally YOUTUBE_API_KEY in backend/.env.
uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000`; health check: `http://localhost:8000/api/health`.

### 2. Frontend (new terminal)

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

### Environment

The backend command above copies the root `.env.example` to `backend/.env`. Fill it in there (or set environment variables in your shell):

```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.8-flash
YOUTUBE_API_KEY=your_youtube_data_api_key
FRONTEND_ORIGIN=http://localhost:5173
```

Never expose these keys in frontend code or commit them. Restrict the Gemini key to the Gemini API and the YouTube key to YouTube Data API v3 where the provider allows it.

Google AI Studio offers a free tier for eligible models, but the available models and live request limits vary by project and account. Check the model and quota shown in AI Studio before testing; do not enable billing just to enter this hackathon. Under Google’s unpaid-service terms, submitted prompts and outputs may be used to improve Google products and may be reviewed by humans. Use public or synthetic comments for the demo and do not send sensitive, confidential or private comment data through an unpaid key. See [Gemini API terms](https://ai.google.dev/gemini-api/terms) and [AI Studio setup](https://aistudio.google.com/docs/get-started).

## Tests

### Analysis input contract

For direct API clients, send `local_only: true` to prevent Gemini use even if a key is configured. Omitting the flag also selects local rules. Only explicit `false` requests Gemini. A missing key returns 503. The dashboard checks `/api/health` for `analysis_contract: 2` before sending comments. Restart older servers if incompatible. Gemini receives IDs and text, with a 30-second SDK request timeout and interaction storage disabled. This does not override Google's own processing terms. The dashboard uses the new `findings` array with exact evidence IDs. Legacy insights and content ideas remain available in the API.

YouTube imports accept at most 100 top-level comments. Inspect the returned `video_id` and `warnings` for source, truncation, skipped entries or partial failures. See [sprint scope and policy gates](docs/SPRINT_HANDOVER.md) before using externally sourced material.

`POST /api/analyze` accepts 1–100 comments with 1–5000 characters of nonblank text each. IDs are case-sensitive strings up to 256 characters. Surrounding whitespace is trimmed. Supplied IDs must be unique and printable with no internal whitespace. Omitted or blank IDs receive deterministic numeric strings scoped to the ordered batch. Supply stable IDs to correlate separate batches.

Invalid batches return HTTP 422 with a message in `detail`. Successful responses preserve input order and original text, including repeated comments.

### Analysis results for English comments

This release supports English only. Use English comments, including informal wording and common abbreviations. The local checks look for English cues, mixed-language markers and ambiguous expressions. Gemini is also asked to abstain on uncertain language or meaning. There is no translation service. With Gemini explicitly selected and configured, the submitted batch goes to Google before local response checks.

These checks are approximate. They can miss mixed-language text or decline valid English, especially short comments, names with accents, dialect, specialised vocabulary and unusual spellings. Swahili, Sheng and other languages are outside this release. Review the original when a result is unresolved. Clear emoji reactions can suggest tone only. Ambiguous reactions need context.

Local demo rules use wording and punctuation, including direct targeting and specific feedback cues. Their confidence values indicate relative uncertainty and are not calibrated probabilities. Gemini text results below 0.5 confidence or with conflicting safety evidence require manual interpretation. A comment can be critical without a review flag. When a hostile comment contains a recognised issue such as low volume, the rewrite addresses that issue alone.

Check each analysis row's `status` before reading its labels. A `classified` row contains suggestions for creator review. An `unresolved` row keeps the original ID and text with a manual-review explanation. Its sentiment, category, toxicity, filtering recommendation and confidence are null. Missing, duplicate or invalid matching records leave only that comment unresolved.

`submitted_count` is the number of rows. `total_comments` counts classified rows only, so adding `unresolved_count` gives the submitted count. `filtered_count` includes only classified rows with a review flag. Community care also lists unresolved comments separately from flagged suggestions. Protected reading modes show unresolved explanations without displaying their originals.

Check `warnings` for reconciliation issues including malformed or unexpected IDs. Gemini batch insights and ideas are withheld when the response is unreliable. An entirely unresolved batch can return HTTP 200 when the comments require interpretation. An unusable provider response without a valid assessment or abstention returns a retryable HTTP 502. Live Gemini behaviour remains unverified.

### Reliability checks

From `frontend`, run `npm ci`, `npm test`, `npm run build` and `npm run test:e2e`. Playwright expects installed Chrome and a populated `backend/.venv`. Reserve loopback ports 5179 and 8765. The test-only Vite fixture mounts the workspace separately from the access screen. Tests disable provider keys, mock Gemini failure and use real local rules. Failure traces are local and may contain synthetic text.

POST JSON only, up to 2,400,000 bytes, 100 comments of 1–5000 characters and 120 POST starts per process per rolling minute. Unknown input fields are rejected. Keep this unauthenticated demo private. Public hosting requires authentication, access controls, TLS, per-user and distributed quotas, proxy body and time limits and redacted logs. See [sprint results and risks](docs/SPRINT_HANDOVER.md).

### Backend tests

From `backend/` with the virtual environment active:

```bash
pytest -q
```

## Current limitations / next steps

- Provider calls were tested with mocks. Verify model access, permissions and processing policies before using real sources. Use synthetic material for the demo.

- YouTube import currently fetches public top-level comments; it does not fetch replies or private/held-for-review comments.
- TikTok and Instagram integrations are not included in this hackathon MVP.
- The first version does not persist creator accounts or comment history in a database.
- The MVP has no user authentication or API rate limiting; keep it local/private until those protections and an appropriate adult-user access policy are added for public deployment. The 18+ confirmation is a prototype safeguard, not identity verification.
- Gemini model availability and quotas depend on the Google AI Studio project; verify the model name and active limits in AI Studio. Free-tier data handling is not appropriate for sensitive or confidential comment data.
- Toxicity analysis is probabilistic. Human review is required, especially for dialect, sarcasm, reclaimed language, and context-dependent speech.

## ForgeHacks submission checklist

- [ ] Confirm Devpost registration and join the ForgeHacks Discord.
- [ ] Select Open Innovation.
- [ ] Publish a public GitHub repository.
- [ ] Deploy a working demo and test it from a clean browser.
- [ ] Record a public demo video of 3 minutes or less.
- [ ] Complete the problem, users, technical approach, AI use, impact, and new-work description.
- [ ] Add screenshots or an architecture diagram.
- [ ] Submit on Devpost before 27 December 2026, 8:00 PM EAT.

## Codex and product-quality guidance

- Read [AGENTS.md](AGENTS.md) before making changes.
- Read the [product specification](docs/PRODUCT_SPEC.md) and [UX acceptance checklist](docs/UX_ACCEPTANCE_CHECKLIST.md).
- Follow the [Codex workflow](docs/CODEX_WORKFLOW.md) and work in small reviewed tasks.
