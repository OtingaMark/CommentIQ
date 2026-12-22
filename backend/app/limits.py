from collections import deque
from time import monotonic

from starlette.responses import JSONResponse

MAX_BYTES = 2_400_000


class RequestLimits:
    """Small single-process demo budget shared across both POST routes."""

    def __init__(self, app, budget=120):
        self.app = app
        self.budget = budget
        self.starts = deque()

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] != "POST":
            return await self.app(scope, receive, send)

        async def reject(status, message, headers=None):
            await JSONResponse({"detail": message}, status, headers)(scope, receive, send)

        now = monotonic()
        while self.starts and self.starts[0] <= now - 60:
            self.starts.popleft()
        if len(self.starts) >= self.budget:
            return await reject(429, "Request limit reached. Retry in one minute.", {"Retry-After": "60"})
        self.starts.append(now)
        headers = dict(scope["headers"])
        too_large = "Request too large. Submit a smaller batch."
        length = headers.get(b"content-length", b"0")
        if not length.isdigit() or len(length) > 10 or int(length) > MAX_BYTES:
            return await reject(413, too_large)
        if headers.get(b"content-type", b"").split(b";")[0].strip().lower() != b"application/json":
            return await reject(415, "Submit a JSON request.")

        body = bytearray()
        while True:
            part = await receive()
            if part["type"] == "http.disconnect":
                return
            chunk = part.get("body", b"")
            if len(body) + len(chunk) > MAX_BYTES:
                return await reject(413, too_large)
            body.extend(chunk)
            if not part.get("more_body"):
                break

        pending = True

        async def replay():
            nonlocal pending
            if pending:
                pending = False
                return {"type": "http.request", "body": bytes(body)}
            return await receive()

        await self.app(scope, replay, send)
