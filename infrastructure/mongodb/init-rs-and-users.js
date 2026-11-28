/* eslint-disable */
// Runs via mongosh against primary after rs0 is initiated.
// Credentials come from env substitution in the init container shell wrapper.

const dbName = process.env.MONGODB_DATABASE || "econet_stat";
const testDbName = process.env.MONGODB_TEST_DATABASE || "econet_stat_test";
const backendUser = process.env.MONGODB_BACKEND_USER || "backend";
const backendPwd = process.env.MONGODB_BACKEND_PASSWORD;
const workerUser = process.env.MONGODB_WORKER_USER || "worker";
const workerPwd = process.env.MONGODB_WORKER_PASSWORD;

if (!backendPwd || !workerPwd) {
  print("ERROR: MONGODB_BACKEND_PASSWORD and MONGODB_WORKER_PASSWORD must be set");
  quit(1);
}

const appDb = db.getSiblingDB(dbName);

function hasUser(name) {
  const found = appDb.getUsers({ filter: { user: name } }).users;
  return found.length > 0;
}

const backendRoles = [
  { role: "read", db: dbName },
  { role: "read", db: testDbName },
];
const workerRoles = [
  { role: "readWrite", db: dbName },
  { role: "readWrite", db: testDbName },
];

if (hasUser(backendUser)) {
  appDb.updateUser(backendUser, { pwd: backendPwd, roles: backendRoles });
  print(`Updated user ${backendUser}`);
} else {
  appDb.createUser({
    user: backendUser,
    pwd: backendPwd,
    roles: backendRoles,
  });
  print(`Created user ${backendUser}`);
}

if (hasUser(workerUser)) {
  appDb.updateUser(workerUser, { pwd: workerPwd, roles: workerRoles });
  print(`Updated user ${workerUser}`);
} else {
  appDb.createUser({
    user: workerUser,
    pwd: workerPwd,
    roles: workerRoles,
  });
  print(`Created user ${workerUser}`);
}

print("MongoDB application users ready");