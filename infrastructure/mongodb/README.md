# MongoDB (local development)

- Image: `mongo:9.0.8`
- Single-node replica set `rs0` for future multi-document transactions (Phase 03+).
- **No host port publish** — only `backend` and `worker` on the Compose network.
- Init is performed by the `mongodb-init` one-shot service after `mongod` is up.

Migration scripts will live in the worker package from Phase 03; numbered, idempotent, owned by `econet_worker init-db`.