"""Synthetic provisional annotations, pending independent human labelling."""
from app.topics import request_key
from app.briefing import build_findings
from types import SimpleNamespace

# left, right, same need, both classified as requests
PAIRS = [
    ("Please cover color grading", "Could you make a video on color grading?", True, True),
    ("Show us camera angles", "camera angles tutorial pls", True, True),
    ("Cover sound editing", "Please cover sound editing next!", True, True),
    ("Please cover lens repair", "pls cover lens repiar", True, True),
    ("Explain color grading", "Show us colour correction", True, True),
    ("Cover color grading", "Cover color printing", False, True),
    ("Show camera angles", "Show camera settings", False, True),
    ("Cover light painting", "Don't cover light painting", False, True),
    ("More on that", "More on that", False, True),
    ("Cover sound editing", "Great, another sound editing tutorial", False, False),
    ("Cover camera angles", "Interesting...", False, False),
    ("Show us film scanning", "Cover digital cameras", False, True),
]


def test_pair_baseline_and_candidates():
    for baseline, expected in [(True, (5, 5, 0)), (False, (3, 0, 2))]:
        tp = fp = fn = 0
        for left, right, same, eligible in PAIRS:
            key = request_key(left)
            match = eligible and (baseline or bool(key and key == request_key(right)))
            tp += match and same
            fp += match and not same
            fn += not match and same
        assert (tp, fp, fn) == expected


def test_minority_and_unknown_survive():
    rows = [SimpleNamespace(id=str(i), original_text=text, status="classified",
                            toxicity="none", should_filter=False, category="content_request", sentiment="neutral")
            for i, text in enumerate(["Cover film scanning", "film scanning tutorial", "Cover film storage"])]
    rows.append(SimpleNamespace(id="3", status="unresolved"))
    groups = {g.key: g.evidence_ids for g in build_findings(rows)}
    assert groups == {"request-1": ["0", "1"], "request-2": ["2"], "unknown": ["3"]}
