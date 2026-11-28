from __future__ import annotations

import json
from typing import Any, Protocol

from econet_worker.gemini.config import PROMPT_VERSION, SCHEMA_VERSION, gemini_config
from econet_worker.gemini.schema_c import WORKFLOW_C_PROMPT, SimulationWorkflowCResponse


class SimulationClient(Protocol):
    def extract(self, *, segment: str, source: dict[str, Any]) -> SimulationWorkflowCResponse: ...


class MockSimulationClient:
    def __init__(self, response: SimulationWorkflowCResponse) -> None:
        self._response = response

    def extract(self, *, segment: str, source: dict[str, Any]) -> SimulationWorkflowCResponse:
        _ = segment, source
        return self._response


class LiveSimulationClient:
    def extract(self, *, segment: str, source: dict[str, Any]) -> SimulationWorkflowCResponse:
        cfg = gemini_config()
        from google import genai

        client = genai.Client(api_key=str(cfg["api_key"]))
        prompt = (
            f"{WORKFLOW_C_PROMPT}\n"
            f"Source id: {source.get('id')}\n"
            f"Prompt version: {PROMPT_VERSION}\n"
            f"Schema version: {SCHEMA_VERSION}\n"
            "--- SOURCE SEGMENT ---\n"
            f"{segment[:10000]}\n"
            "--- END SEGMENT ---"
        )
        response = client.models.generate_content(
            model=str(cfg["model"]),
            contents=prompt,
            config={
                "temperature": 0,
                "max_output_tokens": int(cfg["max_output_tokens"]),
                "response_mime_type": "application/json",
            },
        )
        text = response.text
        if not text:
            msg = "empty Gemini response"
            raise RuntimeError(msg)
        data = json.loads(text)
        return SimulationWorkflowCResponse.model_validate(data)


_override_client: SimulationClient | None = None
_default_client: SimulationClient | None = None


def set_simulation_client(client: SimulationClient | None) -> None:
    global _override_client
    _override_client = client


def get_simulation_client() -> SimulationClient:
    if _override_client is not None:
        return _override_client
    global _default_client
    if _default_client is None:
        _default_client = LiveSimulationClient()
    return _default_client
