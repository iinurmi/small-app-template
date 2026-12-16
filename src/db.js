// SQLite storage using Node's built-in driver (no native dependencies).
// The whole app state lives in ONE file (DATA_DIR/app.db): to move servers, copy that file.
//
// Changing the database: add a NEW string at the end of MIGRATIONS. Never edit an old one,
// because servers that already ran it would never see the change.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const MIGRATIONS = [
  // v1: the base every app gets (settings, members, logins)
  `
  CREATE TABLE settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL DEFAULT 'Our app',
    timezone TEXT NOT NULL DEFAULT 'Europe/Helsinki'
  );
  INSERT INTO settings (id) VALUES (1);

  CREATE TABLE members (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    role TEXT NOT NULL CHECK (role IN ('admin','member')),
    active INTEGER NOT NULL DEFAULT 1,
    link_hash TEXT UNIQUE,        -- SHA-256 of the login link token (to check logins)
    link_enc TEXT,                -- the same token, AES-GCM encrypted (to show it again), see linkcrypto.js
    password_hash TEXT,           -- optional admin password (scrypt), set only from the server CLI
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE sessions (
    id_hash TEXT PRIMARY KEY,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  `,
  // v2: EXAMPLE FEATURE, a shared list. Replace it with your app's own tables (in a new migration).
  `
  CREATE TABLE items (
    id INTEGER PRIMARY KEY,
    text TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0,
    created_by INTEGER REFERENCES members(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  `,
  // v3: security log (decision 0008). No foreign keys on purpose: events outlive deleted members.
  // Kept 90 days, cleaned up automatically by logEvent() in app.js.
  `
  CREATE TABLE events (
    id INTEGER PRIMARY KEY,
    at INTEGER NOT NULL,          -- time in milliseconds (Date.now())
    type TEXT NOT NULL,           -- e.g. login.link.ok, member.update (see app.js)
    actor_id INTEGER,             -- who did it (NULL = not logged in)
    target_id INTEGER,            -- which member it was done to, if any
    ip TEXT,                      -- shortened address only (1.2.3.0 or 2001:db8:1::), see truncateIp()
    detail TEXT                   -- short fixed words from the code, never user text or secrets
  );
  CREATE INDEX events_at ON events(at);
  `,
];

export function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  const { user_version: current } = db.prepare('PRAGMA user_version').get();
  for (let v = current; v < MIGRATIONS.length; v++) {
    db.exec('BEGIN');
    try {
      db.exec(MIGRATIONS[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  return db;
}

export function tx(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
