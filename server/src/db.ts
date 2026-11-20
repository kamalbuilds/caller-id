// SQLite storage for posts, parsed calls, graded outcomes and order answers.
import { DatabaseSync } from 'node:sqlite'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS posts (
  id        TEXT PRIMARY KEY,
  handle    TEXT NOT NULL,
  num       INTEGER NOT NULL,
  postedAt  TEXT NOT NULL,
  text      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS calls (
  id          TEXT PRIMARY KEY,
  handle      TEXT NOT NULL,
  coin        TEXT NOT NULL,
  side        TEXT NOT NULL,
  leverage    REAL,
  entry       REAL NOT NULL,
  targets     TEXT NOT NULL,
  stop        REAL,
  postedAt    TEXT NOT NULL,
  firstSeenAt TEXT NOT NULL,
  dupOf       TEXT
);

CREATE TABLE IF NOT EXISTS outcomes (
  call_id             TEXT PRIMARY KEY,
  status              TEXT NOT NULL,
  r                   REAL,
  filledAt            INTEGER,
  closedAt            INTEGER,
  late                INTEGER NOT NULL,
  liquidatedAtStated  INTEGER
);

CREATE TABLE IF NOT EXISTS answers (
  id           TEXT PRIMARY KEY,
  call_id      TEXT NOT NULL,
  decision     TEXT,
  risk_pct     REAL,
  size         REAL,
  leverage     REAL,
  liq_px       REAL,
  order_status TEXT,
  hl_oid       INTEGER,
  fill_px      REAL,
  created_at   TEXT
);

CREATE INDEX IF NOT EXISTS idx_calls_handle_posted ON calls (handle, postedAt);
CREATE INDEX IF NOT EXISTS idx_calls_dup ON calls (handle, coin, side, entry, postedAt);
CREATE INDEX IF NOT EXISTS idx_posts_handle ON posts (handle);
`

export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode = WAL;')
  db.exec(SCHEMA)
  return db
}
