import "server-only";
import mysql from "mysql2/promise";

const REQUIRED = ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"];
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function createPool() {
  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing database environment variables: ${missing.join(", ")}`);
  }
  return mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    charset: "utf8mb4",
    // Each serverless instance owns a pool, so keep it small and release idle connections.
    connectionLimit: 3,
    maxIdle: 1,
    idleTimeout: 10000,
    connectTimeout: 10000,
    // MySQL 8+ password login without TLS; only safe when traffic stays on this machine.
    allowPublicKeyRetrieval: LOCAL_HOSTS.has(process.env.DB_HOST),
    ...(process.env.DB_SSL === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
  });
}

// Created on first use (so builds need no database) and kept on globalThis
// so that dev hot reloads do not leak pools.
function getPool() {
  globalThis.__gyanjogDbPool ??= createPool();
  return globalThis.__gyanjogDbPool;
}

export async function query(sql, params) {
  const [rows] = await getPool().execute(sql, params);
  return rows;
}

// Runs fn(run) inside one transaction; run(sql, params) returns rows. The production
// database (old PHP site) relies on non-strict SQL mode for columns without defaults,
// so the same mode is used here and the connection's own mode is restored afterwards.
//
// lock: optional name of a database lock (GET_LOCK) held from before the transaction starts
// until after it has committed or rolled back, so that the next request holding the same lock
// already sees this one's rows (used for admissions: one at a time).
export async function transaction(fn, { lock } = {}) {
  const connection = await getPool().getConnection();
  const [[{ mode }]] = await connection.query("SELECT @@SESSION.sql_mode AS mode");
  let locked = false;
  try {
    if (lock) {
      const [[{ got }]] = await connection.query("SELECT GET_LOCK(?, 15) AS got", [lock]);
      if (got !== 1) throw new Error(`Could not get the ${lock} lock`);
      locked = true;
    }
    await connection.query("SET SESSION sql_mode = 'NO_ENGINE_SUBSTITUTION'");
    await connection.beginTransaction();
    try {
      const result = await fn(async (sql, params) => (await connection.execute(sql, params))[0]);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  } finally {
    try {
      if (locked) await connection.query("SELECT RELEASE_LOCK(?)", [lock]);
      await connection.query("SET SESSION sql_mode = ?", [mode]);
      connection.release();
    } catch {
      connection.destroy();
    }
  }
}
