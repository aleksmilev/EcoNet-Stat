import copy

import pytest
from pymongo.errors import DuplicateKeyError, OperationFailure

from econet_worker.db.identity import identity_hash_from_observation
from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.repos.observations import ObservationRepository, QuarantineRepository
from econet_worker.db.repos.source_documents import SourceDocumentRepository


def _fixture_observation() -> dict:
    return {
        "dataset_scope": "LIVE",
        "activity_id": "nace_rev2_C",
        "indicator_id": "electricity_price",
        "geo": "BG",
        "period": {
            "start": "2026-01-01",
            "end_exclusive": "2026-07-01",
            "frequency": "semi_annual",
        },
        "dimensions": {"tax": "I_TAX", "currency": "EUR"},
        "value": 164.4,
        "unit": "EUR_per_MWh",
        "original": {"value_text": "0.1644", "unit": "EUR/kWh"},
        "value_type": "reported",
        "missing_reason": None,
        "publication_status": "published",
        "quality_flags": [],
        "source_id": "eurostat-nrg_pc_205",
        "dataset_id": "NRG_PC_205",
        "source_document_id": "test-doc-1",
        "source_locator": {"url": "https://example.invalid", "cell": "x"},
        "retrieved_at": "2026-11-28T12:00:00Z",
        "normalization_version": "1",
        "is_current": True,
        "revision": 1,
        "identity_hash": "pending",
    }


def test_publish_revision_and_history(mongo_db) -> None:
    run_migrations(mongo_db)
    repo = ObservationRepository(mongo_db)
    doc = _fixture_observation()
    published = repo.publish_revision(doc)
    assert published["revision"] == 1
    identity = identity_hash_from_observation(doc)

    doc2 = copy.deepcopy(doc)
    doc2["value"] = 170.0
    published2 = repo.publish_revision(doc2)
    assert published2["revision"] == 2

    current = repo.get_current("LIVE", identity)
    assert current is not None
    assert current["revision"] == 2
    assert current["value"] == 170.0

    revisions = repo.list_revisions("LIVE", identity)
    assert len(revisions) == 2
    assert revisions[0]["revision"] == 1
    assert revisions[0]["is_current"] is False


def test_duplicate_current_rejected(mongo_db) -> None:
    run_migrations(mongo_db)
    doc = _fixture_observation()
    doc["identity_hash"] = identity_hash_from_observation(doc)
    doc["revision"] = 2
    mongo_db["observations"].insert_one(doc)
    doc["revision"] = 3
    with pytest.raises(DuplicateKeyError):
        mongo_db["observations"].insert_one(doc)


def test_source_document_excerpt_limit(mongo_db) -> None:
    run_migrations(mongo_db)
    repo = SourceDocumentRepository(mongo_db)
    with pytest.raises(ValueError, match="evidence_excerpt"):
        repo.insert_metadata(
            {
                "id": "doc-big",
                "source_id": "eurostat-nrg_pc_205",
                "evidence_excerpt": "x" * 2049,
            },
        )


def test_quarantine_not_in_observations(mongo_db) -> None:
    run_migrations(mongo_db)
    quarantine = QuarantineRepository(mongo_db)
    quarantine.insert({"id": "q1", "reason": "INVALID", "detail": "test"})
    assert mongo_db["observation_quarantine"].count_documents({}) == 1
    assert mongo_db["observations"].count_documents({"publication_status": "quarantined"}) == 0


@pytest.mark.skipif(
    not __import__("os").environ.get("MONGODB_BACKEND_URI"),
    reason="backend URI not configured",
)
def test_backend_user_cannot_write() -> None:
    import os

    from pymongo import MongoClient

    uri = os.environ["MONGODB_BACKEND_URI"]
    client = MongoClient(uri, serverSelectionTimeoutMS=5000)
    db = client[os.environ.get("MONGODB_DATABASE", "econet_stat_test")]
    with pytest.raises(OperationFailure):
        db["sectors"].insert_one({"id": "forbidden", "label_bg": "x", "label_en": "x"})