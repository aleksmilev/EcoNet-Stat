# EcoNet Stat worker

Python worker (uv). Phase 01 provides MongoDB health check only.

```bash
uv sync --locked
uv run python -m econet_worker health
uv run python -m econet_worker registry validate
uv run python -m econet_worker init-db
uv run python -m econet_worker seed-registries
uv run python -m econet_worker seed-baseline
uv run python -m econet_worker sources
uv run python -m econet_worker collect --source eurostat-nrg_pc_205
uv run python -m econet_worker run
uv run python -m econet_worker jobs list
uv run python -m econet_worker jobs replay --job-id <uuid>
```