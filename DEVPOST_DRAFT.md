# CommentIQ — ForgeHacks submission draft

## Tagline
AI that analyses social media comments, filters toxicity, uncovers audience sentiment, identifies questions and content opportunities, and helps creators build healthier communities.

## Track
Open Innovation

## Problem
Creators receive large volumes of comments containing praise, questions, useful criticism, spam and personal attacks. Basic sentiment tools often flatten this into positive or negative labels. That can cause creators to miss actionable feedback or treat legitimate criticism as harmful content.

## Solution
CommentIQ turns audience conversations into actionable intelligence. It analyses comments across separate dimensions—sentiment, intent/category and toxicity—then surfaces recurring questions, constructive feedback and content opportunities. Harmful comments can be separated for creator review while useful information inside them is preserved and rewritten respectfully.

## Target users
Adult professional content creators (18+), YouTubers, community managers and digital publishers.

## Technical approach and AI use
The application uses a React dashboard and a Python FastAPI backend. Public YouTube comments can be imported through the YouTube Data API; creators can also paste comments for analysis. Gemini’s Interactions API performs contextual classification with structured JSON output and generates grounded audience insights, content ideas, useful-feedback extraction and suggested replies. The analysis prompt explicitly distinguishes negative criticism from abuse and treats comment text as untrusted input. The dashboard keeps flagged content in a human-review queue; it does not automatically delete or publish anything.

## Real-world impact
CommentIQ helps creators respond to their audiences more thoughtfully, discover what viewers want to learn next, retain useful criticism, and reduce exposure to abusive or spam content. It supports healthier online communities without equating disagreement with toxicity.

## New work created during ForgeHacks
The hackathon build includes the CommentIQ dashboard, analysis API, Gemini integration, YouTube public-comment import, comment classification pipeline, creator-side review workflow, feedback-preservation and respectful-rewrite behavior, insight generation, tests and submission materials. Keep this section aligned with the actual features completed before submission.

## Demo checklist
- Show a YouTube video URL or pasted comments being imported.
- Analyse a mixed sample containing praise, a genuine question, constructive criticism, spam and an abusive comment that also contains useful feedback.
- Show that ordinary criticism remains visible.
- Show an abusive comment moved to the review queue while its useful signal is preserved.
- Show audience insights and content opportunities.
- State clearly that moderation flags are recommendations and human review remains in control.
