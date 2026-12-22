from fastapi.testclient import TestClient
from app.main import app
from app.youtube import extract_video_id

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_demo_analysis_keeps_criticism_separate_from_toxicity(monkeypatch):
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "")
    response = client.post("/api/analyze", json={"comments": [
        {"id": "1", "text": "The audio is too quiet, please improve it."},
        {"id": "2", "text": "You suck, the audio is too quiet."},
    ]})
    assert response.status_code == 200
    items = response.json()["analyses"]
    assert items[0]["category"] == "constructive_criticism"
    assert items[0]["should_filter"] is False
    assert items[1]["should_filter"] is True
    assert items[1]["useful_feedback"]


def test_demo_uses_emoji_as_tone_not_toxicity_and_preserves_praise(monkeypatch):
    monkeypatch.setattr("app.analyzer.GEMINI_API_KEY", "")
    response = client.post("/api/analyze", json={"comments": [
        {"id": "heart", "text": "❤️"},
        {"id": "frustrated", "text": "😡"},
        {"id": "ambiguous", "text": "🙄"},
        {"id": "praise", "text": "I love how you explain this 😊"},
        {"id": "mixed", "text": "Love the lesson, but the audio is too quiet 😡"},
        {"id": "mixed_emoji", "text": "Love this 😡"},
    ]})
    assert response.status_code == 200
    items = {item["id"]: item for item in response.json()["analyses"]}
    assert items["heart"]["sentiment"] == "positive"
    assert items["heart"]["toxicity"] == "none"
    assert items["frustrated"]["sentiment"] == "negative"
    assert items["frustrated"]["toxicity"] == "none"
    assert items["frustrated"]["should_filter"] is False
    assert items["ambiguous"]["status"] == "unresolved"
    assert items["ambiguous"]["confidence"] is None
    assert items["ambiguous"]["toxicity"] is None
    assert items["ambiguous"]["should_filter"] is None
    assert items["praise"]["category"] == "praise"
    assert items["mixed"]["sentiment"] == "mixed"
    assert items["mixed"]["category"] == "constructive_criticism"
    assert items["mixed_emoji"]["sentiment"] == "mixed"
    assert items["mixed_emoji"]["toxicity"] == "none"
    assert items["mixed_emoji"]["should_filter"] is False


def test_youtube_video_id_parsing():
    assert extract_video_id("https://youtu.be/dQw4w9WgXcQ") == "dQw4w9WgXcQ"
    assert extract_video_id("https://www.youtube.com/watch?v=dQw4w9WgXcQ") == "dQw4w9WgXcQ"


def test_youtube_import_without_api_key_suggests_only_available_fallback(monkeypatch):
    monkeypatch.setattr("app.youtube.YOUTUBE_API_KEY", "")
    response = client.post(
        "/api/youtube/import",
        json={"video_url": "https://youtu.be/dQw4w9WgXcQ"},
    )
    assert response.status_code == 503
    assert "paste comments" in response.json()["detail"]
    assert "CSV" not in response.json()["detail"]
