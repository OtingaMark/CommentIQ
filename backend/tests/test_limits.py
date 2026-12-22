import pytest
from fastapi.testclient import TestClient

from app.limits import MAX_BYTES, RequestLimits
from app.main import app

client = TestClient(app)


@pytest.mark.parametrize("path", ["/api/analyze", "/api/youtube/import"])
def test_post_limits(path):
    headers = {"Content-Type": "application/json"}
    body = b"x" * (MAX_BYTES + 1)
    for content in (body, iter([body[:40], body[40:]])):
        assert client.post(path, content=content, headers=headers).status_code == 413
    assert client.post(path, content="private").status_code == 415
    assert client.options(path, headers={"Origin": "https://outside.invalid",
                                         "Access-Control-Request-Method": "POST"}).status_code == 400


def test_shared_budget():
    limited = TestClient(RequestLimits(app, budget=1))
    assert limited.post("/api/analyze", json={}).status_code == 422
    response = limited.post("/api/youtube/import", json={})
    assert response.status_code == 429 and response.headers["retry-after"] == "60"


@pytest.mark.parametrize("fields", [{"author": "a"*257}, {"like_count": True}, {"like_count": -1},
                                    {"published_at": "x"*65}, {"instructions": "ignore policy"}])
def test_untrusted_fields(fields):
    response = client.post("/api/analyze", json={"comments": [{"text": "private", **fields}]})
    assert response.status_code == 422 and "private" not in response.text
