# ForgeHacks development log

This log records work created during ForgeHacks December 2026. Keep it updated with dated entries as features are built and tested.

## 22 December 2026 — Initial implementation

- Defined CommentIQ as an AI audience-intelligence and creator-side community-care tool.
- Created a React dashboard for audience metrics, insights, content opportunities, comment exploration and review filtering.
- Created a FastAPI backend with an analysis endpoint and health check.
- Added Gemini-powered analysis through the current Interactions API with structured JSON output, plus explicit local demo mode when no API key is configured.
- Added an 18+ professional-use confirmation screen and free-tier data-handling notice to align with Gemini API terms.
- Added classification dimensions for sentiment, comment category and toxicity separately.
- Added a rule to preserve useful criticism inside abusive comments and offer a respectful rewrite.
- Added a creator-side moderation review flag; no comments are automatically deleted.
- Added public YouTube top-level comment import and pasted-comment import.
- Added backend tests for health, criticism-versus-toxicity handling and YouTube video ID parsing.
- Backend tests: 3 passed in the available environment.
- Environment limitation: package installation and frontend dependency installation could not be completed in this isolated build environment because outbound package network access is unavailable. Verify dependency installation and frontend production build on the development machine.

## Next entries

Add a dated entry for each meaningful feature, test, integration, deployment and demo improvement. Do not claim an integration works until it has been tested with real credentials.

## 22 December 2026 — Codex and product-quality guardrails

- Added root and scoped `AGENTS.md` guidance so Codex receives durable product, security, testing, and UI instructions.
- Added a product specification, UX acceptance checklist, and step-by-step Codex workflow.
- Verified backend tests using the system Python from `backend/`: `python -m pytest -q` — 3 passed.
- The checked-in `backend/.venv` does not contain pytest, so the above result used the system Python environment; recreate a clean virtual environment and install `backend/requirements.txt` on the development machine.
- Frontend production build was attempted with `npm run build` but could not run because dependencies are not installed (`vite: not found`). Run `npm install` and then `npm run build` locally.
- GitHub repository `OtingaMark/CommentIQ` is public but empty. The connected GitHub integration returned HTTP 403 when attempting to create the first file, so no files or commits have been pushed by this environment. Seed the repository from this project folder using Git on the development machine.

## 22 December 2026 — Starter import verification

- Imported the provided `CommentIQ-Codex-Ready.zip` project into the repository root.
- Installed backend requirements into the ignored `backend/.venv`; `python -m pytest tests` from `backend/` — 3 passed.
- Installed frontend dependencies without creating a lockfile; `npm run build` from `frontend/` — passed.
- No provider credentials or real comment data were used.

## 22 December 2026 — YouTube setup message correction

- Removed the CSV-import fallback claim from the YouTube-not-configured response; CSV import is not implemented.
- Added a regression test for the missing-key response.

## 22 December 2026 — Safer comment reading and emoji cues

- Added positive-first, summaries-only, negative-first, and all-comment views; summaries omit original comment wording and keep sentiment distinct from safety labels.
- Made sidebar destinations open their corresponding view, added backend-unavailable guidance with an analysis retry, and kept prior analysis visible while retrying.
- Updated demo analysis to recognize selected positive, negative, and ambiguous emoji cues without treating emoji alone as toxicity; clarified emoji context for Gemini.
- Backend tests: `python -m pytest -q` from `backend/` — 5 passed (one Starlette/httpx deprecation warning).
- Frontend tests: `npm test` from `frontend/` — 3 passed.
- Frontend production build: `npm run build` from `frontend/` — passed.
- Browser check: sample analysis completed; positive-first, summaries-only, negative-first, and Audience questions navigation responded as intended.

## 22 December 2026 — Repository reconciliation

- Used `git rm --cached` to untrack the three unrelated Git links and the seed JSON file introduced in `fdd18f6`. Added root-specific ignore rules for both unrelated project directories.
- Verified all three directories still exist and the local JSON file's SHA-256 hash is unchanged. `git check-ignore` matched all four paths. The staged diff for backend, frontend and docs was empty.
- Earlier commits retain the original entries. No application code changed.

## 22 December 2026 — Feature 1.1, stable comment identities

- Centralised analysis ID assignment, reserved supplied IDs before generating missing ones and rejected invalid batches without echoing submitted text. Preserved original text and input order in successful responses. Duplicate or missing Gemini records currently fail the batch pending partial recovery in 1.2.
- Backend `.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short` passed 25 tests with two dependency deprecation warnings. Gemini was mocked.
- Frontend `npm.cmd test` passed 3 tests. `npm.cmd run build` passed. A FastAPI TestClient response piped to Node verified repeated text, ID collisions and totals across all four reading modes. Browser interaction beyond the adult confirmation was not tested. No lint or type-check scripts are configured.

## 22 December 2026 — Feature 1.2, Gemini reconciliation

- Matched validated IDs in submission order. Kept usable rows, marked missing, ambiguous and malformed matches unresolved and reported ignored records. Withheld unreliable batch insights. Returned safe retry guidance when no classification survived.
- Updated dashboard totals, review filtering and protected reading modes. Unresolved rows have no sentiment, safety label, confidence or filtering recommendation.
- Backend `.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short` passed 47 tests with two dependency deprecation warnings. Frontend `npm.cmd test` passed 8 tests and `npm.cmd run build` passed. A mocked Gemini response went through FastAPI TestClient and React static rendering for all four modes. No live Gemini or interactive browser test ran.

## 22 December 2026 — Feature 1.3, classification integrity and English scope

- Added local English and ambiguity checks, Gemini abstentions and checks for conflicting labels. Preserved unresolved originals and excluded them from classification totals. Demo rules distinguish direct attacks, criticism, sarcasm, requests and promotional wording. Recognised feedback drives specific rewrites.
- Added a synthetic corpus shared by local and mocked Gemini tests. The first run caught a conflicting emoji cue and a stale identity-test count. Corrected both and added coverage for negation, contradictory provider suggestions and all-unresolved searches.
- Backend `.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short` passed 61 tests with two dependency deprecation warnings. Frontend `npm.cmd test` passed 9 tests. `npm.cmd run build` passed. A mocked FastAPI response rendered through React in all four modes with the unsupported original hidden in protected views.
- English detection and wording checks are heuristic. No translation, live Gemini evaluation or interactive browser session was used.

## 22 December 2026 — Provider safeguards

- Started on main at 520e80c. Preserved the existing untracked strategy draft. Bounded imports to 100 comments and five pages, returned source IDs and warnings for incomplete pages, and replaced raw YouTube errors with recovery guidance.
- Added optional local_only analysis, a 30-second Gemini request timeout and store=false. Model input contains IDs and text only. No change to external account retention policies is implied.
- Backend `.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short` passed 79 tests with two dependency warnings. Both providers mocked.

## 22 December 2026 — Evidence-based briefing and session follow-up

- Built priority-ordered findings from reconciled comment IDs, including opposing audio reports, caption concerns, questions, requests and unresolved material. Added protected review, evidence-specific filters, a session decision record and editable copy-only drafts. Reanalysis clears decisions after confirmation. No historical tracking or posting.
- Dashboard defaults to local analysis per request. Added import notices, paste limits, source metadata binding, native import dialog and stale request guards. Removed simulated account and private workspace indicators.
- Backend `.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short` passed 84 tests with two dependency warnings. Frontend `npm.cmd test` passed 17 tests, including React static rendering. `npm.cmd run build` passed (1,576 modules).
- A temporary synthetic integration check stalled when piped and initially failed on working directory and sandboxed bundling. With the steps separated, the five briefing sections rendered successfully. Removed the temporary script. Interactive browser, live YouTube and live Gemini remain unverified.

## 22 December 2026 — Product and policy handover

- Updated README, product specification and architecture. Added docs/SPRINT_HANDOVER.md covering competitors, data retention and permissions, the MVP, future memory and discovery work, manual checks and remaining release risks.
- Reviewed the documentation diff and verified the pre-existing untracked strategy draft still has its initial SHA-256 hash. No live processing, persistence or approval is claimed.

## 22 December 2026 — Explicit provider selection

- Reproduced missing-key fallback and unsafe omitted API mode on 757f518. React captured the current selection correctly. Now the request is constructed explicitly before reset, the API defaults to local, missing Gemini returns 503 and the dashboard checks contract version and returned provider. Preserved the untracked strategy draft.
- Backend `.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short` passed 85 tests (two dependency warnings). Frontend `npm.cmd test` passed 18, `npm.cmd run build` passed. Provider tests use mocks.

## 22 December 2026 — Evidence and session integrity

- Reproduced null evidence access, search limited to one list and automatic display of flagged and unresolved originals in All comments. Added validation, partial warnings, linked search and per-item reveals. Completion now requires an action note with two words and eight characters. This checks form only.
- Backend pytest (same command above) passed 85 with two warnings. Frontend `npm.cmd test` passed 20 including malformed rendering and decision isolation. `npm.cmd run build` passed.

## 22 December 2026 — Bound API requests and provider work

- Both POST endpoints enforce JSON, 2,400,000 bytes including streams and a shared 120 starts per rolling minute per process. Restricted metadata and CORS, disabled YouTube redirects and bounded pagination tokens.
- SDK inspection showed attempts=0 becomes one retry. A per-client Interactions override now gives exactly one POST under a mocked HTTP 503. This depends on SDK internals. No live calls.
- Backend pytest 94 passed with three warnings. Frontend 20 passed and build passed during this slice. Shared limits do not provide authentication or distributed quota control.

## 22 December 2026 — Candidate request grouping

- Replaced the residual catch-all with numbered wording matches and individual abstentions. Kept existing named buckets, original evidence and classification unchanged.
- 12 provisional synthetic pairs in test_topics.py. Old residual bucket TP/FP/FN 5/5/0, candidate 3/0/2. Missed spelling variation and paraphrase. No human labels available yet.
- 96 backend tests passed (three warnings), 20 frontend tests passed and Vite production build passed.

## 22 December 2026 — Interactive creator checks

- Split access-screen rendering from the tested workspace. Playwright runs real Chrome on Vite and FastAPI with provider keys disabled, synthetic content and mocked Gemini failure. Browser setup initially hit sandbox resolution and loopback restrictions. Serving the fixture via Vite and locating the exact finding heading resolved setup and ambiguous selectors.
- Frontend npm.cmd run test:e2e -- --reporter=list --timeout=12000 passed 12/12 in 14.6s. A–F at both sizes cover G. The access screen rendered separately without automated age attestation. No live Gemini or YouTube verification.
- Backend .\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short passed 96 with two deprecations and one experimental SDK warning. Frontend npm.cmd test passed 20 and npm.cmd run build passed in 3.26s. No dedicated lint or type-check scripts. npm.cmd audit --audit-level=high --fetch-retries=0 reported zero vulnerabilities. Backend .\.venv\Scripts\python.exe -m pip check found no broken requirements, which checks compatibility only.

## 22 December 2026 — Reliability handover

- Updated README, architecture, product specification and handover with API consent, evidence and reading rules, session loss, browser results, provisional evaluation and deployment gaps. Documentation-only review with git diff --check.

## 23 December 2026 — Founder walkthrough preparation

- Clarified external processing beside the one-use Gemini checkbox and linked the explanation for assistive technology. Chrome checks cover the disclosure and withdrawing consent on desktop and mobile.
- Added a facilitator guide, independent creator invitation draft, private blank session record and ignored notes folder. No participant observations collected or messages sent.
- Local backend .\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short passed 96 with three existing warnings. Frontend npm.cmd test passed 20, npm.cmd run build passed and npm.cmd run test:e2e -- --reporter=list passed 14. These are local runs. No dedicated lint or type-check scripts.
- Production preview root returned HTTP 200. API health returned contract 2. With provider credentials disabled the synthetic sample returned 12 submitted, 11 classified and one unresolved. The browser suite tests the workspace fixture separately from the entry screen. Human entry, comprehension and actual reuse remain unverified.

## 23 December 2026 — Local walkthrough connection

- Reproduced a missing CORS header for localhost when the configured preview origin was 127.0.0.1. Both standard HTTP aliases on port 5173 now work with either local setting. Custom origins stay exact.
- Backend .\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short passed 97 with three warnings. Restarted the credential-disabled backend. Invoke-WebRequest GET health, OPTIONS preflight and POST analysis each returned 200 with the expected origin for both aliases. Local sample returned 11 classified and one unresolved out of 12. The reporting browser tab was not inspected.

## 23 December 2026 — Feedback report design review

- Public reference review covered Siftsy, Respondology, YouTube Help, Linear, Notion, Stripe and Figma. FeedPulse had no readable content and Studio was inaccessible. Used contextual actions, linked evidence and concise report rows. No account access or creator study.
- Four destinations with Improvements inside Feedback. Linked highlights use verified groups. Added English appreciation cues, explicit general praise fallback, conflicting audio recommendations and separate tutorial, resource and reply suggestions. No new storage, provider or API fields.
- Backend .\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short passed 99 with three dependency warnings. Frontend npm.cmd test passed 22 and npm.cmd run build passed. npm.cmd run test:e2e -- --reporter=list --timeout=15000 passed 28 Chrome checks at 375×812, 768×1024, 1100×768 and 1366×850. Inspected desktop and mobile screenshots and refined spacing, copy and repeated notices. No dedicated lint or type-check scripts.
- Browser tests use a synthetic workspace fixture, real local backend and mocked external failure. Access screen checked separately. Live providers, other engines, physical devices and user comprehension remain unverified. Awaiting review before push.

## 23 December 2026 — Presentation verification

- Clarified the opening promise, removed a duplicate import warning and showed both counts for opposing audio reports. Added checks for loading, navigation, decisions, empty search, console errors and page exceptions.
- Backend .\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short passed 99 with three warnings. Frontend npm.cmd test passed 23. npm.cmd run build passed with VITE_API_URL set to http://127.0.0.1:8000.
- Port 8765 was occupied on the first browser attempt. With COMMENTIQ_TEST_PORT=8876, npm.cmd run test:e2e -- --reporter=list --timeout=15000 passed 32 in 31.2 seconds. Inspected Chrome screenshots for all four sizes. No unexpected console errors or uncaught exceptions. The mocked Gemini 503 is expected. Access confirmation remains a separate manual step.
- Local preview and bundle returned 200. Both local origins passed health, CORS preflight and local sample analysis. External origin received no permission. The synthetic batch had 11 classified, one unresolved and two flagged out of 12. Provider keys disabled. No commit or push.
