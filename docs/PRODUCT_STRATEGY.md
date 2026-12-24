# CommentIQ product strategy and architecture review

22 December 2026 · Decision draft for the founder · [Repository snapshot 520e80c](https://github.com/OtingaMark/CommentIQ/tree/520e80c85d11c323f886f2acdde2cfa8f4903e01)

## Recommendation

**Start with adult professional creators who publish English tutorials in a series. Help them decide what to fix, answer or teach next, then check whether the issue comes back.** An educator who publishes weekly has a repeatable decision, a discoverable body of work and an observable follow-up. This is a proposed initial segment. Demand, willingness to pay and preference for the interface remain untested.

Preserve the current analysis engine. Make the first useful output a short, evidence-backed briefing. Make the durable product a record of creator decisions tied to audience needs. Treat reduced exposure to hostile wording as a property of every screen. Keep conventional moderation secondary.

**The strongest test of this idea** is whether a creator can return after another upload, find an earlier decision, inspect new evidence and decide whether to reopen it. If a spreadsheet and YouTube Studio are equally convenient, do not invest in an elaborate memory system.

Three decisions follow.

1. Test the full creator journey locally before building more. Use synthetic English material and the existing rules first.
2. Demonstrate one request from evidence to a reversible local decision. Do not claim durable memory until a reload, deletion and recovery test proves it.
3. Put YouTube policy clearance before commercial analytics, historical storage or sending API-derived comments to an external model. The product should still be useful for permitted first-party feedback if a connector is restricted.

## A. What exists today

I reviewed the tracked tree, root and scoped AGENTS files, README, ARCHITECTURE, DEVELOPMENT_LOG, CODEX_START_HERE, DEVPOST_DRAFT, the product spec, UX checklist and Codex workflow. I traced backend configuration, schemas, routes, import, analysis, classification and tests, plus the frontend entry point, presentation helpers, stylesheet, tests and dependency manifests. The implementation at the snapshot above is the basis for these findings. No live provider or creator account was used.

| Area and code | Working foundation | Remaining problem and consequence |
|---|---|---|
| FastAPI, app/main.py and schemas.py | Health, YouTube import and analysis endpoints. Pydantic validates batches of 1–100 nonblank comments, up to 5,000 characters each. Explicit IDs are reserved before fallback assignment. | IDs generated from batch position do not establish cross-session identity. A pasted item numbered 1 tomorrow could be different. |
| app/analyzer.py and classification.py | Gemini structured results or explicitly labelled local heuristics. Results map to submitted IDs in input order. Duplicate, invalid and missing matches can stay unresolved. Unusable responses can return a retryable 502. | Live Gemini schema acceptance, latency, quality and cost remain unverified. Unresolved reasons are prose. A provider omission, uncertain English and ambiguous tone need different recovery actions. |
| Classification | Separate status, sentiment, category, toxicity and review flag. Some direct attacks retain useful feedback. Unresolved fields stay null. | One category cannot capture every request inside criticism. Local vocabulary checks can reject English names or accept mixed wording. The provider guard can reject genuine danger outside its attack patterns. Do not describe this as comprehensive threat detection. |
| app/youtube.py | URL or ID parsing, top-level public threads, page tokens, 20-second request timeout, metadata extraction. Frontend requests 100. | API accepts up to 500. No bounded recovery after a later page fails. Raw exception or upstream message can reach the client. Thread ID is used as the item ID. Parent comment ID and video provenance are needed for replies. |
| frontend/src/main.jsx | Synthetic sample, paste, import, analysis retry, reading controls, overview, filtered questions, feedback and care. | Source changes can leave stale retry data or allow an older response to overwrite the display. Paste lacks compatible limits. Analysis omits author and like fields, yet cards fall back to Viewer and 0 likes. Missing data should be shown as unavailable or omitted. |
| commentViews.js and main.jsx | Four modes, classified-only totals, separate pending explanations, searchable originals, flags and manual-review cues. | Positive first is the default. Some sidebar routes select all originals. Summary fields can echo generated wording. The age overlay is not authentication. Help lacks an action, account and privacy labels overstate current functionality. |
| Insight and response workflow | Gemini supplies insight and idea strings. Demo supplies counts and generic prompts. Cards display some draft replies and rewrites. | No evidence IDs, recurring-topic computation, reply editor, copy, local review decision, saved history or follow-up. Content opportunities currently filters feedback and can miss actual content requests. |
| Privacy and operations | Provider keys remain server-side. UI gives conditional provider notice. There is no application database. | Gemini payload includes author and likes even when unnecessary. No rate limiting, workspace isolation, deletion service or enforced access policy. No application database does not imply zero provider retention. |

**Milestone assessment.** Preserve 1.1–1.3. Existing timeouts, analysis errors and frontend counting cover parts of the later concerns. No evidence of completed 1.4 or 1.5. Both remain planned.

**Verification on this snapshot.** From backend, `.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short` returned 61 passed in 2.24 seconds with Starlette/httpx and Google GenAI deprecation warnings. From frontend, `npm.cmd test` returned 9 passed, 0 failed. `npm.cmd run build -- --outDir "$env:TEMP/commentiq-strategy-$PID"` built 1,572 modules in 3.37 seconds. Vite noted the external temporary directory. No configured lint or type-check scripts. These are regression and build checks, not browser, accessibility, live integration or demand validation. The working tree was clean before the report. No application changes, migration, commit or push.

## B. Competitive research

Public vendor documentation and product pages establish what providers advertise. They do not independently establish accuracy, adoption, plan entitlements in every market or customer satisfaction. Prices are examples from the linked pages, subject to plan and billing changes. The last column is a proposed task to test against each alternative. Absence from a page does not prove absence from a product.

| Product and intended user | Processing, output and demonstrated emphasis | Public access or price | Where to test CommentIQ |
|---|---|---|---|
| [YouTube Studio](https://support.google.com/youtubecreatorstudio/answer/9482367) and [comment topics](https://support.google.com/youtube/answer/14239105?hl=en) · channel owners and viewers | Native search, held-comment review and replies. AI topics organise comments on eligible videos. Native context and action are strong. | Studio with channel access. Topic availability varies. | Can a creator trace a request from an earlier upload to a later fix without repeatedly opening threads? |
| [Siftsy](https://siftsy.com/pricing) · social research and brand teams | Samples comments, supports historical lookback, resync and reporting. Strong research across posts. | Demo and post-credit plans. Growth lists 350 monthly post credits and five seats. | Make sample boundaries obvious and retain a small creator's decisions after the report. |
| [Respondology](https://respondology.com/pricing/) · brand social teams | Adjustable automated moderation categories and reporting for social profiles and campaigns. Strong focus on moderation workload. | Basic shown at $999/month. | Retain a legitimate work complaint even when a person-directed attack surrounds it. Keep creator actions manual. |
| [FeedPulse](https://feedpulse.app/) · creators and product teams | Organises feedback from monitored feeds into requests, praise, issues and sentiment trends. Strong overlap with recurring feedback. | [Pricing](https://feedpulse.app/pricing) lists a $10/month entry plan and a separate Pro trial that converts to paid Pro. | Can a creator distinguish a repeated request from an issue they already dealt with? |
| [Visualine](https://visualine.ai/) · creators | Unified inbox, real-time analysis, tone profiles, monetisation cues and replies. Strong emphasis on consistent engagement. | [Pricing](https://visualine.ai/pricing) lists a free tier with 500 comments/month and paid plans. | Help creators make fewer, better-supported editorial decisions before opening the inbox. |
| [CreatorScore](https://creatorscore.io/comment-analysis) · influencer vetting teams | Examines commenter patterns, intent, sentiment and suspected bots for creator assessment. | [Credits](https://creatorscore.io/help/pricing-and-credits) list $9.99 per creator before volume discounts. | Replace creator scoring with a concrete improvement the publisher can verify. Avoid labelling individuals as bots without evidence. |
| [influData](https://infludata.com/pricing) · agencies and brands | Creator search, audience reports, community analysis and brand safety. Strong campaign context. | Trial and packages starting at €599/month on the cited page. | Test a single-channel workflow without audience profiling or a campaign suite. |
| [CrowdTone](https://devpost.com/software/crowdtone) · YouTube creators | Project describes up to 1,000 comments, counted findings with originals, fix lists and ranked video ideas. Direct overlap with the proposed briefing. | Devpost project. Ongoing access, reliability and pricing unverified. | Track what happened after the fix list, including incomplete fixes and reopened issues. |
| [BeyondComments](https://beyondcomments.io/pricing) · creators and researchers | YouTube comments and X replies become reports with supporting comments and follow-up exploration. | Free access and paid credits per comment or reply. | Test whether a reusable record of decisions adds value beyond a sourced report. |
| [ReplyDial](https://replydial.com/) · channels and agencies | Video-by-video inbox and dated backlog. Viewer requests as video ideas are advertised as rolling out. | Seven-day trial and creator plans advertised from $12/month. | A request backlog alone is weak differentiation. Test explicit commitments, closure evidence and resurfacing. |
| [Canny Autopilot](https://help.canny.io/en/articles/8202451-autopilot) · product teams | Extracts feedback from connected sources, merges duplicates and supports approval workflows, roadmaps and changelogs. Closest analogue to the ledger. | [Free plan](https://canny.io/pricing) lists 25 tracked users. | Is a creator-specific trail from a difficult comment to a tutorial correction simpler than maintaining a separate product board? |
| [Dovetail](https://dovetail.com/product/ai-projects/) · researchers and CX teams | Converts research into highlights, clips and summaries. Evidence retrieval and cross-source research are strong. | [Free entry and sales plans](https://dovetail.com/pricing/). | Can one creator reach a defensible weekly decision without managing a research repository? |
| [Sprout Social](https://sproutsocial.com/pricing/) · social and reputation teams | Combines inbox, sentiment, reviews, analytics and social-management workflows. Useful where messages and reputation span channels. | Trial and paid seats. Confirm listening and plan entitlements for a specific quote. | Organise the work around an audience need across time rather than clearing individual interactions. |

### Market implications

| Capability | Market evidence | CommentIQ today | Decision |
|---|---|---|---|
| Sentiment, moderation flags, generated replies | Common in native and specialist tools | Present with limits | Maintain and evaluate. Avoid leading the pitch with these. |
| Topics, question lists, content ideas | YouTube, FeedPulse, CrowdTone | Basic filters and strings | Make each count reproducible and distinguish one example from recurrence. |
| Evidence-backed findings | CrowdTone, BeyondComments, Dovetail | Original rows, no insight links | Essential baseline. A source link by itself is not a moat. |
| Longitudinal research | Siftsy and FeedPulse | Absent | Start with a single corrected topic that survives a second upload. |
| Request backlog and status | Canny and ReplyDial | Absent | Pair evidence with an explicit creator decision, completion proof and reopening. |
| Reduced exposure with actionable criticism | Moderation and summarisation exist separately in the reviewed products | Partial | Test whether creators can learn the useful point and review risk without involuntary exposure. |
| Viewer scoring, broad listening, automated hiding, generic chat and viral predictions | Some alternatives emphasise scoring, scale or automation | Absent | Skip. These add risk, cost or distraction without proving the weekly return case. |

The underserved opportunity is a **combination to validate**. A creator can preserve a useful point, decide what to do, return after publishing, and see whether the concern persists without rereading attacks. I found no basis for a market-wide exclusivity claim. A [study of 135 creators](https://research.google/pubs/its-common-and-a-part-of-being-a-content-creator-understanding-how-creators-experience-and-cope-with-hate-and-harassment-online/) documents harassment, self-censorship and platform departure. It supports the exposure problem. It does not establish that a ledger solves it or that creators will pay.

## C. Proposed creator experience

**Opening question — What deserves my attention, and what have I already done about it?**

1. **Choose a source.** Show synthetic sample, permitted paste or policy-cleared public video. State English scope, actual processing mode, fields leaving the device, selected coverage, limits and retention before submission. Offer a genuine local-only path. Connecting a public URL must never imply channel ownership.
2. **Read a briefing.** Lead with unresolved serious review needs, then at most a few specific changes, questions, requests and appreciated practices. Include a reason each is present. Show per-source counts, omitted replies, sampling order, retrieval date and partial-import warnings above interpretations. A creator can expand the rest.
3. **Inspect evidence by choice.** A finding first opens source references, paraphrases, counterexamples and uncertainty. A second, explicit action reveals an individual original. Preserve reading preference through navigation, search, back and reload where consented. Never leak originals through previews, accessible names, tooltips, exports or alerts.
4. **Make a decision.** Edit a suggested next step or reply. Copy, discard, plan, request clarification, defer or decline. These actions affect only the workspace. Record an explicit commitment separately from an idea.
5. **Return after publishing.** Attach a timestamp, resource link or creator note, confirm the exact part addressed, and review any remaining gap. A similar upload is only a possible match. Later evidence can reopen the issue. No observed recurrence is not evidence of success.

### Synthetic walkthrough

Suppose a synthetic batch contains 18 top-level comments from two fictional tutorial uploads. Sixteen are classified and two unresolved. Three distinct comments request a runnable login example, two on one upload and one on the other. One is hostile. A fourth asks about password resets and is excluded from this group.

| Layer | What the creator sees |
|---|---|
| Observation | Three of 18 submitted comments request a runnable login example across two uploads. Two comments could not be classified. Distinct viewers unknown. |
| Interpretation | Readers may need a working example. The evidence does not establish whether the explanation or the setup instructions caused difficulty. |
| Evidence | Three references, source split, scope and a separate care indicator. Reveal original evidence one item at a time. |
| Suggested action | Add a runnable example to the existing lesson. Editable alternatives include a short follow-up or clarification. |
| Creator decision | Plan the example. Leave password resets separate. Nothing has been published. |
| Confirmed action | Creator attaches the example and confirms publication. The effect on learners remains unknown. |
| Follow-up | A new comment says the example fails on Windows. Offer a linked issue or reopening, subject to creator confirmation. |

**Navigation to test.** Begin with Feedback, Follow-up and Community care. Inside Feedback, filter by questions, requests, criticism and appreciation. Keep evidence beside its finding. Put history and remembered topics inside Follow-up, with privacy controls beside import and saved data. Before persistence exists, show only useful destinations. Test “Follow-up” against “Audience Promise Ledger” with creators. The word promise can imply an obligation they never accepted.

**Design details.** Use a compact list with topic, evidence count, source coverage, uncertainty and next action. Desktop can use an adjacent evidence pane. Mobile should return from a detail view to the originating row with focus restored. Show distinct states for no import, retrieving, incomplete, no eligible comments, no matches, all unresolved, provider unavailable, quota exhausted and source permission lost. Keep original text out of the DOM until revealed. Test keyboard-only traversal, screen-reader announcements, long strings and narrow screens. Require an explicit opt-in before moving from summaries to potentially hostile originals.

### Community care

Give plausible threats or immediate safety concerns a separate, discreet priority queue with human review and a source link. Keep suspected harassment, promotion, routine disagreement and unclear interpretation separate. Preserve the useful point independently of the safety flag. A low-frequency serious concern must not disappear below popular requests. Never infer a diagnosis or identify someone as vulnerable from phrasing. Treat apparent distress as context requiring careful human judgement. Do not infer repeated unwanted behaviour from similar text alone. Identity-based tracking needs separate justification and permission.

Allow reversible local decisions such as Reviewed, Keep visible in workspace and Dismiss suggestion. Corrections change the local interpretation. They do not hide YouTube comments or train a model without consent. If serious safety routing cannot be validated, show a general review queue and avoid urgent-detection claims.

## D. Feature inventory

Priority P0 protects correctness, safe use and demo credibility. P1 tests the core product. P2 follows demonstrated demand. P3 requires separate research. Complexity is relative engineering effort, not an estimate of elapsed time. Status describes the capability as a whole.

| Feature | What it does | Beneficiary and value | Status | Dependencies | Priority | Complexity |
|---|---|---|---|---|---|---|
| Synthetic sample | Clearly labelled practice import | Creator can try safely | Already implemented | Fixtures | P0 | Low |
| Paste and bounds | Validate count and length before submit | Creator avoids failed batches | Needs improvement | Shared limits | P0 | Low |
| Stable batch identities | Match each result in order | Creator can trust individual rows | Already implemented | Pydantic | P0 | Low |
| Gemini reconciliation | Recover valid rows and expose uncertainty | Reviewer sees gaps | Already implemented | Validated schema | P0 | Medium |
| English and classification | Separate criticism, attacks and uncertain wording | Creator retains signal | Needs improvement | Held-out evaluation | P0 | High |
| Local rules | Analyse without AI credentials | Demo users can work offline with local services | Already implemented | Local backend | P0 | Low |
| Public video import | Import bounded public top-level comments | Channel manager avoids copying | Needs improvement | API policy and key | P0 | Medium |
| Provider resilience 1.4 | Timeouts, safe errors, partial recovery, quota handling | Operator limits failures and cost | Planned | Mocked failure suite | P0 | Medium |
| Frontend consistency 1.5 | Correct source, counts, metadata and request lifecycle | Creator avoids stale decisions | Planned | Batch identity and import contract | P0 | Medium |
| Reading modes | Four choices, protected navigation and reveal | Creator controls exposure | Needs improvement | Safe rendering | P0 | Medium |
| Search and filters | Find questions, requests, issues and unknowns | Reviewer avoids omissions | Needs improvement | Consistent filter semantics | P0 | Low |
| Provider choice and consent | Preview transfer and allow local analysis | Creator controls disclosure | Needs improvement | Backend capability endpoint | P0 | Medium |
| Accessible workspace | Dialog focus, readable labels, narrow layouts | All reviewers can complete tasks | Needs improvement | Browser tests | P0 | Medium |
| Evidence-linked findings | Cite exact rows, exclusions and sample sizes | Creator verifies claims | New proposal | Source references and grouping | P1 | Medium |
| Feedback-first briefing | Prioritise a few decisions and appreciated practices | Creator saves reading time | New proposal | Findings and protected views | P1 | Medium |
| Questions and requests | Separate topics and evidence of replies | Educator spots gaps | Needs improvement | Thread coverage for reply status | P1 | Medium |
| Content opportunities | Suggest editable evidence-linked actions | Creator chooses next work | Needs improvement | Findings | P1 | Medium |
| Feedback preservation | Extract the actionable point from hostile input | Creator avoids repeated exposure | Needs improvement | Grounding checks | P1 | High |
| Reply drafts | Edit, copy and discard with explicit approval | Creator retains voice | Planned | Clipboard fallback | P1 | Low |
| Local care decisions | Review, keep, dismiss and undo | Moderator finishes work | Planned | Session state | P1 | Medium |
| Follow-up prototype | Connect one request to a reversible decision | Creator tests ledger value | New proposal | Evidence links | P1 | Low |
| Policy and deployment controls | Permissions, abuse limits, disclosures, secret handling | Operator can run safely | Planned | Approved deployment model | P0 | High |
| Saved sessions and preferences | Opt-in state and deletion | Returning creator preserves work | New proposal | Retention model and migrations | P2 | Medium |
| Community Memory | Merge, split, correct, expire and forget topics | Creator sees recurrence | New proposal | Durable evidence and permissions | P2 | High |
| Audience Promise Ledger | Track commitments, partial completion and reopening | Creator follows through | New proposal | Decision history and outcomes | P2 | Medium |
| Historical comparisons | Compare like-for-like periods with uncertainty | Creator evaluates change | Research required | Eligible comparable samples | P2 | High |
| Reply and creator-response import | Link parent, reply and verified channel | Creator avoids redundant answers | Research required | Quota, permission and coverage | P2 | High |
| Accounts, teams and recovery | Separate workspaces, roles, backups and audit | Publishing teams delegate safely | Research required | Hosted multi-user demand | P2 | High |
| Serious safety triage | Escalate possible severe harm without diagnosis | Reviewer protects attention | Research required | Expert testing and human process | P2 | High |
| Livestreams and community posts | Extend permitted context | Live creators see more discussion | Research required | Supported APIs and consent | P3 | High |
| Opportunity discovery | Turn authorised group feedback into research briefs | Institutions validate needs | Research required | Governance and de-identification | P3 | High |

## E. Architecture and source feasibility

### YouTube and Gemini are launch decisions

Technical access alone does not settle permitted use. This is a product risk assessment, not approval from Google or jurisdiction-specific legal advice.

- **Derived analytics.** The [general developer guide](https://developers.google.com/youtube/terms/developer-policies-guide) limits derived data. The [additional analytics policy](https://developers.google.com/youtube/terms/derived-metrics-policy) describes conditional support for aggregate viewer sentiment based on comments under an amendment. Verify the project's acceptance and exact use case before relying on it. Do not assume this covers per-comment toxicity, external model transfers, topic histories or public comparison reports. Seek documented clarification where unclear.
- **Ownership and retention.** [YouTube developer policies, section III.E](https://developers.google.com/youtube/terms/developer-policies/) restrict aggregation and authorised viewing. Public URLs do not prove ownership. Even under the [additional policy](https://developers.google.com/youtube/terms/derived-metrics-policy), eligible statistical and derived measures may qualify for up to 36 months under conditions, while comment text remains subject to 30-day refresh or deletion. Build for earlier expiry. Never infer permission to keep copied comments or paraphrases indefinitely. Do not combine independent channels into public benchmarks.
- **Gemini.** [Gemini API terms](https://ai.google.dev/gemini-api/terms) specify adult professional/business use, restrictions on clients likely to be accessed by minors, and data-use conditions including possible human review for unpaid services. Verify applicable account, region, payment tier and processing terms. Remove author labels and likes from model payloads unless essential. A checkbox cannot resolve a student-facing deployment. Do not send private or sensitive data through an unpaid demo.
- **Interim decision.** Use synthetic examples for the public demo until review is complete. For an authorised pilot, document source, purpose, lawful basis, processor terms, retention, deletion and who may inspect originals. Pasting or hashing content does not override source restrictions.

### Communication coverage

| Source | Supported path or gap | Proposed phase |
|---|---|---|
| Video comments | [commentThreads.list](https://developers.google.com/youtube/data/reference/rest/v3/commentThreads/list) supports video selection, page tokens and 1–100 items per page. Report order, limit and actual results. | Harden existing read-only import after policy review. |
| Replies and discussion context | [Thread resources](https://developers.google.com/youtube/data/reference/rest/v3/commentThreads) may contain only some replies. Use [comments.list with parentId](https://developers.google.com/youtube/data/reference/rest/v3/comments/list) for full accessible pages. | Fetch selectively, label missing pages and budget calls. |
| Creator answers | Match reply channel identifiers to a verified source channel where permitted. A reply is evidence of interaction, not proof of resolution. | Distinguish no reply observed, partial thread and creator-confirmed answer. |
| Questions, requests and later uploads | Derived from eligible comments and saved sources. Reimport can observe edits or repeat rows. | Use explicit snapshots first. Scheduled refresh only with permission, quotas and deletion controls. |
| Held comments or posting | [Official implementation guide](https://developers.google.com/youtube/data/guides/implementation/comments) describes authorised operations. | Exclude from MVP. Use official OAuth and narrow scopes if later justified. Never collect social passwords. |
| Community posts | No general community-post reading method verified in the [Data API reference](https://developers.google.com/youtube/v3/docs). A native UI feature does not guarantee API access. | Defer. No scraping or unsupported connector claims. |
| Livestreams | [Live chat listing](https://developers.google.com/youtube/data/reference/rest/v3/liveChatMessages/list) and [streaming](https://developers.google.com/youtube/data/live/streaming-live-chat) provide supported paths with separate lifecycle constraints. | Later live-only pilot. Do not promise a retrospective archive or real-time safety guarantees. |
| Email, DMs, forums, other networks | No current integration or verified general permission. | Per-source assessment of scope, retention, consent and deletion. No default collection. |

### Build on the current stack

Keep React/Vite, FastAPI, Pydantic, the existing provider adapter logic, deterministic test fixtures and presentation helpers. Add a small service for grouping after reconciliation. Keep routes thin. Keep analysis usable without persistence.

```
Permitted import → bounded batch with source references → existing analysis
    → reconcile and validate → evidence-backed findings → protected briefing
    → creator decision → optional saved topic → confirmed action → follow-up
```

**Evidence contract.** Add optional structured findings alongside legacy strings during migration. A finding carries an ID, kind, paraphrase, supporting and counterexample IDs, source coverage, uncertainty reasons, method and suggested action. The backend rejects unknown IDs, deduplicates references, verifies eligibility and recomputes counts. The model never owns totals, permissions, history or outcome state. Validate feedback extraction against fixtures with negation, quoting and multiple issues. When evidence fails, omit the claim and expose the gap.

**Grouping rules to test.** Start with a small controlled vocabulary for tutorial issues and a manual merge/split flow. Generate candidate groups using normalised wording, then test a provider-assisted approach against human-labelled pairs. Separate login implementation from password recovery, and loud audio from quiet audio. One comment may support multiple findings. Count it once per finding and disclose overlap. Never add topic counts to infer unique people. Hold unresolved rows outside conclusions until a creator supplies a separate interpretation.

**Historical integrity.** Keep platform, source type, source object ID, thread ID, comment ID, parent ID, published date, retrieved date, import order, completeness, revision and processing version distinct. Reimports of the same source ID do not add demand. Track edits without retaining unnecessary old text. Matching text from different IDs is a duplicate candidate, not proof of spam or a single author. Pasted imports lack stable identity unless explicitly supplied. Do not silently combine them across time.

Provisional evidence vocabulary, subject to evaluation:

- One eligible mention is a single observation. Two distinct supporting records permit a counted observation. Show source spread and suspected repetition.
- Call a topic recurring only after separate eligible uploads or observation windows with genuinely new evidence. Reimporting yesterday's sample never qualifies.
- Reserve trend language for at least three comparable periods with adequate denominators, compatible methods and stable direction. Three is a minimum design gate, not statistical proof. If coverage, source mix or classifier version changes, show counts and a caveat instead.
- Distinguish first observed from first occurred. Silence, removed evidence, missing replies and an incomplete page cannot establish improvement.

### Persistence proposal, subject to founder approval

| Entity | Minimum record and rules |
|---|---|
| Workspace and preferences | Owner, role, reading mode, consent and deletion policy. No account needed for a single-device prototype. |
| Source and session | Permission basis, source reference, retrieval and expiry, sample scope, coverage, provider and version, processing outcome. |
| Evidence and observations | Workspace-scoped native key or session-only ID, parent, revision, session membership and permitted text reference. Separate short-lived text from durable decisions. |
| Analysis and finding | Immutable run result, status and reason code, independent labels, supporting and conflicting evidence links. Recompute after exclusion. |
| Topic and membership | Creator-editable label, included findings, first and latest eligible observations, merge/split history and dismissed state. Counts derived from valid links. |
| Decision and action | Topic, owner, decision, explicit commitment flag, due or revisit date if chosen, note, history and undo. A request starts uncommitted. |
| Outcome | Creator-confirmed resource or note, date, addressed scope, remaining issue and later observations. Preserve publication and effectiveness separately. |
| Retention and audit | Expiry queue, revocation, source refresh, local corrections and deletion events. Avoid free-text logs and commenter profiles. |

Start with a session-only prototype. If creators return for earlier decisions, pilot **SQLite** on one private host with low write concurrency and versioned migrations. The [SQLite deployment guide](https://www.sqlite.org/whentouse.html) describes its suitability and concurrency limits. Choose **PostgreSQL** when concurrent workers, hosted tenants, managed recovery or shared access require it. Avoid a shared network SQLite file. Neither database supplies the product's permission model by itself.

Migration plan: define repository interfaces and schema constraints, create versioned migrations against synthetic fixtures, test empty and upgraded databases, then add opt-in saves. For a later move, rehearse a consistent export and import on staging, compare row counts, evidence edges, tenant isolation, expiry and computed totals, freeze writes for cutover and retain a tested rollback within retention rules. Do not import legacy comment batches without explicit permission.

**Operational requirements**

- Store only what each workflow needs. Prefer creator-authored notes and revocable references. When evidence expires, remove cached text, search entries and unauthorised derivatives. Recalculate or withdraw unsupported findings. Show “evidence unavailable” on permitted decisions. Offer inspect, export where permitted, correct, forget topic and delete workspace. Propagate deletion through backups on a documented schedule and replay deletions on restore.
- Check workspace and source permissions on every read, export and reveal. Separate owner, reviewer and summary-only roles when teams are justified. Protect credentials server-side, restrict origins, govern session access, validate payload size, cap pages, stop token loops and rate-limit before external calls. CORS is not authentication.
- Add explicit provider deadlines, cancellation, bounded retries with backoff only for transient failures, and safe error codes. Avoid retrying quota denial blindly. Never silently replace failed Gemini analysis with demo labels. Display partial coverage.
- Track request count, token volume, latency, unresolved reasons, page failures, quota consumption and approximate cost per completed briefing. Use actual measured usage and applicable provider rates, no invented unit economics. Do not log source text, handles, credentials or full URLs. Cache only if permitted, scoped by tenant, revision, provider, policy version and expiry.
- Use recorded synthetic provider contracts, deterministic grouping tests, deletion and restore drills, cross-workspace denial tests, keyboard and screen-reader checks. Mock time and pagination. Evaluate new models against a held-out corpus separately from the existing regression examples.

## F. Student and community opportunity discovery

Treat this as a separate adult professional research workflow with its own governance review. Start with an authorised staff facilitator and an opt-in, purpose-specific feedback collection. Do not expose student discussions through a public search product. Do not launch a student-facing Gemini client under the current assumptions.

**Synthetic example.** A university partner receives repeated reports of failed study-group coordination. The observation is that participants reported difficulty. A possible explanation is timetable mismatch. An alternative is that available groups do not feel welcoming. A proposed project is a facilitated study-partner matching pilot. Before writing software, interview participants and nonparticipants, audit existing study groups, offer a manual sign-up trial, and assess actual matches, repeat participation, accessibility and safety. If participants already have partners but need compatible times, a scheduling intervention may be the better project.

Every opportunity brief should separate observed communication, coverage and exclusions, competing explanations, potential beneficiaries, existing alternatives, a proposed experiment, decision owner and evidence that would invalidate it. Require human review before dissemination. Remove direct identifiers, suppress small or identifying groups and combinations, review unusual quotations for re-identification, avoid sensitive-trait inference and label allegations as unverified. There is no universal safe group size. Agree context-specific release rules with the data steward. Never interpret mention volume as population prevalence.

## G. Missing problems and validation agenda

The following frequencies, severity, benefits and engineering estimates are hypotheses for interviews, not measured prevalence. H, M and L mean high, medium and low.

| Segment and problem | Expected frequency / severity | Current workaround | Potential value | Complexity / privacy risk | Validation and horizon |
|---|---|---|---|---|---|
| Tutorial creators lose useful criticism inside attacks | Per upload / H | Studio filters, delegated reading | Retain specific fixes with less exposure | M / H | Compare protected briefing with direct review on matched synthetic batches. MVP. |
| Creators forget earlier commitments | Weekly / M–H | Notes, spreadsheets, boards | Fewer missed follow-ups | M / M | Observe two publishing cycles and compare retrieval time. Next release. |
| Small publishing teams answer twice or miss handoffs | Daily / M | Shared inbox, chat | Clear ownership and fewer duplicated replies | H / H | Reconstruct a recent missed response with a manager. Later team pilot. |
| Students select projects without validating a need | Per term / M | Surveys, suggestion forms, personal guesses | A falsifiable project brief | M / H | Staff-led opt-in study and manual pilot. Separate research. |
| Universities miss recurring access barriers | Per course / H | Evaluations and help desks | Earlier curriculum or accessibility changes | H / H | Compare against approved support themes and independent interviews. Institutional pilot. |
| Community organisers hear mainly from vocal participants | Monthly / H | Meetings, polls | Identify overlooked questions and gaps in participation | H / H | Validate with offline outreach and minority viewpoints. Future. |
| Small businesses repeatedly explain confusing instructions | Weekly / M | Reviews and support inbox | Improve a guide and check for recurrence | M / M–H | Compare tagged enquiries before and after a revision, controlling for volume. Future. |
| Nonprofits lose service-access feedback between programmes | Per programme / H | Case notes and surveys | Tie an operational change to a reported barrier | H / H | Partner-led, de-identified retrospective with service users. Future. |
| Local service teams encounter repeated transport or access complaints | Ongoing / H | Complaint logs, public meetings | Direct investigation without asserting unverified failures | H / H | Compare with service records and targeted consultation. Research only. |

Additional gaps worth designing for:

- **Discovery versus delivery.** A resource may exist but be difficult to find. Offer linking, timestamps, descriptions and corrections before proposing another video.
- **Minority needs.** One credible accessibility or safety concern can be important. Give creators an explicit priority override with a reason. Do not bury it beneath popular requests.
- **Disagreement and counterevidence.** Some want faster pacing, others slower. Show both and consider chapters or optional detail. Avoid averaging away the conflict.
- **Audience acknowledgement.** An internal decision does not tell a viewer they were heard. Offer an editable update tied to the confirmed resource, with manual posting and a separate record of whether acknowledgement occurred.
- **Correction and reversibility.** A merged topic can be wrong. Separate “dismiss recommendation” from “delete evidence” and preserve an explanation of changed counts.
- **Creator workload.** Surface the most useful changes since the last review, unfinished commitments and newly observed issues. Avoid a second infinite inbox or a guilt-inducing score.

### What would make this worth paying for?

Test whether a solo publisher pays for dependable follow-up and time saved, and whether a team pays for handoffs, permissioned evidence and defensible reporting. Start with interviews about the last missed request and the tool currently used. Then ask for a paid pilot after a real second review. Do not infer willingness to pay from competitor prices. Compare a simple per-workspace subscription with transparent usage limits against occasional paid reports. Avoid charging by the number of harmful comments detected. Portability and transparent correction should build trust. The accumulated, creator-corrected decision history is the possible retention advantage.

## H. Roadmap and validation gates

These are planning estimates for one engineer with founder review, assuming working local dependencies. External approvals and user recruitment are outside the estimates. Rank reflects dependencies and risk as well as differentiation. High feasibility means easier to deliver.

| Rank / horizon | Work | Impact | Feasibility | Risk | Differentiation | Exit test |
|---|---|---|---|---|---|---|
| 1 · Essential | Local journey audit and source-policy decision, half to one day | H | H | M | M | Observe a professional creator using synthetic data. Record exact failure points, time to first useful action and unintended exposure. |
| 2 · Essential | 1.4 provider reliability, one to two days | H | H | H | L | Simulate deadlines, disabled comments, 403, 429, malformed data and page-two failure. No raw errors or false success. |
| 3 · Essential | 1.5 frontend consistency, one to two days | H | H | M | M | Switching datasets during import or retry cannot mix results. Limits, counts, metadata and reveal preferences agree. |
| 4 · Hackathon | One evidence-backed briefing, two to three days | H | M | M | H | One repeated request and one hostile but useful observation can be traced to the exact eligible rows without exposing originals by default. |
| 5 · Hackathon stretch | One local decision, undo and editable reply, one to two days | H | H | M | H | Creator plans or declines, copies an edited draft and reverses a decision. State clearly expires on reload. |
| 6 · Before public demo | Privacy, accessibility, deployment and rehearsal, one to two days | H | M | H | M | Clean-browser demo, mobile and keyboard checks, safe failure states, realistic disclosure, no exposed public provider key or unbounded spend. |
| 7 · Next release | Opt-in persistence and policy-aware deletion, one to two weeks | H | M | H | M | Reload, deduplication, expiry, deletion and backup restoration pass. No unauthorised historical data survives. |
| 8 · Next release | Community Memory and ledger, two to four weeks | H | M | H | H | New evidence links to a corrected topic. Creator confirms partial or full completion and can reopen it. |
| 9 · Next release | Permitted replies, comparable snapshots and follow-up, two to four weeks | M–H | M | H | H | Incomplete threads never imply unanswered questions. Repeat imports add no false demand. |
| 10 · Longer term | Team roles, supported new channels and separately governed opportunity pilots | Unproven | L–M | H | Unproven | A partner demonstrates a recurring need, lawful access, measurable benefit and willingness to continue. |

**Deadline trade-off.** The README lists 27 December as the submission target. I did not independently verify the event deadline. The estimates above exceed the remaining calendar window if executed serially. Protect the demo rehearsal first. For a short runway use a clearly labelled synthetic tutorial batch, fix only blocking reliability and exposure defects, and show one narrowly tested evidence-to-decision flow if time permits. Cut database work, live integrations, account management, historical claims and extra navigation. If the evidence flow cannot be verified, demonstrate the existing working modes and label the ledger as a prototype plan. Do not represent unfinished 1.4 or 1.5 work as complete.

**Pilot design.** Recruit five to eight adult tutorial creators as a formative study, including people who delegate moderation. Ask them to bring a recent decision story, not a private export. Counterbalance equivalent synthetic batches across their existing method and the proposed briefing. Include duplicate imports, sarcasm, minority accessibility feedback, a potentially serious alert, opposite pacing requests and a partial fix. Ask them to find a need, verify it, preserve a hostile comment's useful point and decide what to do. Repeat after another publishing cycle.

Measure time to a correct decision, unsupported claims accepted, accidental reveals, number of originals intentionally opened, missed serious concerns, incorrect merges, edits to suggested actions and voluntary return for follow-up. Review outcome quality with human raters. Report disagreements and abstentions separately. Require zero invented evidence IDs, automatic source actions or accidental reveals in the acceptance set. Advance persistence only if repeated use reveals a genuine retrieval problem. If creators mainly need a one-off brief, test an export first. If they prefer direct moderation tools, narrow the audience rather than adding channels.

## I. Finished product definition

**CommentIQ is a feedback and follow-up workspace for adult professional creators and channel managers.** It turns permitted English comments into a short, source-linked account of what people appreciate, ask for and struggle with. Creators control how much original wording they see, decide what merits a response or change, and maintain a correctable history of commitments. After a change, they can inspect new evidence, distinguish delivery from resolution and reopen unfinished work. Every important finding can be challenged, corrected or removed. No comment or reply is changed on the source platform automatically.

## J. Founder decisions

| Decision | Recommended starting point | What depends on approval |
|---|---|---|
| Primary customer | Adult English-language tutorial creators publishing a series | Research recruitment, examples and positioning |
| Default exposure | Protected briefing, with explicit reveal per original | Navigation and whether sidebar actions may switch reading modes |
| Promise language | Call the UI Follow-up. Reserve promised for an explicit commitment | Ledger name and state transitions |
| Demonstration source | Synthetic material until source and processor permissions are documented | Live YouTube and Gemini scope |
| Processing and retention | Local-first choice. Save creator decisions only by opt-in. Minimise raw evidence lifetime | Database, export, deletion and hosting model |
| Evidence threshold | Show single observations, count repetition and defer trend claims | Copy, grouping evaluation and publishing standards |
| Monetisation | Validate with returning creators before setting a price | Subscription, reporting or team model |
| Expansion | Keep student and service discovery in separate partner-led research | Governance, provider eligibility and resource allocation |

**Next approval requested:** a local creator-journey review using synthetic English comments. No implementation milestone is authorised by this report.

## What becomes easier than ordinary comment analysis?

A creator can ask “What did I agree to fix, where did that request come from, what did I actually change, and what evidence still says it is a problem?” and follow one trail without repeatedly reading abuse or reconstructing work from reports, bookmarks and spreadsheets.

With separate permission and governance, a student team could turn an observed problem into a testable project brief, an organisation could trace a complaint to an accountable service change, and a community organiser could see which concerns remain unresolved and whose perspectives are missing. The shared value is continuity from evidence through a human decision to a checkable outcome, with uncertainty and missing evidence still visible.
