from typing import Literal
from pydantic import BaseModel, Field

Category = Literal[
    "praise", "constructive_criticism", "question", "content_request",
    "spam", "abusive", "other"
]
Sentiment = Literal["positive", "negative", "neutral", "mixed"]
Toxicity = Literal["none", "low", "medium", "high"]


class CommentInput(BaseModel):
    id: str = ""
    text: str = Field(min_length=1, max_length=5000)
    author: str = "Viewer"
    published_at: str | None = None
    like_count: int = 0


class AnalyzeRequest(BaseModel):
    comments: list[CommentInput] = Field(min_length=1, max_length=100)


class CommentAnalysis(BaseModel):
    id: str
    original_text: str
    sentiment: Sentiment
    category: Category
    toxicity: Toxicity
    should_filter: bool
    useful_feedback: str | None = None
    safe_rewrite: str | None = None
    suggested_reply: str | None = None
    explanation: str
    confidence: float = Field(ge=0, le=1)


class AnalyzeResponse(BaseModel):
    provider: Literal["gemini", "demo_rules"]
    model: str
    total_comments: int
    filtered_count: int
    analyses: list[CommentAnalysis]
    insights: list[str]
    content_ideas: list[str]
    moderation_note: str


class YouTubeImportRequest(BaseModel):
    video_url: str = Field(min_length=8, max_length=500)
    max_comments: int = Field(default=100, ge=1, le=500)
