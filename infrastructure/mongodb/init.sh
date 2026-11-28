#!/bin/sh
set -eu

HOST="${MONGODB_HOST:-mongodb}"
PORT="${MONGODB_PORT:-27017}"
RS_NAME="${MONGODB_REPLICA_SET:-rs0}"
ROOT_USER="${MONGO_INITDB_ROOT_USERNAME}"
ROOT_PASS="${MONGO_INITDB_ROOT_PASSWORD}"

MONGOSH_BASE="mongosh --host ${HOST} --port ${PORT} --quiet"

mongosh_auth() {
  if [ -n "${ROOT_USER}" ] && [ -n "${ROOT_PASS}" ]; then
    mongosh --host "${HOST}" --port "${PORT}" --quiet \
      --username "${ROOT_USER}" \
      --password "${ROOT_PASS}" \
      --authenticationDatabase admin \
      "$@"
  else
    ${MONGOSH_BASE} "$@"
  fi
}

echo "Waiting for mongod at ${HOST}:${PORT}..."
for i in $(seq 1 60); do
  if mongosh_auth --eval "db.adminCommand({ ping: 1 })" >/dev/null 2>&1; then
    break
  fi
  if [ "$i" -eq 60 ]; then
    echo "mongod not reachable"
    exit 1
  fi
  sleep 2
done

echo "Ensuring replica set ${RS_NAME}..."
mongosh_auth --eval "
try {
  const s = rs.status();
  if (s.ok === 1) { print('Replica set already initialized'); quit(0); }
} catch (e) {
  rs.initiate({
    _id: '${RS_NAME}',
    members: [{ _id: 0, host: '${HOST}:${PORT}' }]
  });
  print('Replica set initiated');
}
"

echo "Waiting for PRIMARY..."
for i in $(seq 1 60); do
  PRIMARY=$(mongosh_auth --eval "
    try {
      const s = rs.status();
      const p = s.members.find(m => m.stateStr === 'PRIMARY');
      print(p ? 'yes' : 'no');
    } catch (e) { print('no'); }
  ")
  if [ "$PRIMARY" = "yes" ]; then
    break
  fi
  if [ "$i" -eq 60 ]; then
    echo "No PRIMARY elected"
    exit 1
  fi
  sleep 2
done

export MONGODB_DATABASE="${MONGODB_DATABASE:-econet_stat}"
export MONGODB_TEST_DATABASE="${MONGODB_TEST_DATABASE:-econet_stat_test}"
export MONGODB_BACKEND_USER="${MONGODB_BACKEND_USER:-backend}"
export MONGODB_BACKEND_PASSWORD="${MONGODB_BACKEND_PASSWORD}"
export MONGODB_WORKER_USER="${MONGODB_WORKER_USER:-worker}"
export MONGODB_WORKER_PASSWORD="${MONGODB_WORKER_PASSWORD}"

echo "Creating application users (idempotent)..."
mongosh_auth --file /init/init-rs-and-users.js

echo "MongoDB init complete"