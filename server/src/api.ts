// HTTP API for Caller ID: feed, call cards, answers, declines, callers, stats.
import http from 'node:http'
import type { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import type {
  AnswerResult,
  Call,
  CallCard,
  CallerRecord,
  Candle,
  Outcome,
  OutcomeStatus,
  OrderPlan,
  Trader,
} from './types.ts'
import { buildCard, buildFeed, type Settings } from './service.ts'
import { callerRecord } from './grade.ts'
import { listCalls } from './ingest.ts'
import { tryPage } from './try.ts'

const DAY = 86_400_000
const RISK_STEPS = [0.5, 1, 2]

export interface ApiDeps {
  db: DatabaseSync
  getMids: () => Promise<Record<string, number>>
  getMeta: () => Promise<{ coin: string; maxLeverage: number; szDecimals: number }[]>
  getCandles: (coin: string, startMs: number, endMs: number) => Promise<Candle[]>
  trader: Trader | null
  getAccountUsd?: () => Promise<number>
  settings: Settings
  now: () => Date
}

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
}

function json(res: http.ServerResponse, status: number, body: unknown): void {
  const data = JSON.stringify(body)
  res.writeHead(status, {
    ...CORS,
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(data),
  })
  res.end(data)
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk: Buffer) => {
      data += chunk.toString('utf8')
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })
}

type OutcomeRow = {
  call_id: string
  status: OutcomeStatus
  r: number | null
  filledAt: number | null
  closedAt: number | null
  late: number
  liquidatedAtStated: number | null
}

function toOutcome(r: OutcomeRow): Outcome {
  return {
    callId: r.call_id,
    status: r.status,
    r: r.r,
    filledAt: r.filledAt,
    closedAt: r.closedAt,
    late: r.late === 1,
    liquidatedAtStated: r.liquidatedAtStated === null ? null : r.liquidatedAtStated === 1,
  }
}

interface RequestCtx {
  mids: Record<string, number>
  maxLev: Map<string, number>
  records: Map<string, Outcome[]>
  openRiskPct: number
  nowMs: number
  accountUsd: number
  accountSource: 'exchange' | 'reference'
}

async function prepareCtx(db: DatabaseSync, deps: ApiDeps): Promise<RequestCtx> {
  const nowMs = deps.now().getTime()
  const [mids, meta] = await Promise.all([deps.getMids(), deps.getMeta()])
  const maxLev = new Map(meta.map((m) => [m.coin, m.maxLeverage]))

  const rows = db
    .prepare(
      `SELECT o.call_id, o.status, o.r, o.filledAt, o.closedAt, o.late, o.liquidatedAtStated, c.handle
         FROM outcomes o JOIN calls c ON c.id = o.call_id
        WHERE c.dupOf IS NULL`,
    )
    .all() as (OutcomeRow & { handle: string })[]
  const records = new Map<string, Outcome[]>()
  for (const r of rows) {
    const list = records.get(r.handle) ?? []
    list.push(toOutcome(r))
    records.set(r.handle, list)
  }

  const risk = db
    .prepare("SELECT COALESCE(SUM(risk_pct), 0) AS s FROM answers WHERE order_status IN ('filled', 'resting')")
    .get() as { s: number }

  const accountUsd = deps.getAccountUsd ? await deps.getAccountUsd() : deps.settings.accountUsd
  return {
    mids,
    maxLev,
    records,
    openRiskPct: risk.s,
    nowMs,
    accountUsd,
    accountSource: deps.getAccountUsd ? 'exchange' : 'reference',
  }
}

function recordFor(ctx: RequestCtx, handle: string): CallerRecord {
  return callerRecord(handle, ctx.records.get(handle) ?? [])
}

async function cardForCall(
  db: DatabaseSync,
  call: Call,
  ctx: RequestCtx,
  deps: ApiDeps,
  riskPct?: number,
): Promise<CallCard> {
  const mid = ctx.mids[call.coin] ?? null
  const maxLev = ctx.maxLev.get(call.coin) ?? null
  const candles =
    call.stop === null && mid !== null
      ? await deps.getCandles(call.coin, Date.parse(call.postedAt) - DAY, ctx.nowMs)
      : []
  return buildCard(call, {
    mid,
    maxLev,
    record: recordFor(ctx, call.handle),
    candles,
    openRiskPct: ctx.openRiskPct,
    settings: { ...deps.settings, accountUsd: ctx.accountUsd },
    riskPct,
  })
}

function parseRiskPct(body: string): number | undefined | null {
  if (body.trim() === '') return undefined
  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    return null
  }
  if (parsed == null || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  const raw = (parsed as Record<string, unknown>).riskPct
  if (raw === undefined) return undefined
  if (typeof raw !== 'number' || !RISK_STEPS.includes(raw)) return null
  return raw
}

function lastCallAgo(db: DatabaseSync, nowMs: number): string {
  const row = db.prepare('SELECT MAX(postedAt) AS t FROM calls').get() as { t: string | null }
  if (row.t == null) return ''
  const ms = nowMs - Date.parse(row.t)
  if (ms < 60_000) return 'just now'
  const mins = Math.floor(ms / 60_000)
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

export function createServer(deps: ApiDeps): http.Server {
  const { db } = deps
  return http.createServer((req, res) => {
    void handle(req, res).catch((err) => {
      console.error(`api ${req.method} ${req.url} failed: ${err instanceof Error ? err.message : String(err)}`)
      if (!res.headersSent) json(res, 500, { error: 'internal error' })
      else res.end()
    })
  })

  async function handle(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://localhost')
    const path = url.pathname

    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }

    if (req.method === 'GET' && path === '/health') {
      json(res, 200, { ok: true })
      return
    }

    if (req.method === 'GET' && path === '/try') {
      const page = tryPage()
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) })
      res.end(page)
      return
    }

    if (req.method === 'GET' && path === '/api/feed') {
      const ctx = await prepareCtx(db, deps)
      const feedRisk = Number(url.searchParams.get('riskPct'))
      const risk = RISK_STEPS.includes(feedRisk) ? feedRisk : undefined
      const since = new Date(ctx.nowMs - deps.settings.feedWindowMs).toISOString()
      const answered = new Set(
        (db.prepare('SELECT call_id FROM answers').all() as { call_id: string }[]).map((r) => r.call_id),
      )
      const calls = listCalls(db).filter(
        (c) => c.dupOf === null && c.postedAt >= since && !answered.has(c.id),
      )
      const cards: CallCard[] = []
      for (const call of calls) cards.push(await cardForCall(db, call, ctx, deps, risk))

      const positions = db
        .prepare(
          `SELECT a.call_id, a.risk_pct, a.size, a.leverage, a.liq_px, a.order_status,
                  a.hl_oid, a.fill_px, a.created_at, c.coin, c.side, c.entry
             FROM answers a JOIN calls c ON c.id = a.call_id
            WHERE a.order_status IN ('filled', 'resting')
            ORDER BY a.created_at ASC`,
        )
        .all()
        .map((r) => ({
          callId: r.call_id,
          coin: r.coin,
          side: r.side,
          entry: r.entry,
          riskPct: r.risk_pct,
          size: r.size,
          leverage: r.leverage,
          liqPx: r.liq_px,
          orderStatus: r.order_status,
          hlOid: r.hl_oid,
          fillPx: r.fill_px,
          createdAt: r.created_at,
        }))

      const channels = db.prepare('SELECT COUNT(DISTINCT handle) AS n FROM posts').get() as { n: number }
      const feed = buildFeed(cards)
      json(res, 200, {
        ringing: feed.ringing,
        voicemail: feed.voicemail,
        account: { usd: ctx.accountUsd, source: ctx.accountSource },
        positions,
        channels: channels.n,
        lastCallAgo: lastCallAgo(db, ctx.nowMs),
      })
      return
    }

    const callMatch = path.match(/^\/api\/calls\/([^/]+)$/)
    if (callMatch && req.method === 'GET') {
      const id = decodeURIComponent(callMatch[1])
      const call = listCalls(db).find((c) => c.id === id)
      if (!call) {
        json(res, 404, { error: 'call not found' })
        return
      }
      const ctx = await prepareCtx(db, deps)
      const q = Number(url.searchParams.get('riskPct'))
      json(res, 200, await cardForCall(db, call, ctx, deps, RISK_STEPS.includes(q) ? q : undefined))
      return
    }

    const answerMatch = path.match(/^\/api\/calls\/([^/]+)\/answer$/)
    if (answerMatch && req.method === 'POST') {
      const id = decodeURIComponent(answerMatch[1])
      const call = listCalls(db).find((c) => c.id === id)
      if (!call) {
        json(res, 404, { error: 'call not found' })
        return
      }
      const riskPct = parseRiskPct(await readBody(req))
      if (riskPct === null) {
        json(res, 400, { error: 'riskPct must be 0.5, 1 or 2' })
        return
      }
      const ctx = await prepareCtx(db, deps)
      const card = await cardForCall(db, call, ctx, deps, riskPct)
      if ('reject' in card.order) {
        json(res, 409, { error: card.order.reject })
        return
      }
      if (deps.trader == null) {
        json(res, 503, { error: 'trading not configured' })
        return
      }
      const plan = card.order as OrderPlan
      const result: AnswerResult = await deps.trader.placeBracket(card, plan)
      db.prepare(
        `INSERT INTO answers (id, call_id, decision, risk_pct, size, leverage, liq_px, order_status, hl_oid, fill_px, created_at)
         VALUES (?, ?, 'answer', ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        randomUUID(),
        call.id,
        plan.riskPct,
        plan.size,
        plan.leverage,
        plan.liqPx,
        result.status,
        result.oid ?? null,
        result.fillPx ?? null,
        deps.now().toISOString(),
      )
      json(res, 200, result)
      return
    }

    const declineMatch = path.match(/^\/api\/calls\/([^/]+)\/decline$/)
    if (declineMatch && req.method === 'POST') {
      const id = decodeURIComponent(declineMatch[1])
      const call = listCalls(db).find((c) => c.id === id)
      if (!call) {
        json(res, 404, { error: 'call not found' })
        return
      }
      db.prepare(
        `INSERT INTO answers (id, call_id, decision, created_at) VALUES (?, ?, 'decline', ?)`,
      ).run(randomUUID(), call.id, deps.now().toISOString())
      json(res, 200, { ok: true })
      return
    }

    const callerMatch = path.match(/^\/api\/callers\/([^/]+)$/)
    if (callerMatch && req.method === 'GET') {
      const handle = decodeURIComponent(callerMatch[1])
      const ctx = await prepareCtx(db, deps)
      const rows = db
        .prepare(
          `SELECT c.id, c.handle, c.coin, c.side, c.leverage, c.entry, c.targets, c.stop,
                  c.postedAt, c.firstSeenAt, c.dupOf,
                  o.status, o.r, o.filledAt, o.closedAt, o.late, o.liquidatedAtStated
             FROM calls c LEFT JOIN outcomes o ON o.call_id = c.id
            WHERE c.handle = ? AND c.dupOf IS NULL
            ORDER BY c.postedAt DESC, c.id DESC
            LIMIT 20`,
        )
        .all(handle) as Record<string, unknown>[]
      const calls = rows.map((r) => ({
        id: r.id,
        handle: r.handle,
        coin: r.coin,
        side: r.side,
        leverage: r.leverage,
        entry: r.entry,
        targets: JSON.parse(r.targets as string) as number[],
        stop: r.stop,
        postedAt: r.postedAt,
        firstSeenAt: r.firstSeenAt,
        dupOf: r.dupOf,
        outcome:
          r.status == null
            ? null
            : {
                callId: r.id,
                status: r.status,
                r: r.r,
                filledAt: r.filledAt,
                closedAt: r.closedAt,
                late: r.late === 1,
                liquidatedAtStated:
                  r.liquidatedAtStated == null ? null : r.liquidatedAtStated === 1,
              },
      }))
      json(res, 200, { record: recordFor(ctx, handle), calls })
      return
    }

    if (req.method === 'GET' && path === '/api/stats') {
      const one = (sql: string): number => (db.prepare(sql).get() as { n: number }).n
      json(res, 200, {
        channels: one('SELECT COUNT(DISTINCT handle) AS n FROM posts'),
        posts: one('SELECT COUNT(*) AS n FROM posts'),
        calls: one('SELECT COUNT(*) AS n FROM calls'),
        graded: one(
          "SELECT COUNT(*) AS n FROM outcomes WHERE status IN ('tp1', 'stop', 'missed', 'expired', 'unlisted')",
        ),
        answers: one('SELECT COUNT(*) AS n FROM answers'),
        fills: one("SELECT COUNT(*) AS n FROM answers WHERE order_status = 'filled'"),
      })
      return
    }

    json(res, 404, { error: 'not found' })
  }
}
