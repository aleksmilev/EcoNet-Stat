from __future__ import annotations

import json
from typing import Any, Protocol

from econet_worker.gemini.config import (
    PROMPT_VERSION_B,
    SCHEMA_VERSION_B,
    gemini_config,
    gemini_relationship_model,
)
from econet_worker.gemini.schema_b import RelationshipProposalResponse


class RelationshipClient(Protocol):
    def propose(self, *, context: dict[str, Any]) -> RelationshipProposalResponse: ...


def _build_prompt(context: dict[str, Any]) -> str:
    return (
        "You propose structural relationship updates from trusted LIVE context only. "
        "Do NOT invent coefficients. Do NOT claim causality from correlation. "
        "Use only evidence_ids and entity ids from context. "
        "Return JSON matching schema.\n"
        f"Prompt version: {PROMPT_VERSION_B}\n"
        f"Schema version: {SCHEMA_VERSION_B}\n"
        f"Context:\n{json.dumps(context, ensure_ascii=False)[:12000]}"
    )


class MockRelationshipClient:
    def __init__(self, response: RelationshipProposalResponse) -> None:
        self._response = response

    def propose(self, *, context: dict[str, Any]) -> RelationshipProposalResponse:
        _ = context
        return self._response


class LiveRelationshipClient:
    def propose(self, *, context: dict[str, Any]) -> RelationshipProposalResponse:
        cfg = gemini_config()
        from google import genai

        client = genai.Client(api_key=str(cfg["api_key"]))
        model = gemini_relationship_model()
        response = client.models.generate_content(
            model=model,
            contents=_build_prompt(context),
            config={
                "temperature": 0,
                "max_output_tokens": int(cfg["max_output_tokens"]),
                "response_mime_type": "application/json",
            },
        )
        text = response.text
        if not text:
            msg = "empty Gemini relationship response"
            raise RuntimeError(msg)
        return RelationshipProposalResponse.model_validate(json.loads(text))


_override_client: RelationshipClient | None = None
_default_client: RelationshipClient | None = None

_DEFAULT_MOCK = RelationshipProposalResponse(
    action="INSUFFICIENT_DATA",
    ai_verdict="INSUFFICIENT_EVIDENCE",
    rationale="Mock client default: LIVE samples inadequate for relationship model proposal.",
    limitations=["No live Gemini relationship model call in mock mode."],
)


def set_relationship_client(client: RelationshipClient | None) -> None:
    global _override_client
    _override_client = client


def get_relationship_client() -> RelationshipClient:
    if _override_client is not None:
        return _override_client
    global _default_client
    if _default_client is None:
        from econet_worker.gemini.config import gemini_relationship_enabled

        if gemini_relationship_enabled():
            _default_client = LiveRelationshipClient()
        else:
            _default_client = MockRelationshipClient(_DEFAULT_MOCK)
    return _default_client