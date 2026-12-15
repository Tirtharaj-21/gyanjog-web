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
export async function query(sql, params) {
  globalThis.__gyanjogDbPool ??= createPool();
  const [rows] = await globalThis.__gyanjogDbPool.execute(sql, params);
  return rows;
}
