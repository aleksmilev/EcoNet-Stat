from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

import pytest

from econet_worker.db.migrations.runner import run_migrations
from econet_worker.gemini.client_b import MockRelationshipClient, set_relationship_client
from econet_worker.gemini.schema_b import RelationshipProposalResponse
from econet_worker.gemini import workflow_b


def _load(name: str) -> RelationshipProposalResponse:
    path = Path(__file__).parent / "fixtures" / "gemini" / name
    return RelationshipProposalResponse.model_validate(json.loads(path.read_text(encoding="utf-8")))


def _seed_live_relationship(mongo_db) -> str:
    rel_id = "live_test_relationship"
    mongo_db["relationships"].insert_one(
        {
            "id": rel_id,
            "dataset_scope": "LIVE",
            "type": "COST_TRANSMISSION",
            "status": "DOCUMENTED",
            "scenario_supported": False,
            "weight": None,
            "weight_unit": None,
            "reference_period": None,
            "source": {
                "entity_id": "energy_supply",
                "entity_kind": "supporting_sector",
                "indicator_id": "electricity_price",
            },
            "target": {
                "entity_id": "nace_rev2_C",
                "entity_kind": "economic_activity",
                "indicator_id": "energy_expenditure",
            },
            "related_presentation_sector_ids": ["manufacturing"],
            "description_bg": "LIVE test",
            "description_en": "LIVE test",
        },
    )
    mongo_db["relationship_evidence"].insert_one(
        {
            "id": "live_evidence_1",
            "relationship_id": rel_id,
            "dataset_scope": "LIVE",
            "stance": "supports",
            "excerpt_en": "Documented price-to-expenditure accounting link.",
            "source_locator": {"url": "https://example.invalid/live-evidence"},
        },
    )
    return rel_id


def test_refuses_demo_scope(mongo_db) -> None:
    run_migrations(mongo_db)
    with pytest.raises(ValueError, match="DEMO"):
        workflow_b.propose_relationship(mongo_db, relationship_id="x", dataset_scope="DEMO")


def test_live_relationship_not_found(mongo_db) -> None:
    run_migrations(mongo_db)
    with pytest.raises(ValueError, match="not found"):
        workflow_b.propose_relationship(mongo_db, relationship_id="missing", dataset_scope="LIVE")


def test_valid_proposal_stored_as_candidate(mongo_db) -> None:
    run_migrations(mongo_db)
    rel_id = _seed_live_relationship(mongo_db)
    set_relationship_client(MockRelationshipClient(_load("valid_relationship_proposal.json")))
    result = workflow_b.propose_relationship(mongo_db, relationship_id=rel_id, dataset_scope="LIVE")
    assert result["skipped"] is False
    assert result["status"] == "candidate"
    doc = mongo_db["model_proposals"].find_one({"id": result["proposal_id"]})
    assert doc is not None
    assert doc["status"] == "candidate"
    assert mongo_db["relationships"].count_documents({"id": rel_id, "dataset_scope": "LIVE"}) == 1


def test_invalid_proposal_rejected(mongo_db) -> None:
    run_migrations(mongo_db)
    rel_id = _seed_live_relationship(mongo_db)
    set_relationship_client(MockRelationshipClient(_load("invalid_relationship_proposal.json")))
    result = workflow_b.propose_relationship(mongo_db, relationship_id=rel_id, dataset_scope="LIVE")
    assert result["status"] == "rejected"
    assert result["rejection_reasons"]


def test_unchanged_context_skips_second_run(mongo_db) -> None:
    run_migrations(mongo_db)
    rel_id = _seed_live_relationship(mongo_db)
    set_relationship_client(MockRelationshipClient(_load("valid_relationship_proposal.json")))
    first = workflow_b.propose_relationship(mongo_db, relationship_id=rel_id, dataset_scope="LIVE")
    second = workflow_b.propose_relationship(mongo_db, relationship_id=rel_id, dataset_scope="LIVE")
    assert first["skipped"] is False
    assert second.get("skipped") is True


def test_insufficient_data_mock(mongo_db) -> None:
    run_migrations(mongo_db)
    rel_id = _seed_live_relationship(mongo_db)
    set_relationship_client(MockRelationshipClient(_load("insufficient_relationship_proposal.json")))
    result = workflow_b.propose_relationship(mongo_db, relationship_id=rel_id, dataset_scope="LIVE")
    assert result["action"] == "INSUFFICIENT_DATA"
    assert mongo_db["ai_runs"].find_one({"workflow": "relationship_b"})


@pytest.fixture(autouse=True)
def _reset_relationship_client() -> None:
    set_relationship_client(None)
    yield
    set_relationship_client(None)
    from econet_worker.gemini import client_b

    client_b._default_client = None