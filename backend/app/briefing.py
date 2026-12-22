"""Generate session findings from classified rows, never from provider totals."""
import re

from .classification import caption_issue, normalized, matched_points
from .schemas import Finding
from .topics import request_key


def build_findings(rows):
    groups = {}
    candidates = {}

    def add(key, label, action, priority=3):
        group = groups.setdefault(key, Finding(key=key, label=label, suggestion=action,
                                               priority=priority, evidence_ids=[]))
        if row.id not in group.evidence_ids:
            group.evidence_ids.append(row.id)

    for row in rows:
        if row.status == "unresolved":
            add("unknown", "Meaning or analysis remains uncertain", "Review the context before drawing conclusions.", 2)
            continue
        text = normalized(row.original_text)
        if row.toxicity == "high":
            add("urgent", "Possible serious harm", "Review the source and context promptly.", 0)
        elif row.should_filter:
            if row.category == "spam":
                add("promotion", "Possible unsolicited promotion", "Check whether the promotion belongs in this discussion.", 2)
            else:
                add("care", "Possible personal attacks or harassment", "Check the context before deciding what to keep.", 1)

        feedback = matched_points(text)
        if feedback and row.sentiment != "positive":
            for key, label, action in ISSUES:
                if key in feedback:
                    add(key, label, action, 2)
        captions = caption_issue(text)
        if captions:
            add("captions", "Possible caption access issue", "Check caption availability and accuracy.", 1)
        if row.category == "content_request":
            if re.search(r"\b(auth|authentication|login)\b", text):
                add("auth", "Requests mentioning login or authentication", "Consider a worked authentication example.")
            elif "postgresql" in text.split():
                add("postgres", "Requests mentioning PostgreSQL", "Consider a PostgreSQL walkthrough.")
            else:
                topic = request_key(row.original_text)
                if topic:
                    number = candidates.setdefault(topic, len(candidates) + 1)
                    add(f"request-{number}", f"Candidate request {number} · wording match",
                        "Compare the originals before assuming the same need.")
                else:
                    add(f"request-single-{len(groups)}", "Individual request · unclear topic",
                        "Check the original in context.")
        elif row.category == "question":
            add("questions", "Questions in this sample", "Check the original discussion for answers before drafting a reply.")
        elif row.category == "constructive_criticism" and not feedback and not captions:
            add("improve", "Suggestions for improvement", "Review each suggestion against the original material.")
        elif row.category == "praise":
            add("praise", "Expressions of appreciation", "Check which parts to keep in future work.", 4)
        elif re.search(r"\b(disagree|don't agree)\b", text):
            add("disagree", "Disagreement with the approach", "Check the alternative viewpoint.")
        elif row.sentiment == "negative" and not feedback and not row.should_filter:
            add("negative", "Other negative reactions", "Look for context before assuming a specific problem.")

    for key, other in (("quiet", "loud"), ("loud", "quiet")):
        if key in groups and other in groups:
            groups[key].contrast = groups[other].label
    return sorted(groups.values(), key=lambda group: (group.priority, -len(group.evidence_ids)))


ISSUES = [
    ("quiet", "Audio may be too quiet", "Check speech volume on a phone and headphones."),
    ("loud", "Audio may be too loud", "Check peak volume before changing the mix."),
    ("clarity", "Explanation may be hard to follow", "Try a worked example at the unclear step."),
    ("pace", "Pacing may feel slow", "Consider adding chapter markers."),
    ("missing", "A step may have been skipped", "Check the sequence and link the missing step."),
]
