from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Any


@dataclass
class CollectionResult:
    source_id: str
    url: str
    status_code: int
    content_hash: str
    payload: dict[str, Any]
    retrieved_at: datetime
    etag: str | None = None
    response_headers: dict[str, str] = field(default_factory=dict)