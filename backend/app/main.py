from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .config import FRONTEND_ORIGIN
from .schemas import AnalyzeRequest, AnalyzeResponse, YouTubeImportRequest
from .analyzer import analyze_comments
from .youtube import fetch_comments

app = FastAPI(title="CommentIQ API", version="0.1.0", description="AI audience intelligence and creator-side community care.")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "CommentIQ API"}

@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze(payload: AnalyzeRequest):
    try:
        return analyze_comments(payload)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Analysis failed: {exc}") from exc

@app.post("/api/youtube/import")
def youtube_import(payload: YouTubeImportRequest):
    comments = fetch_comments(payload.video_url, payload.max_comments)
    if not comments:
        raise HTTPException(status_code=404, detail="No public comments were found for that video.")
    return {"video_comments": [item.model_dump() for item in comments], "count": len(comments)}
