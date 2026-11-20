// Background jobs: grade stored calls, poll channels, and backfill history.
import type { DatabaseSync } from 'node:sqlite'
import type { Call, Candle, Outcome, OutcomeStatus, Side } from './types.ts'
import { replay } from './grade.ts'
import { atrStop } from './risk.ts'
import { fetchChannelPage } from './tme.ts'
import { ingestPosts } from './ingest.ts'
import { defaultSettings } from './service.ts'

const DAY = 86_400_000

const FINAL: ReadonlySet<OutcomeStatus> = new Set<OutcomeStatus>([
  'tp1',
  'stop',
  'missed',
  'expired',
  'unlisted',
])

export interface GradeDeps {
  meta: () => Promise<{ coin: string; maxLeverage: number; szDecimals: number }[]>
  candles: (coin: string, startMs: number, endMs: number) => Promise<Candle[]>
}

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
    side: (r.side === 'short' ? 'short' : 'long') as Side,
    leverage: r.leverage,
    entry: r.entry,
    targets: JSON.parse(r.targets) as number[],
    stop: r.stop,
    postedAt: r.postedAt,
    firstSeenAt: r.firstSeenAt,
    dupOf: r.dupOf,
  }
}

// Grade every non-duplicate call that is missing an outcome or still open.
// Unlisted coins are marked without fetching candles; closed outcomes are final.
export async function gradeAll(db: DatabaseSync, now: Date, deps: GradeDeps): Promise<{ graded: number }> {
  const meta = await deps.meta()
  const maxLevByCoin = new Map(meta.map((m) => [m.coin, m.maxLeverage]))

  const calls = db
    .prepare('SELECT * FROM calls WHERE dupOf IS NULL ORDER BY postedAt ASC, id ASC')
    .all() as CallRow[]

  const existing = db.prepare('SELECT call_id, status FROM outcomes').all() as {
    call_id: string
    status: OutcomeStatus
  }[]
  const statusByCall = new Map(existing.map((r) => [r.call_id, r.status]))

  const upsert = db.prepare(
    `INSERT INTO outcomes (call_id, status, r, filledAt, closedAt, late, liquidatedAtStated)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(call_id) DO UPDATE SET
       status = excluded.status,
       r = excluded.r,
       filledAt = excluded.filledAt,
       closedAt = excluded.closedAt,
       late = excluded.late,
       liquidatedAtStated = excluded.liquidatedAtStated`,
  )

  let graded = 0
  for (const row of calls) {
    const prior = statusByCall.get(row.id)
    if (prior !== undefined && FINAL.has(prior)) continue

    const call = rowToCall(row)
    const maxLev = maxLevByCoin.get(call.coin)

    let outcome: Outcome
    if (maxLev === undefined) {
      outcome = {
        callId: call.id,
        status: 'unlisted',
        r: null,
        filledAt: null,
        closedAt: null,
        late: false,
        liquidatedAtStated: null,
      }
    } else {
      const postedAt = Date.parse(call.postedAt)
      const start = postedAt - DAY
      const end = Math.min(now.getTime(), postedAt + defaultSettings.horizonMs)
      const candles = await deps.candles(call.coin, start, end)
      const before = candles.filter((b) => b.t < postedAt)
      const stop = call.stop ?? atrStop(before, call.side, call.entry)
      outcome = replay(
        { ...call, stop },
        candles,
        { horizonMs: defaultSettings.horizonMs, feeRate: defaultSettings.feeRate, maxLev },
      )
    }

    upsert.run(
      outcome.callId,
      outcome.status,
      outcome.r,
      outcome.filledAt,
      outcome.closedAt,
      outcome.late ? 1 : 0,
      outcome.liquidatedAtStated === null ? null : outcome.liquidatedAtStated ? 1 : 0,
    )
    graded++
  }

  return { graded }
}

export interface PollResult {
  posts: number
  newCalls: number
}

// Fetch each channel's newest preview page and ingest it.
export async function pollChannels(db: DatabaseSync, handles: string[], now: Date): Promise<PollResult> {
  let posts = 0
  let newCalls = 0
  for (const handle of handles) {
    try {
      const page = await fetchChannelPage(handle)
      posts += page.length
      newCalls += ingestPosts(db, page, now).newCalls
    } catch (err) {
      console.error(`poll @${handle} failed: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
  return { posts, newCalls }
}

// Walk backwards through a channel's preview pages using the smallest post
// number seen so far as the `before` cursor.
export async function backfill(db: DatabaseSync, handle: string, pages: number): Promise<PollResult> {
  const now = new Date()
  let before: number | undefined
  let posts = 0
  let newCalls = 0

  for (let i = 0; i < pages; i++) {
    let page
    try {
      page = await fetchChannelPage(handle, before)
    } catch (err) {
      console.error(`backfill @${handle} failed: ${err instanceof Error ? err.message : String(err)}`)
      break
    }
    if (page.length === 0) break

    posts += page.length
    newCalls += ingestPosts(db, page, now).newCalls

    const smallest = Math.min(...page.map((p) => p.num))
    if (before !== undefined && smallest >= before) break // no forward progress
    before = smallest
  }

  return { posts, newCalls }
}
