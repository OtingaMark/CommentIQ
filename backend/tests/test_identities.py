import json
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_ids_are_repeatable_and_reserve_later_explicit_values(monkeypatch):
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "")
    comments = [
        {"text": "  Same text  "}, {"id": "", "text": "  Same text  "},
        {"id": "  ", "text": "👍"}, {"id": " 1 ", "text": "First"},
        {"id": "3", "text": "Third"}, {"id": "demo-1", "text": "Last"},
    ]
    for _ in range(2):
        data = client.post("/api/analyze", json={"comments": comments}).json()
        assert data["total_comments"] == len(comments)
        assert [row["id"] for row in data["analyses"]] == ["2", "4", "5", "1", "3", "demo-1"]
        assert [row["original_text"] for row in data["analyses"]] == [c["text"] for c in comments]


@pytest.mark.parametrize("bad_id", ["same", " same ", "two words", "ab\x00cd", "x"*257, 1, None, {}, []])
def test_invalid_id_rejected_before_analysis(monkeypatch, bad_id):
    analyzer = Mock()
    monkeypatch.setattr("app.main.analyze_comments", analyzer)
    response = client.post("/api/analyze", json={"comments": [
        {"id": "same", "text": "private fixture"}, {"id": bad_id, "text": "another"},
    ]})
    assert response.status_code == 422
    assert isinstance(response.json()["detail"], str)
    assert "private fixture" not in response.text
    analyzer.assert_not_called()


@pytest.mark.parametrize("comments", [[], [{"text": "x"}]*101, [{"text": "x"*5001}],
                                      [{"text": ""}], [{"text": " \n "}], [{}]])
def test_invalid_batch(monkeypatch, comments):
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "")
    assert client.post("/api/analyze", json={"comments": comments}).status_code == 422


def test_full_batch(monkeypatch):
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "")
    comments = [{"text": "x"*5000}] + [{"text": "same"}]*99
    data = client.post("/api/analyze", json={"comments": comments}).json()
    assert [row["id"] for row in data["analyses"]] == [str(i) for i in range(1, 101)]


@pytest.mark.parametrize("ids, status", [(["1", "2"], 200), (["1"], 502), (["1", "2", "2"], 502)])
def test_provider_identity_mapping(monkeypatch, ids, status):
    from google import genai

    results = [dict(id=i, sentiment="neutral", category="other", toxicity="none",
                    should_filter=False, explanation=f"Result {i}", confidence=0.5) for i in ids]
    create = Mock(return_value=SimpleNamespace(output_text=json.dumps(
        dict(results=results, insights=[], content_ideas=[]))))
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "test")
    monkeypatch.setattr(genai, "Client", lambda **kwargs: SimpleNamespace(interactions=SimpleNamespace(create=create)))
    comments = [{"text": "A"}, {"id": "1", "text": "B"}]
    response = client.post("/api/analyze", json={"comments": comments})
    assert response.status_code == status
    payload = json.loads(create.call_args.kwargs["input"].split("\n", 1)[1])
    assert [row["id"] for row in payload] == ["2", "1"]
    if status == 200:
        rows = response.json()["analyses"]
        assert [(r["id"], r["original_text"], r["explanation"]) for r in rows] == [
            ("2", "A", "Result 2"), ("1", "B", "Result 1")]
