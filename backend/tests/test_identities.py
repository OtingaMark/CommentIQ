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
        assert data["submitted_count"] == len(comments)
        assert data["total_comments"] == 1
        assert data["unresolved_count"] == 5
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


@pytest.mark.parametrize("ids", [["1", "2"], ["1"], ["1", "2", "2"]])
def test_provider_identity_mapping(monkeypatch, ids):
    from google import genai

    results = [dict(id=i, sentiment="neutral", category="other", toxicity="none",
                    should_filter=False, explanation=f"Result {i}", confidence=0.5) for i in ids]
    create = Mock(return_value=SimpleNamespace(output_text=json.dumps(
        dict(results=results, insights=[], content_ideas=[]))))
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "test")
    monkeypatch.setattr(genai, "Client", lambda **kwargs: SimpleNamespace(interactions=SimpleNamespace(create=create, _client=SimpleNamespace())))
    comments = [{"text": "First comment"}, {"id": "1", "text": "Second comment"}]
    response = client.post("/api/analyze", json={"comments": comments, "local_only": False})
    assert response.status_code == 200
    payload = json.loads(create.call_args.kwargs["input"].split("\n", 1)[1])
    assert [row["id"] for row in payload] == ["2", "1"]
    rows = response.json()["analyses"]
    if ids.count("2") != 1:
        assert [r["status"] for r in rows] == ["unresolved", "classified"]
    else:
        assert [(r["id"], r["original_text"], r["explanation"]) for r in rows] == [
            ("2", "First comment", "Result 2"), ("1", "Second comment", "Result 1")]


def result(key, **changes):
    return dict(dict(id=key, sentiment="negative", category="constructive_criticism",
                     toxicity="none", should_filter=False, explanation="Audio issue", confidence=0.6),
                **changes)


@pytest.fixture
def send(monkeypatch):
    from google import genai

    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "secret-key")
    client_mock = Mock()
    monkeypatch.setattr(genai, "Client", client_mock)
    create = client_mock.return_value.interactions.create

    def post(output, last=None):
        if isinstance(output, Exception):
            create.side_effect = output
        else:
            create.return_value.output_text = output
        comments = [{"id": key, "text": f"  private fixture comment {key}  "} for key in "abc"]
        if last:
            comments[-1]["text"] = last
        return client.post("/api/analyze", json={"comments": comments, "local_only": False})
    return post


def batch(rows):
    return json.dumps(dict(results=rows, insights=["Observation"], content_ideas=["Idea"]))


@pytest.mark.parametrize("rows, statuses, reason", [
    ([result(k) for k in "abc"], "ccc", ""),
    ([result(k) for k in "cab"], "ccc", ""),
    ([result("b")], "ucu", "no matching"),
    ([result("b"), result("a")], "ccu", "no matching"),
    ([result("b"), result("a"), {"id": "a"}], "ucu", "multiple"),
    ([result("a", should_filter="false"), result("c")], "uuc", "invalid"),
    ([result("a", explanation=" "), result("c")], "uuc", "invalid"),
    ([result("a", confidence=2), result("c")], "uuc", "invalid"),
])
def test_reconcile(send, rows, statuses, reason):
    data = send(batch(rows)).json()
    assert data["submitted_count"] == 3
    assert data["total_comments"] == statuses.count("c")
    assert data["unresolved_count"] == statuses.count("u")
    assert data["filtered_count"] == 0
    assert data["insights"] == ([] if reason else ["Observation"])
    assert [row["id"] for row in data["analyses"]] == list("abc")
    for row, status in zip(data["analyses"], statuses):
        assert row["original_text"] == f"  private fixture comment {row['id']}  "
        if status == "c":
            assert row["status"] == "classified"
        else:
            assert row["status"] == "unresolved"
            assert "manually" in row["explanation"]
            for field in ("sentiment", "toxicity", "category", "confidence", "should_filter"):
                assert row[field] is None
    assert any(reason in row["explanation"] for row in data["analyses"])


def test_mixed_results(send):
    rows = [result("c", category="spam", should_filter=True), result("a"), result("b"),
            result("b", should_filter=True), result("unknown", should_filter=True),
            None, {}, result([]), result(" a"), result(1), result("")]
    data = send(batch(rows), last="Subscribe to my channel").json()
    assert (data["total_comments"], data["filtered_count"], data["unresolved_count"]) == (2, 1, 1)
    assert "malformed IDs ignored: 6" in data["warnings"][0]
    assert "unexpected IDs ignored: 1" in data["warnings"][1]
    assert data["content_ideas"] == []


def test_unexpected_id_does_not_create_unresolved_row(send):
    data = send(batch([result(k) for k in "abcd"])).json()
    assert data["total_comments"] == 3 and data["unresolved_count"] == 0
    assert data["warnings"] and data["insights"] == []


def test_invalid_summary_keeps_valid_rows(send):
    data = send(json.dumps({"results": [result(k) for k in "abc"], "insights": [1]})).json()
    assert data["total_comments"] == 3 and data["warnings"]


@pytest.mark.parametrize("output", [None, "", "secret-key {", "[]", "{}", '{"results":null}',
                                    batch([]), batch([result("x")]), batch([{"id": "a"}]),
                                    batch([result("a"), result("a")]), RuntimeError("secret-key")])
def test_no_usable_results(send, output):
    response = send(output)
    assert response.status_code == 502
    assert "retry" in response.json()["detail"].lower()
    assert "secret-key" not in response.text and "private fixture" not in response.text
