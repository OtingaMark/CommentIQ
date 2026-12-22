# UX acceptance checklist

Use this list during implementation and before recording the hackathon demo.

## Visual quality

- [ ] No generic purple/blue gradients, glowing blobs, glassmorphism, fake 3D art, or fake avatars.
- [ ] Not every section is boxed into identical cards; comments are readable in a dense list/table.
- [ ] Typography and spacing create hierarchy without decorative badges everywhere.
- [ ] Charts are included only when they communicate a real measure derived from the loaded comments.
- [ ] Sample content sounds like actual comments: varied lengths, slang, typos, mixed language, disagreement, and ambiguity.

## Product behaviour

- [ ] Sample data is clearly labelled and never presented as a connected account.
- [ ] Counts match the loaded dataset and active filters.
- [ ] Critical feedback is easy to find and is not grouped with abuse by default.
- [ ] Creators can choose positive-first, summaries-only, negative-first, and all-comment views; hidden original wording stays hidden in summary views.
- [ ] Emoji are treated as contextual tone cues, not proof of abuse.
- [ ] Each safety flag includes a concise reason and uncertainty language.
- [ ] Useful feedback inside a hostile comment is retained.
- [ ] Review actions clearly state whether they affect only CommentIQ or the source platform.
- [ ] Suggested replies can be edited and copied; no reply is published automatically.
- [ ] Loading, empty, no-match, API error, offline, permission, quota, and partial-import states are handled.

## Accessibility and edge cases

- [ ] All primary flows work with keyboard only.
- [ ] Focus is visible and modal focus is managed correctly.
- [ ] Inputs and icon-only buttons have accessible names.
- [ ] Contrast is readable and status is not communicated by colour alone.
- [ ] Layout works on mobile widths and with long comments/handles.
- [ ] Long text wraps safely; no overflow or clipped actions.

## Copy

- [ ] Headings say what the user is looking at.
- [ ] Buttons use direct verbs (Import comments, Analyse comments, Copy reply, Mark for review).
- [ ] Errors explain what failed and how to recover.
- [ ] No exaggerated claims about accuracy, safety, sentiment, or engagement growth.
- [ ] No generic filler such as “unlock insights”, “seamless”, or “supercharge”.
