# Working with Codex

Codex should be used as an implementation partner, not as an unchecked project owner. It must follow the repository instructions in `AGENTS.md` and the scoped instructions under `backend/` and `frontend/`.

## Recommended loop

1. Give Codex one narrow task with acceptance criteria.
2. Ask it to inspect the relevant files and explain its plan before implementation.
3. Let it implement the feature and regression tests.
4. Ask it to run the relevant checks and report exact command output.
5. Review the diff, especially moderation decisions, provider calls, privacy, and UI states.
6. Only then commit and push the change.
7. Add a factual entry to `DEVELOPMENT_LOG.md`.

## First Codex task — repository audit

Paste this into Codex after opening the repository:

> Read `AGENTS.md`, `README.md`, `docs/PRODUCT_SPEC.md`, and `docs/UX_ACCEPTANCE_CHECKLIST.md`. Audit the existing implementation without changing files yet. Check backend routes, schemas, model integration, YouTube import, frontend workflows, visual design, accessibility, security, and tests against the product specification and ForgeHacks MVP scope. Return a prioritised list of P0 blockers, P1 improvements, and later work. For every finding, cite the file and function/component and explain the user impact. Identify anything that is claimed in the README but not actually implemented or verified. Do not assume an API works just because code exists. Do not redesign the app yet.

## Second task — fix critical correctness issues

After reviewing the audit, ask Codex to fix only the highest-priority correctness/security issues, with tests. Do not mix a full visual redesign into the same change.

## UI refinement task

> Review the existing frontend against `docs/UX_ACCEPTANCE_CHECKLIST.md`. Keep the current working features and overall navigation unless you can justify a specific problem. Make it feel like a real creator's moderation workspace: readable comment density, useful hierarchy, direct copy, credible states, and careful responsive behaviour. Remove generic AI aesthetics and decorative elements. Do not add fake analytics, fake integrations, or new tabs. Add/update component tests where the project supports them, run the production build, and report screenshots or specific manual checks still needed.

## Feature task template

> Implement [one feature]. First inspect the existing flow and list the files you expect to change. Acceptance criteria: [concrete observable behaviours]. Include loading, empty, error, permission/quota, and edge cases where relevant. Add regression tests. Preserve the product rules in `AGENTS.md`. Run the relevant tests/build and report exact results. Do not commit or push until I review the diff.
