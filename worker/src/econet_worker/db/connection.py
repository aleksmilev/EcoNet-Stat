import os

from pymongo.database import Database

from econet_worker.mongo import get_client


def database_name() -> str:
    return os.environ.get("MONGODB_DATABASE", "econet_stat")


def get_db() -> Database:
    return get_client()[database_name()]