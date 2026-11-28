import os
from functools import lru_cache

from pymongo import MongoClient
from pymongo.database import Database


def require_uri() -> str:
    uri = os.environ.get("MONGODB_WORKER_URI")
    if not uri:
        raise RuntimeError("MONGODB_WORKER_URI is not configured")
    return uri


@lru_cache(maxsize=1)
def get_client() -> MongoClient:
    return MongoClient(require_uri(), serverSelectionTimeoutMS=5000)


def get_db() -> Database:
    name = os.environ.get("MONGODB_DATABASE", "econet_stat")
    return get_client()[name]


def ping_mongo() -> bool:
    try:
        get_client().admin.command("ping")
        return True
    except Exception as exc:  # noqa: BLE001 — health surface
        from econet_worker.log_util import log

        log("warn", "MongoDB ping failed", error=str(exc))
        return False