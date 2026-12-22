# CommentIQ sprint handover

## Reliability review · 22 December 2026 · baseline 757f518

The API previously chose a configured provider when consent was omitted and returned demo results for a missing key. The React state reset alone did not overwrite the current selection. The browser now snapshots consent, checks backend compatibility and validates provider identity. Evidence warnings, consistent searches, individual reveal controls and fresh completion notes protect the creator workflow. See the product spec for filter and session rules.

Chrome ran 12 passing Playwright cases using the real workspace and local API at 1366×850 and 375×812. A verified local sample analysis, B keyboard evidence reveal and reset, C ambiguous paste, D decisions and clipboard fallback without publication, E mocked Gemini failure and F search with section reset. G covered both viewports. Access screen rendering was checked separately. Physical devices, other engines, live Gemini and live YouTube remain unverified. Backend 96 passed, frontend 20 passed, production build succeeded.

The residual request prototype groups exact token sequences after removing common English request phrases. Named authentication and PostgreSQL buckets remain broad. In backend/tests/test_topics.py the prior catch-all linked five correct and five incorrect pairs, missing zero. The candidate linked three correct and zero incorrect pairs, missing a paraphrase and a misspelling. Two of the 12 pairs were ineligible in both approaches. These synthetic annotations need independent human review. No general semantic accuracy claim follows.

Keep deployment private. The rolling budget is shared by all clients in one process and resets on restart. There is no authentication or cross-worker quota. Add gateway limits, access controls, TLS, log redaction and dependency review before shared deployment. The experimental SDK retry override needs review after upgrades. Frontend npm audit reported no known vulnerabilities. Python dependency compatibility passed without a vulnerability scan.

## Previous sprint

22 December 2026 · Starting revision 520e80c · Adult professional creators and channel managers · English comments only

## What to try locally

Use the synthetic sample and leave Gemini unchecked. Prepare the briefing. Compare the audio findings, inspect one supporting original and review the useful point inside a personal attack. Open Questions & requests, inspect login requests and plan a worked example. In My follow-up, record what you did and confirm Addressed. An optional audience update can be edited and copied. The audience outcome remains unknown. Clear the decision. Confirm that no source action occurred.

Try an all-ambiguous paste, then a batch containing both praise and one serious threat. Check the order, denominators and original wording. Try a search, move between reading modes, switch sections and confirm prior originals are concealed. Repeat on a narrow screen and with keyboard-only navigation. These are manual acceptance tasks, not a claim that the browser walkthrough has run.

## Delivered and verified

- **d914613** introduces local-only API selection, Gemini ID/text minimisation, timeout and storage options, clearer provider failures, stricter YouTube URLs, bounded retrieval, source metadata, skip notices and partial recovery.
- **3f759fc** adds deterministic findings tied to current comment IDs, protected reading by default, opposing feedback, caption cues, priority ordering, session decisions, editable drafts, evidence-based filters, guarded imports, metadata joins and a native import dialog. Removed personal account and private workspace claims.
- The development log records the test commands and outcomes. Regression checks use synthetic inputs and mocked providers. React static rendering verifies protected output and the distinction between a recorded action and an audience outcome. No live credentials or audience data were needed.
- No authentication, database, storage service, scheduled analysis, tracking SDK, automated moderation or publishing. The earlier strategy draft predates these changes and was left unmodified outside the commits.

## Positioning and market evidence

Help a tutorial creator extract a useful change from difficult feedback, verify the evidence and record a decision without involuntarily rereading every original.

| Publicly documented product | Existing strength | What to test here |
|---|---|---|
| [YouTube Studio](https://support.google.com/youtubecreatorstudio/answer/9482367) and [comment topics](https://support.google.com/youtube/answer/14239105?hl=en) | Native review, replies and topic summaries | Can the creator reach a supported editorial decision with fewer unnecessary reveals? |
| [Siftsy](https://siftsy.com/pricing) | Comment sampling, resync and historical analysis | Can a single publisher understand coverage and correct a finding? |
| [Respondology](https://respondology.com/pricing/) | Adjustable automated moderation at brand scale | Can a creator preserve useful criticism while reviewing the personal attack separately? |
| [FeedPulse](https://feedpulse.app/) | Categorised feedback and trends | Can a publisher distinguish a request from work already completed? |
| [Canny](https://help.canny.io/en/articles/8202451-autopilot) and [ReplyDial](https://replydial.com/) | Feedback grouping and roadmaps, or an advertised creator backlog rollout | Does connecting creator decisions to later evidence beat a separate board or spreadsheet? |

These are vendor descriptions. No independent accuracy, exclusivity or willingness-to-pay claim follows. Classification, topic reports and suggestion lists are common. The harder work is preserving meaning during hostile review, managing corrected topics over time, respecting evidence expiry and checking whether a change helped. The current product tests only the first part of that journey.

## Privacy, policy and operating limits

**Launch gate.** Use synthetic examples until the founder verifies project-specific permissions. Technical access to a public video alone does not establish ownership, authority to aggregate, or permission to transmit material to a third party. This assessment is not legal clearance.

- [YouTube developer policies](https://developers.google.com/youtube/terms/developer-policies/) restrict aggregation, authorised access and retention. Check the exact ownership and consent context. Map revocation and deletion deadlines by data type. Implement source refresh, purge, evidence invalidation and backup expiry before saving API data.
- [Additional derived metrics policy](https://developers.google.com/youtube/terms/derived-metrics-policy) describes conditional aggregate sentiment analysis under an amendment. Confirm acceptance and eligibility for the specific project, including any per-comment classifications and external AI processing. Some eligible statistical and derived measures may qualify for up to 36 months under conditions. Comment text still requires refresh or deletion within 30 days. Do not infer unlimited retention of paraphrases, embeddings or topic history.
- [YouTube quota calculator](https://developers.google.com/youtube/v3/determine_quota_cost) lists one unit per commentThreads.list call. This implementation requests at most five pages and 100 comments total, so budget up to five list calls per import. Check the actual project quota. Retries are new requests. [Thread resources](https://developers.google.com/youtube/data/reference/rest/v3/commentThreads) can omit replies. The app imports no replies and cannot assert that a question is unanswered.
- [Gemini terms](https://ai.google.dev/gemini-api/terms) restrict the intended audience and explain data processing, including potential human review for unpaid services. Confirm region, account, paid status, processor terms and consent. The dashboard starts local and resets permission after a request or import. A direct API caller must specify local_only=true to guarantee local analysis. Gemini receives IDs and text when selected and configured. Interaction store=false does not guarantee zero provider retention. No sensitive exports.
- [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing) varies by model and usage. Measure actual input and output tokens, attempts, latency and completed batches before estimating unit cost. A 100-comment cap does not guarantee a token budget. Add server rate limits, token and spending controls and safe telemetry before public access. Do not log payloads, handles, keys or full provider URLs. The current age declaration and CORS rules are not authentication.

## Roadmap and design decisions

### MVP now

1. Run the local creator walkthrough, including copying, dialog focus, keyboard controls, cancellation, narrow screens and accidental disclosure tests. The current tests do not exercise real browsers or clipboard permissions.
2. Verify provider and YouTube permissions, then run authorised live integration checks. Test the model schema, quota failures, retry limits and SDK behaviour. Keep the demo synthetic until cleared.
3. Evaluate grouping on a held-out English corpus. Current rules identify a small set of tutorial issues and broad buckets. Questions in one list may be unrelated. Language and safety cues can miss genuine problems. Counts refer to comments and can include repeated wording. Do not infer distinct viewers, consensus, confidence percentages or historical change.
4. Improve the editorial workflow based on observed tasks. Compare with Studio plus notes. Include opposites, minority concerns, single urgent reports and a creator who prefers no originals. Remove controls that do not help.

### Next phase, designed only

A durable Audience Promise Ledger requires real permissioned evidence and a user who returns. A request starts uncommitted. Record creator, decision, note, date and related resource. Keep first observed, last observed, publication date, distinct source count, source coverage, interpretation uncertainty and creator confirmation separate. A matching new upload can suggest a link but never proves an action or outcome.

Community Memory should support correction, split, merge, dismissal, forgetting and reopening. Never compare position IDs across pasted sessions. Reimports of known native IDs cannot increase counts. Require distinct observations to claim recurrence. Compare coverage, time windows and analysis versions before suggesting change. Report missing evidence and contradictory accounts. A decline in complaints alone cannot demonstrate resolution. The [architecture](../ARCHITECTURE.md) describes the storage candidate and migration path. No persistent storage has been authorised.

Evaluate usefulness with opt-in pilots. Measure accepted, corrected and dismissed suggestions per reviewed finding, decisions per reviewed request, explicitly confirmed actions per commitment, and later reports per comparable sample. Compare time to a correct decision against each creator's normal method. Track missed serious concerns, accidental reveals, abstentions and incorrect flags against human-labelled fixtures. No performance claims or product telemetry are implemented.

### Long-term research

A separate Problem Discovery Engine could support adult university staff, student organisations, businesses, nonprofits or community organisers with lawful, opt-in material. First aggregate observations and identify conflicting accounts. Separate affected needs from unverified hypotheses. Review missing voices, small-group identifiability and unusual quotes. Validate through interviews, a survey or a manual experiment before issuing a project brief. An example hypothesis is that revision groups cannot coordinate schedules. Test a manual matching session and investigate alternative explanations before proposing an app. No student-facing Gemini access, profiling, sensitive-trait inference or public complaint harvesting.

### Founder decisions before expansion

- Approve the first pilot audience and the trade-off between protected reading and direct inbox access.
- Decide which data sources and processors are permissible and who may inspect source evidence.
- Choose whether creator notes should survive reload, what may be retained and who controls deletion.
- Set the evidence standard for recurrence and the release criteria for serious care alerts.
- Validate demand and willingness to pay before investing in team accounts or a subscription model.
