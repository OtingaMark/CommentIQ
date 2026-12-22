from typing import Literal
from pydantic import BaseModel, Field, field_validator
from .config import MAX_COMMENTS_PER_REQUEST

Category = Literal[
    "praise", "constructive_criticism", "question", "content_request",
    "spam", "abusive", "other"
]
Sentiment = Literal["positive", "negative", "neutral", "mixed"]
Toxicity = Literal["none", "low", "medium", "high"]


class CommentInput(BaseModel, extra="forbid", strict=True):
    id: str = ""
    text: str = Field(min_length=1, max_length=5000)
    author: str = Field(default="Viewer", min_length=1, max_length=256)
    published_at: str | None = Field(default=None, min_length=1, max_length=64)
    like_count: int = Field(default=0, ge=0, le=2**53 - 1)


class AnalyzeRequest(BaseModel, extra="forbid", strict=True):
    comments: list[CommentInput] = Field(min_length=1, max_length=MAX_COMMENTS_PER_REQUEST)
    local_only: bool = Field(default=True, strict=True)

    @field_validator("comments")
    @classmethod
    def validate_comments(cls, comments: list[CommentInput]) -> list[CommentInput]:
        # Reserve all explicit IDs first, including ones later in the batch.
        reserved = set()
        ids = []
        for position, comment in enumerate(comments, 1):
            if not comment.text.strip():
                raise ValueError(f"Comment {position} needs text.")
            identifier = comment.id.strip()
            if len(comment.id) > 256 or (identifier and (
                not identifier.isprintable() or any(c.isspace() for c in identifier)
            )):
                raise ValueError(f"Comment {position} needs a printable ID without spaces (max 256 characters).")
            if identifier in reserved:
                raise ValueError(f"Comment {position} repeats an ID. Use unique IDs or leave them blank.")
            if identifier:
                reserved.add(identifier)
            ids.append(identifier)

        normalized = []
        for position, (comment, identifier) in enumerate(zip(comments, ids), 1):
            if not identifier:
                candidate = position
                while str(candidate) in reserved:
                    candidate += 1
                identifier = str(candidate)
                reserved.add(identifier)
            normalized.append(comment.model_copy(update={"id": identifier}))
        return normalized


class CommentAnalysis(BaseModel):
    status: Literal["classified"] = "classified"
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


class UnresolvedComment(BaseModel):
    status: Literal["unresolved"] = "unresolved"
    id: str
    original_text: str
    explanation: str
    sentiment: None = None
    category: None = None
    toxicity: None = None
    should_filter: None = None
    confidence: None = None
    useful_feedback: None = None
    safe_rewrite: None = None
    suggested_reply: None = None


class Finding(BaseModel):
    key: str
    label: str
    suggestion: str
    priority: int
    evidence_ids: list[str]
    contrast: str | None = None


class AnalyzeResponse(BaseModel):
    provider: Literal["gemini", "demo_rules"]
    model: str
    total_comments: int
    filtered_count: int
    submitted_count: int
    unresolved_count: int = 0
    warnings: list[str] = Field(default_factory=list)
    findings: list[Finding] = Field(default_factory=list)
    analyses: list[CommentAnalysis | UnresolvedComment]
    insights: list[str]
    content_ideas: list[str]
    moderation_note: str


class YouTubeImportRequest(BaseModel, extra="forbid", strict=True):
    video_url: str = Field(min_length=8, max_length=500)
    max_comments: int = Field(default=MAX_COMMENTS_PER_REQUEST, ge=1, le=MAX_COMMENTS_PER_REQUEST)
