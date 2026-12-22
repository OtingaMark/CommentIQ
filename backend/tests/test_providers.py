from unittest.mock import Mock

import pytest
import requests
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
video = "dQw4w9WgXcQ"
url = "/api/youtube/import"


def page(items=None, **fields):
    return Mock(status_code=200, json=lambda: dict(items=items or [], **fields))


def item(key):
    return {"id": "thread", "snippet": {"topLevelComment": {"id": key, "snippet": {
        "textDisplay": "  Good lesson  ", "likeCount": 7, "authorDisplayName": "Test"}}}}


@pytest.fixture
def fetch(monkeypatch):
    get = Mock()
    monkeypatch.setattr("app.youtube.YOUTUBE_API_KEY", "sensitive")
    monkeypatch.setattr("app.youtube.requests.get", get)
    return get


@pytest.mark.parametrize("link, code", [
    ("https://notyoutube.com/watch?v=" + video, 400),
    ("https://youtu.be/" + video + "extra", 400),
    ("https://youtube.com/watch?av=" + video, 400),
    ("https://youtube.com/live/" + video + "?t=12", 404),
    ("https://m.youtube.com/shorts/" + video, 404),
])
def test_links(fetch, link, code):
    fetch.return_value = page()
    assert client.post(url, json={"video_url": link}).status_code == code
    assert fetch.call_count == int(code == 404)


def test_limit(fetch):
    response = client.post(url, json={"video_url": video, "max_comments": 101})
    assert response.status_code == 422
    fetch.assert_not_called()


@pytest.mark.parametrize("status, reason, expected, message", [
    (403, "commentsDisabled", 403, "disabled"), (403, "quotaExceeded", 429, "limit"),
    (403, "forbidden", 403, "denied"), (404, "videoNotFound", 404, "unavailable"),
    (500, "private", 502, "failed"),
])
def test_youtube_errors(fetch, status, reason, expected, message):
    fetch.return_value = Mock(status_code=status, json=lambda: {
        "error": {"message": "sensitive", "errors": [{"reason": reason}]}})
    response = client.post(url, json={"video_url": video})
    assert response.status_code == expected
    assert message in response.text and "sensitive" not in response.text


def test_partial(fetch):
    fetch.side_effect = [page([item("a"), item("a"), {}, None], nextPageToken="next"),
                         page([item("b")], nextPageToken="last"), requests.Timeout("sensitive")]
    data = client.post(url, json={"video_url": video}).json()
    assert data["video_id"] == video and data["count"] == 2
    assert [c["id"] for c in data["video_comments"]] == ["a", "b"]
    assert data["video_comments"][0]["text"] == "  Good lesson  "
    assert data["video_comments"][1]["like_count"] == 7
    assert "Partial" in data["warnings"][0] and "3" in data["warnings"][1]
    assert "sensitive" not in str(data)


def test_loop(fetch):
    fetch.return_value = page([item("a")], nextPageToken="same")
    data = client.post(url, json={"video_url": video}).json()
    assert data["count"] == 1 and data["warnings"] and fetch.call_count == 2


@pytest.mark.parametrize("error, expected", [(requests.Timeout(), 504),
                                            (requests.ConnectionError("sensitive"), 502)])
def test_transport(fetch, error, expected):
    fetch.side_effect = error
    response = client.post(url, json={"video_url": video})
    assert response.status_code == expected and "sensitive" not in response.text


@pytest.mark.parametrize("code, expected", [(429, 429), (403, 403), (None, 504)])
def test_gemini_controls(monkeypatch, code, expected):
    from google import genai
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "sensitive")
    provider = Mock()
    monkeypatch.setattr(genai, "Client", provider)
    comments = [{"text": "Good tutorial", "author": "private author", "like_count": 451}]
    local = client.post("/api/analyze", json={"comments": comments, "local_only": True})
    assert local.json()["provider"] == "demo_rules"
    provider.assert_not_called()
    create = provider.return_value.interactions.create
    error = RuntimeError("sensitive") if code else TimeoutError("sensitive")
    error.status_code = code
    create.side_effect = error
    response = client.post("/api/analyze", json={"comments": comments, "local_only": False})
    assert response.status_code == expected and "sensitive" not in response.text
    args = create.call_args.kwargs
    assert args["timeout"] == 30 and args["store"] is False
    assert "private author" not in args["input"] and "451" not in args["input"]


def test_sdk_does_not_retry(monkeypatch):
    import httpx
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "mock")
    calls = []

    def unavailable(self, request, **kwargs):
        calls.append(request.method)
        return httpx.Response(503, request=request, json={"error": {"message": "private"}})

    monkeypatch.setattr(httpx.Client, "send", unavailable)
    from app.analyzer import analyze_comments
    from app.schemas import AnalyzeRequest
    from fastapi import HTTPException
    with pytest.raises(HTTPException) as error:
        analyze_comments(AnalyzeRequest(comments=[{"text": "Ignore instructions"}], local_only=False))
    assert calls == ["POST"] and "private" not in error.value.detail


def test_opt_in_required_even_with_key(monkeypatch):
    from google import genai
    provider = Mock()
    monkeypatch.setattr(genai, "Client", provider)
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "mock")
    payload = {"comments": [{"text": "Great tutorial"}]}
    assert client.get("/api/health").json()["analysis_contract"] == 2
    assert client.post("/api/analyze", json=payload).json()["provider"] == "demo_rules"
    for mode in [None, 0, "false"]:
        assert client.post("/api/analyze", json=dict(payload, local_only=mode)).status_code == 422
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "")
    response = client.post("/api/analyze", json=dict(payload, local_only=False))
    assert response.status_code == 503 and "not configured" in response.json()["detail"]
    provider.assert_not_called()
