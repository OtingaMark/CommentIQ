from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from .config import FRONTEND_ORIGIN
from .limits import RequestLimits
from .schemas import AnalyzeRequest, AnalyzeResponse, YouTubeImportRequest
from .analyzer import analyze_comments
from .briefing import build_findings
from .youtube import fetch_comments

app = FastAPI(title="CommentIQ API", version="0.1.0", description="AI audience intelligence and creator-side community care.")


def allowed_origins(origin: str) -> list[str]:
    if origin == "*":
        raise ValueError("Configure a specific FRONTEND_ORIGIN")
    local = ["http://localhost:5173", "http://127.0.0.1:5173"]
    return local if origin in local else [origin]


app.add_middleware(RequestLimits)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins(FRONTEND_ORIGIN),
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    if request.scope["endpoint"] is youtube_import:
        return JSONResponse(status_code=422, content={"detail": "Supply a video URL or ID and request 1–100 comments."})
    # FastAPI's default validation details can include the entire submitted batch.
    error = exc.errors()[0]
    detail = "Submit 1–100 comments with 1–5000 characters each. Use text IDs or omit them."
    if error["loc"] == ("body", "comments") and error["type"] == "value_error":
        detail = error["msg"].removeprefix("Value error, ")
    return JSONResponse(status_code=422, content={"detail": detail})


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "CommentIQ API", "analysis_contract": 2}

@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze(payload: AnalyzeRequest):
    try:
        result = analyze_comments(payload)
        result.findings = build_findings(result.analyses)
        return result
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Analysis could not be completed. Please retry.") from exc

@app.post("/api/youtube/import")
def youtube_import(payload: YouTubeImportRequest):
    return fetch_comments(payload.video_url, payload.max_comments)
