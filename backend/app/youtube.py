import re
import requests
from fastapi import HTTPException
from .config import YOUTUBE_API_KEY
from .schemas import CommentInput

VIDEO_ID_PATTERNS = [
    r"youtu\.be/([A-Za-z0-9_-]{11})",
    r"youtube\.com/watch\?.*v=([A-Za-z0-9_-]{11})",
    r"youtube\.com/shorts/([A-Za-z0-9_-]{11})",
    r"youtube\.com/embed/([A-Za-z0-9_-]{11})",
]


def extract_video_id(value: str) -> str:
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", value.strip()):
        return value.strip()
    for pattern in VIDEO_ID_PATTERNS:
        match = re.search(pattern, value)
        if match:
            return match.group(1)
    raise HTTPException(status_code=400, detail="That doesn't look like a valid YouTube video URL or ID.")


def fetch_comments(video_url: str, max_comments: int) -> list[CommentInput]:
    if not YOUTUBE_API_KEY:
        raise HTTPException(status_code=503, detail="YouTube import is not configured yet. Add YOUTUBE_API_KEY to backend/.env. You can still paste comments or upload a CSV.")

    video_id = extract_video_id(video_url)
    endpoint = "https://www.googleapis.com/youtube/v3/commentThreads"
    comments: list[CommentInput] = []
    page_token = None

    while len(comments) < max_comments:
        params = {
            "part": "snippet",
            "videoId": video_id,
            "maxResults": min(100, max_comments - len(comments)),
            "textFormat": "plainText",
            "key": YOUTUBE_API_KEY,
        }
        if page_token:
            params["pageToken"] = page_token
        try:
            response = requests.get(endpoint, params=params, timeout=20)
            data = response.json()
        except requests.RequestException as exc:
            raise HTTPException(status_code=502, detail=f"YouTube request failed: {exc}") from exc

        if response.status_code >= 400:
            reason = data.get("error", {}).get("message", "YouTube API request failed")
            raise HTTPException(status_code=502, detail=reason)

        for item in data.get("items", []):
            snippet = item.get("snippet", {}).get("topLevelComment", {}).get("snippet", {})
            text = snippet.get("textDisplay", "").strip()
            if not text:
                continue
            comments.append(CommentInput(
                id=item.get("id", ""),
                text=text,
                author=snippet.get("authorDisplayName", "Viewer"),
                published_at=snippet.get("publishedAt"),
                like_count=snippet.get("likeCount", 0),
            ))
            if len(comments) >= max_comments:
                break
        page_token = data.get("nextPageToken")
        if not page_token:
            break

    return comments
