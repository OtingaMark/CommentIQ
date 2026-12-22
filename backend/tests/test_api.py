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
