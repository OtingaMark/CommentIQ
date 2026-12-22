import re
from urllib.parse import urlsplit, parse_qs
import requests
from fastapi import HTTPException
from .config import YOUTUBE_API_KEY
from .schemas import CommentInput

VIDEO_ID = re.compile(r"[A-Za-z0-9_-]{11}")
MAX_PAGES = 5


def extract_video_id(value: str) -> str:
    value = value.strip()
    if VIDEO_ID.fullmatch(value):
        return value
    try:
        url = urlsplit(value if "://" in value else "https://" + value)
        parts = url.path.strip("/").split("/")
        candidate = ""
        if url.netloc.lower() in {"youtu.be", "www.youtu.be"} and len(parts) == 1:
            candidate = parts[0]
        elif url.netloc.lower() in {"youtube.com", "www.youtube.com", "m.youtube.com"}:
            if parts == ["watch"]:
                ids = parse_qs(url.query).get("v", [])
                if len(ids) == 1:
                    candidate = ids[0]
            elif len(parts) == 2 and parts[0] in {"shorts", "embed", "live"}:
                candidate = parts[1]
        if url.scheme in {"https", "http"} and VIDEO_ID.fullmatch(candidate):
            return candidate
    except ValueError:
        pass
    raise HTTPException(400, "Enter a YouTube video URL or an 11-character video ID.")


def _page(params):
    try:
        response = requests.get("https://www.googleapis.com/youtube/v3/commentThreads",
                                params=params, timeout=(4, 12), allow_redirects=False)
        data = response.json()
    except requests.Timeout:
        raise HTTPException(504, "YouTube timed out. Retry the import.") from None
    except (requests.RequestException, ValueError):
        raise HTTPException(502, "Could not read YouTube's response. Retry or paste comments.") from None
    if not isinstance(data, dict):
        raise HTTPException(502, "Invalid YouTube response. Retry the import.")
    if response.status_code >= 400:
        error = data.get("error")
        errors = error.get("errors") if isinstance(error, dict) else None
        reasons = [e.get("reason") for e in errors if isinstance(e, dict)] if isinstance(errors, list) else []
        if "commentsDisabled" in reasons:
            raise HTTPException(403, "Comments are disabled for this video. Choose another video.")
        if response.status_code == 429 or any(r in ("quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded") for r in reasons):
            raise HTTPException(429, "YouTube's request limit was reached. Try later or paste comments.")
        if response.status_code in (401, 403):
            raise HTTPException(403, "YouTube denied access. Check video visibility and API permissions.")
        if response.status_code == 404:
            raise HTTPException(404, "Video unavailable. Check the link or choose another video.")
        raise HTTPException(502, "YouTube import failed. Retry or paste comments.")
    if not isinstance(data.get("items"), list):
        raise HTTPException(502, "YouTube returned incomplete data. Retry the import.")
    return data


def _comment(item):
    try:
        top = item["snippet"]["topLevelComment"]
        snippet = top["snippet"]
        comment = CommentInput.model_validate({
            "id": top["id"], "text": snippet["textDisplay"],
            "author": snippet.get("authorDisplayName", "Viewer"),
            "published_at": snippet.get("publishedAt"), "like_count": snippet.get("likeCount", 0),
        }, strict=True)
    except (KeyError, TypeError, ValueError, AttributeError):
        return None
    if not comment.text.strip() or not re.fullmatch(r"[A-Za-z0-9_-]{1,256}", comment.id):
        return None
    return comment


def fetch_comments(video_url: str, max_comments: int):
    if not YOUTUBE_API_KEY:
        raise HTTPException(503, "YouTube import is unavailable. Configure the backend key or paste comments.")
    video_id = extract_video_id(video_url)
    comments = {}
    tokens = set()
    warnings = []
    skipped = 0
    params = dict(part="snippet", videoId=video_id, textFormat="plainText", key=YOUTUBE_API_KEY)
    for _ in range(MAX_PAGES):
        params["maxResults"] = min(100, max_comments - len(comments))
        try:
            page = _page(params)
        except HTTPException as error:
            if not comments:
                raise
            warnings.append("Partial import. " + error.detail)
            break
        for item in page["items"]:
            comment = _comment(item)
            if not comment or comment.id in comments:
                skipped += 1
                continue
            comments[comment.id] = comment
            if len(comments) == max_comments:
                break
        token = page.get("nextPageToken")
        if not token:
            break
        if len(comments) == max_comments:
            warnings.append("Import limit reached. More comments may exist.")
            break
        if not isinstance(token, str) or len(token) > 2048 or token in tokens:
            warnings.append("Partial import. YouTube returned an invalid page reference.")
            break
        tokens.add(token)
        params["pageToken"] = token
    else:
        warnings.append("Partial import. Page limit reached.")
    if skipped:
        warnings.append(f"Skipped duplicate or invalid entries: {skipped}.")
    if not comments:
        if warnings:
            raise HTTPException(502, "No usable comments returned. Retry or paste comments.")
        raise HTTPException(404, "No public comments found. Choose another video.")
    return {"video_comments": list(comments.values()), "count": len(comments),
            "video_id": video_id, "warnings": warnings}
