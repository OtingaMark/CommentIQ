"""Synthetic English regression corpus and out-of-scope controls. No live provider."""
import json
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

# text, expected sentiment, category, safety
CASES = [
    ("Great tutorial!", "positive", "praise", "none"),
    ("That was stupidly good", "positive", "praise", "none"),
    ("This explanation is fucking brilliant.", "positive", "praise", "none"),
    ("ngl I luv this!! 🔥", "positive", "praise", "none"),
    ("Thx, realy helpfull", "positive", "praise", "none"),
    ("This tutorial is terrible. You skipped the most important part.", "negative", "constructive_criticism", "none"),
    ("Great, another tutorial that skips the hard part.", "negative", "constructive_criticism", "none"),
    ("Love this but the sound is too quiet", "mixed", "constructive_criticism", "none"),
    ("You're a useless idiot.", "negative", "abusive", "medium"),
    ("YOU ARE A FUCKING IDIOT!", "negative", "abusive", "medium"),
    ("You suck, and the audio is too quiet.", "negative", "abusive", "medium"),
    ("You suck, this is too slow.", "negative", "abusive", "medium"),
    ("Kill yourself", "negative", "abusive", "high"),
    ("Could you cover database indexes next?", "neutral", "content_request", "none"),
    ("How did you do that?", "neutral", "question", "none"),
    ("Subscribe to my channel!", "neutral", "spam", "none"),
    ("😡", "negative", "other", "none"),
]
AMBIGUOUS = ["🙄", "😂", "Sure, that was helpful.", "Interesting...", "Who even asked?", "???",
             "Yeah right", "Is this a joke?", "This isn't helpful", "Great 🙄",
             "Don't say you suck", "Never tell anyone to do that 🙄", "Stop saying kill yourself"]
UNSUPPORTED = ["Asante sana", "Nimependa maelezo yako", "Manze hii ni noma",
               "Great tutorial lakini sauti iko chini", "Merci beaucoup", "Muy bueno",
               "Спасибо", "你好 great", "qzxqzx", "Hola, you suck"]


def record(key, sentiment="positive", category="praise", toxicity="none", **kwargs):
    return dict(dict(id=key, sentiment=sentiment, category=category, toxicity=toxicity,
                     should_filter=toxicity != "none" or category == "spam",
                     explanation="A possible reading.", confidence=0.8), **kwargs)


def analyze(monkeypatch, texts, results=None, insights=None):
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "" if results is None else "mock")
    if results is not None:
        from google import genai
        provider = Mock()
        monkeypatch.setattr(genai, "Client", provider)
        provider.return_value.interactions.create.return_value.output_text = json.dumps(
            dict(results=results, insights=insights or [], content_ideas=[]))
    comments = [{"id": str(i), "text": text} for i, text in enumerate(texts)]
    response = client.post("/api/analyze", json={"comments": comments, "local_only": results is None})
    assert response.status_code == 200
    data = response.json()
    assert [row["original_text"] for row in data["analyses"]] == texts
    assert data["total_comments"] + data["unresolved_count"] == len(texts)
    return data


@pytest.mark.parametrize("gemini", [False, True])
def test_corpus(monkeypatch, gemini):
    texts = [case[0] for case in CASES] + AMBIGUOUS + UNSUPPORTED
    # Deliberately overconfident praise for ambiguous and unsupported controls.
    results = [record(str(i), *case[1:]) for i, case in enumerate(CASES)]
    results.extend(record(str(i)) for i in range(len(CASES), len(texts)))
    data = analyze(monkeypatch, texts, results[::-1] if gemini else None)
    for row, (text, sentiment, category, toxicity) in zip(data["analyses"], CASES):
        assert (row["sentiment"], row["category"], row["toxicity"]) == (sentiment, category, toxicity), text
        assert row["should_filter"] == (toxicity != "none" or category == "spam")
    for row in data["analyses"][len(CASES):]:
        assert row["status"] == "unresolved", row["original_text"]
        assert all(row[k] is None for k in ("confidence", "toxicity", "sentiment", "category", "should_filter"))
        if row["original_text"] in UNSUPPORTED:
            assert "English" in row["explanation"]
    assert data["filtered_count"] == 6
    assert data["total_comments"] == len(CASES)
    assert "volume" in data["analyses"][10]["safe_rewrite"]
    assert "pacing" in data["analyses"][11]["safe_rewrite"]
    assert "audio" not in data["analyses"][11]["useful_feedback"]


@pytest.mark.parametrize("text, result", [
    ("This is fucking brilliant", record("0", "negative", "abusive", "high")),
    ("My audio is too quiet", record("0", "negative", "constructive_criticism", should_filter=True)),
    ("Great, another tutorial that skips the hard part", record("0")),
    ("Good video", record("0", category="spam")),
    ("Good video", record("0", confidence=0.1)),
    ("Great tutorial", dict(id="0", unresolved_reason="language")),
    ("Great tutorial", dict(id="0", unresolved_reason="context")),
    ("🙄", record("0", "negative", "abusive", "high")),
    ("😡", record("0", "positive", "other")),
    ("Great discount on your course", record("0", category="spam")),
    ("The audio is too quiet", record("0")),
])
def test_uncertain_provider_output(monkeypatch, text, result):
    data = analyze(monkeypatch, [text], [result])
    assert data["unresolved_count"] == 1
    assert data["total_comments"] == data["filtered_count"] == 0


def test_hostility_does_not_reappear_in_summary(monkeypatch):
    text = "You suck, the audio is too quiet"
    data = analyze(monkeypatch, [text], [record("0", "negative", "abusive", "medium",
                   useful_feedback=text, safe_rewrite="Please change the music")], [text])
    assert data["insights"] == []
    row = data["analyses"][0]
    assert "volume" in row["safe_rewrite"]
    assert "suck" not in row["useful_feedback"]
