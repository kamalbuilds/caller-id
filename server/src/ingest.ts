// Store posts, parse them into calls, link reposts, and list stored calls.
import type { DatabaseSync } from 'node:sqlite'
import type { Call, Post } from './types.ts'
import { parseCall } from './parse.ts'

const DUP_WINDOW_MS = 72 * 60 * 60 * 1000

type CallRow = {
  id: string
  handle: string
  coin: string
  side: string
  leverage: number | null
  entry: number
  targets: string
  stop: number | null
  postedAt: string
  firstSeenAt: string
  dupOf: string | null
}

function rowToCall(r: CallRow): Call {
  return {
    id: r.id,
    handle: r.handle,
    coin: r.coin,
    side: r.side === 'short' ? 'short' : 'long',
    leverage: r.leverage,
    entry: r.entry,
    targets: JSON.parse(r.targets) as number[],
    stop: r.stop,
    postedAt: r.postedAt,
    firstSeenAt: r.firstSeenAt,
    dupOf: r.dupOf,
  }
}

// Find an earlier identical call (same handle/coin/side/entry/stop) posted within
// the 72h before this post. Returns its id, or null.
function findDup(db: DatabaseSync, post: Post, entry: number, stop: number | null, coin: string, side: string): string | null {
  const windowStart = new Date(Date.parse(post.postedAt) - DUP_WINDOW_MS).toISOString()
  const rows = db
    .prepare(
      `SELECT id, stop FROM calls
       WHERE handle = ? AND coin = ? AND side = ? AND entry = ?
         AND postedAt < ? AND postedAt >= ?
       ORDER BY postedAt ASC, id ASC`,
    )
    .all(post.handle, coin, side, entry, post.postedAt, windowStart) as { id: string; stop: number | null }[]
  for (const r of rows) {
    if (r.stop === stop) return r.id
  }
  return null
}

export function ingestPosts(db: DatabaseSync, posts: Post[], now: Date): { newCalls: number } {
  const nowIso = now.toISOString()
  const insertPost = db.prepare(
    'INSERT INTO posts (id, handle, num, postedAt, text) VALUES (?, ?, ?, ?, ?)',
  )
  const hasPost = db.prepare('SELECT id FROM posts WHERE id = ?')
  const hasCall = db.prepare('SELECT id FROM calls WHERE id = ?')
  const insertCall = db.prepare(
    `INSERT INTO calls (id, handle, coin, side, leverage, entry, targets, stop, postedAt, firstSeenAt, dupOf)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )

  const ordered = [...posts].sort((a, b) =>
    a.postedAt < b.postedAt ? -1 : a.postedAt > b.postedAt ? 1 : a.num - b.num,
  )

  let newCalls = 0
  for (const post of ordered) {
    if (!hasPost.get(post.id)) {
      insertPost.run(post.id, post.handle, post.num, post.postedAt, post.text)
    }
    if (hasCall.get(post.id)) continue
    const parsed = parseCall(post.text)
    if (!parsed) continue
    const dupOf = findDup(db, post, parsed.entry, parsed.stop, parsed.coin, parsed.side)
    insertCall.run(
      post.id,
      post.handle,
      parsed.coin,
      parsed.side,
      parsed.leverage,
      parsed.entry,
      JSON.stringify(parsed.targets),
      parsed.stop,
      post.postedAt,
      nowIso,
      dupOf,
    )
    newCalls++
  }
  return { newCalls }
}

export function listCalls(db: DatabaseSync, handle?: string): Call[] {
  const rows = handle
    ? (db.prepare('SELECT * FROM calls WHERE handle = ? ORDER BY postedAt ASC, id ASC').all(handle) as CallRow[])
    : (db.prepare('SELECT * FROM calls ORDER BY postedAt ASC, id ASC').all() as CallRow[])
  return rows.map(rowToCall)
}
