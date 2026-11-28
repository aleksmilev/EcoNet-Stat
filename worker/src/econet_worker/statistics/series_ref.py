from __future__ import annotations

from dataclasses import dataclass
from typing import Literal


EntityKind = Literal["economic_activity", "supporting_sector", "presentation_sector"]


@dataclass(frozen=True)
class SeriesRef:
    entity_kind: EntityKind
    entity_id: str
    indicator_id: str

    def activity_id(self) -> str:
        """Observations are keyed by activity_id (entity id for activity/supporting)."""
        if self.entity_kind == "presentation_sector":
            msg = "presentation_sector observations not supported in MVP statistics"
            raise ValueError(msg)
        return self.entity_id