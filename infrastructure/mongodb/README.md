# MongoDB (local development)

- Image: `mongo:9.0.8`
- Single-node replica set `rs0` for future multi-document transactions (Phase 03+).
- **No host port publish** — only `backend` and `worker` on the Compose network.
- Init is performed by the `mongodb-init` one-shot service after `mongod` is up.

Application users get `read`/`readWrite` on `econet_stat` and `MONGODB_TEST_DATABASE` (default `econet_stat_test`). Re-run init after env changes:

```bash
docker compose run --rm mongodb-init
```

Schema migrations: `worker/src/econet_worker/db/migrations/` applied via:

```bash
docker compose exec worker uv run python -m econet_worker init-db
docker compose exec worker uv run python -m econet_worker seed-registries
```

Worker integration tests use `MONGODB_DATABASE=econet_stat_test` inside Compose (`uv sync --extra dev` then `pytest`).