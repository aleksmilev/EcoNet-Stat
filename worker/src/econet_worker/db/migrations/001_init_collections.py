from pymongo import ASCENDING, DESCENDING
from pymongo.database import Database

MIGRATION_ID = "001_init_collections"

COLLECTIONS = (
    "sectors",
    "economic_activities",
    "sector_mappings",
    "indicators",
    "sources",
    "source_subscriptions",
    "source_documents",
    "observations",
    "observation_quarantine",
    "schema_migrations",
    "audit_events",
)


def up(db: Database) -> None:
    existing = set(db.list_collection_names())
    for name in COLLECTIONS:
        if name not in existing:
            db.create_collection(name)

    db["sectors"].create_index([("id", ASCENDING)], unique=True, name="sectors_id_unique")
    db["sectors"].create_index([("kind", ASCENDING), ("display_order", ASCENDING)], name="sectors_kind_order")

    db["economic_activities"].create_index(
        [("id", ASCENDING)], unique=True, name="economic_activities_id_unique",
    )
    db["sector_mappings"].create_index([("id", ASCENDING)], unique=True, name="sector_mappings_id_unique")
    db["sector_mappings"].create_index(
        [("presentation_sector_id", ASCENDING)],
        name="sector_mappings_presentation",
    )

    db["indicators"].create_index([("id", ASCENDING)], unique=True, name="indicators_id_unique")

    db["sources"].create_index([("id", ASCENDING)], unique=True, name="sources_id_unique")
    db["source_subscriptions"].create_index(
        [("id", ASCENDING)], unique=True, name="source_subscriptions_id_unique",
    )
    db["source_subscriptions"].create_index(
        [("source_id", ASCENDING)], name="source_subscriptions_source",
    )

    db["source_documents"].create_index([("id", ASCENDING)], unique=True, name="source_documents_id_unique")
    db["source_documents"].create_index(
        [("source_id", ASCENDING), ("retrieved_at", DESCENDING)],
        name="source_documents_source_retrieved",
    )

    db["observations"].create_index(
        [("dataset_scope", ASCENDING), ("identity_hash", ASCENDING), ("revision", ASCENDING)],
        unique=True,
        name="obs_scope_identity_revision_unique",
    )
    db["observations"].create_index(
        [("dataset_scope", ASCENDING), ("identity_hash", ASCENDING)],
        unique=True,
        name="obs_current_unique",
        partialFilterExpression={"is_current": True},
    )
    db["observations"].create_index(
        [
            ("dataset_scope", ASCENDING),
            ("geo", ASCENDING),
            ("activity_id", ASCENDING),
            ("indicator_id", ASCENDING),
            ("period.start", ASCENDING),
        ],
        name="obs_chart_lookup",
    )
    db["observations"].create_index(
        [("dataset_scope", ASCENDING), ("source_id", ASCENDING), ("dataset_id", ASCENDING)],
        name="obs_source_lookup",
    )
    db["observations"].create_index(
        [("publication_status", ASCENDING)], name="obs_publication_status",
    )

    db["observation_quarantine"].create_index(
        [("id", ASCENDING)], unique=True, name="quarantine_id_unique",
    )

    db["schema_migrations"].create_index(
        [("migration_id", ASCENDING)], unique=True, name="schema_migrations_id_unique",
    )
    db["audit_events"].create_index([("at", DESCENDING)], name="audit_events_at")