// Sets the branch portal password of one branch, chosen by its branch code, for example the new
// Budge Budge branch:
//
//   node db/scripts/set-branch-password.mjs GYAN/WB/581
//
// Run it in a terminal (PowerShell, Command Prompt or the VS Code terminal). It asks for the new
// password twice; nothing is shown while you type. Only the hash is saved (branch.password_hash),
// made by hashPassword() in lib/portal/passwords.js, the same function the branch login and
// "Forgot password" use. The password itself is never printed, logged, saved or sent anywhere.
// The old portal's plain-text column (branch.password) is not changed.
//
// Database: DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME (and DB_SSL) from the environment, or
// from .env.local in the project folder when DB_HOST is not set. The script names the database
// and asks before it saves.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { createInterface } from "node:readline/promises";
import mysql from "mysql2/promise";

// lib/portal/passwords.js starts with import "server-only", which only Next.js provides. Outside
// Next.js that import does nothing. (Node's notice that the .js file is an ES module is not
// shown.)
process.removeAllListeners("warning");
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
const { hashPassword, MIN_PASSWORD_LENGTH } = await import("../../lib/portal/passwords.js");

const MAX_PASSWORD_LENGTH = 200; // as passwordProblem() in lib/portal/auth.js

function fail(message) {
  console.error(message);
  process.exit(1);
}

// Reads one line from the terminal without showing it (no echo, no asterisks).
function askHidden(question) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    process.stdout.write(question);
    input.setRawMode(true);
    input.resume();
    input.setEncoding("utf8");
    let value = "";
    const done = (result, error) => {
      input.setRawMode(false);
      input.pause();
      input.removeListener("data", onData);
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(result);
    };
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") return done(value);
        if (ch === "\u0003") return done(null, new Error("Cancelled.")); // Ctrl+C
        if (ch === "\u007f" || ch === "\b") value = value.slice(0, -1);
        else if (ch >= " ") value += ch;
      }
    };
    input.on("data", onData);
  });
}

async function askLine(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

const code = String(process.argv[2] ?? "").trim();
if (!code || process.argv.length > 3) {
  fail("Give the branch code, for example: node db/scripts/set-branch-password.mjs GYAN/WB/581");
}
if (!process.stdin.isTTY) {
  fail("Run this in a terminal (PowerShell, Command Prompt or the VS Code terminal), so the password can be typed without being shown.");
}

if (!process.env.DB_HOST && existsSync(".env.local")) process.loadEnvFile(".env.local");
const missing = ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"].filter((name) => !process.env[name]);
if (missing.length) fail(`Missing database settings: ${missing.join(", ")} (set them, or run this from the project folder with .env.local).`);

const db = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: "utf8mb4",
  connectTimeout: 10000,
  allowPublicKeyRetrieval: ["localhost", "127.0.0.1", "::1"].includes(process.env.DB_HOST),
  ...(process.env.DB_SSL === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
});

try {
  const [rows] = await db.execute(
    "SELECT id, branch_name, code, status FROM branch WHERE code = ? AND code <> 'admin'",
    [code],
  );
  if (rows.length !== 1) fail(`No branch with the code ${code} was found.`);
  const branch = rows[0];
  console.log(`Branch: ${branch.branch_name} (${branch.code}), status ${branch.status}`);
  console.log(`Database: ${process.env.DB_NAME} on ${process.env.DB_HOST}`);

  const password = await askHidden(`New password (at least ${MIN_PASSWORD_LENGTH} characters): `);
  if (password.length < MIN_PASSWORD_LENGTH) fail(`Not saved: use at least ${MIN_PASSWORD_LENGTH} characters.`);
  if (password.length > MAX_PASSWORD_LENGTH) fail("Not saved: that password is too long.");
  const again = await askHidden("Type the new password again: ");
  if (again !== password) fail("Not saved: the two passwords do not match.");

  const answer = await askLine(`Save the new password for ${branch.branch_name} in ${process.env.DB_NAME}? Type yes to save: `);
  if (answer.toLowerCase() !== "yes") fail("Not saved.");

  const hash = await hashPassword(password);
  // As "Forgot password" does: clears the lock and any reset link, then signs the branch out on
  // every device.
  const [result] = await db.execute(
    `UPDATE branch SET password_hash = ?, failed_logins = 0, locked_until = NULL,
       reset_token_hash = NULL, reset_expires = NULL
     WHERE id = ?`,
    [hash, branch.id],
  );
  if (result.affectedRows !== 1) fail("Not saved: the branch could not be updated.");
  await db.execute("DELETE FROM branch_session WHERE branch_id = ?", [branch.id]);
  console.log(`Saved. ${branch.branch_name} can now sign in to the branch portal with the branch code ${branch.code} and the new password.`);
} catch (error) {
  // Only the error code or message: never the values that were sent.
  fail(`Not saved: ${error?.code ?? error?.message ?? "unknown error"}`);
} finally {
  await db.end().catch(() => {});
}
