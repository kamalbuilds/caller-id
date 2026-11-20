import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { parsePosts } from '../src/tme.ts'
import { openDb } from '../src/db.ts'
import { ingestPosts, listCalls } from '../src/ingest.ts'
import { buildCard, buildFeed, defaultSettings } from '../src/service.ts'
import { createServer } from '../src/api.ts'
import type { Call, CallerRecord, Candle, OrderPlan } from '../src/types.ts'

const html = readFileSync(new URL('./fixtures/alwayswincrypto.html', import.meta.url), 'utf8')
const empty: CallerRecord = { handle: 'alwayswincrypto', calls: 0, closed: 0, tp1Rate: null, avgR: null, lateRate: null, missedRate: null, liqAtStated: { n: 0, of: 0 } }
const proven: CallerRecord = { ...empty, calls: 12, closed: 10, tp1Rate: 0.6, avgR: 0.4 }
const flat = (px: number): Candle[] => Array.from({ length: 20 }, (_, i) => ({ t: i * 60_000, o: px, h: px + 10, l: px - 10, c: px }))

function eth(): Call {
  const db = openDb(':memory:')
  ingestPosts(db, parsePosts(html), new Date('2026-11-20T00:00:00Z'))
  const c = listCalls(db).find(x => x.id === 'alwayswincrypto/2450')
  assert.ok(c)
  return c
}

test('buildCard: takeable ETH call from a proven caller rings with a safe order', () => {
  const card = buildCard(eth(), { mid: 3031, maxLev: 25, record: proven, candles: flat(3031), openRiskPct: 0, settings: defaultSettings })
  assert.equal(card.entryState, 'TAKEABLE')
  assert.equal(card.stopSource, 'caller')
  assert.equal(card.stop, 2980)
  assert.equal(card.statedLeverage, 20)
  const o = card.order as OrderPlan
  assert.ok(!('reject' in o))
  assert.equal(o.leverage, 4)
  assert.equal(card.screen, 'ring')
})

test('buildCard: unproven caller goes to voicemail by default; unlisted coin is rejected', () => {
  assert.equal(buildCard(eth(), { mid: 3031, maxLev: 25, record: empty, candles: flat(3031), openRiskPct: 0, settings: defaultSettings }).screen, 'voicemail')
  const unlisted = buildCard(eth(), { mid: null, maxLev: null, record: proven, candles: [], openRiskPct: 0, settings: defaultSettings })
  assert.ok('reject' in unlisted.order)
  assert.equal(unlisted.screen, 'voicemail')
})

test('buildCard: a call without a stop gets ours from ATR and says so', () => {
  const c = { ...eth(), stop: null }
  const card = buildCard(c, { mid: 3031, maxLev: 25, record: proven, candles: flat(3031), openRiskPct: 0, settings: defaultSettings })
  assert.equal(card.stopSource, 'ours')
  assert.ok(Math.abs(card.stop - (3030 - 1.5 * 20)) < 1e-9) // ATR of flat(…) is 20
})

test('buildFeed: newest ringing card rings, everything else is voicemail newest first', () => {
  const a = buildCard({ ...eth(), id: 'a/1', postedAt: '2026-11-20T01:00:00Z' }, { mid: 3031, maxLev: 25, record: proven, candles: flat(3031), openRiskPct: 0, settings: defaultSettings })
  const b = buildCard({ ...eth(), id: 'a/2', postedAt: '2026-11-20T02:00:00Z' }, { mid: 3031, maxLev: 25, record: proven, candles: flat(3031), openRiskPct: 0, settings: defaultSettings })
  const v = buildCard({ ...eth(), id: 'a/3', postedAt: '2026-11-20T03:00:00Z' }, { mid: 3031, maxLev: 25, record: empty, candles: flat(3031), openRiskPct: 0, settings: defaultSettings })
  const feed = buildFeed([a, b, v])
  assert.equal(feed.ringing?.id, 'a/2')
  assert.deepEqual(feed.voicemail.map(c => c.id), ['a/3', 'a/1'])
})

async function serve(trader: Parameters<typeof createServer>[0]['trader']) {
  const db = openDb(':memory:')
  ingestPosts(db, parsePosts(html), new Date('2026-11-20T00:00:00Z'))
  const server = createServer({
    db, trader, settings: { ...defaultSettings, bar: { ...defaultSettings.bar, allowUnproven: true }, feedWindowMs: 10 * 365 * 864e5 },
    getMids: async () => ({ ETH: 3031, BTC: 91600 }),
    getMeta: async () => [{ coin: 'ETH', maxLeverage: 25, szDecimals: 4 }, { coin: 'BTC', maxLeverage: 40, szDecimals: 5 }],
    getCandles: async (coin: string) => flat(coin === 'ETH' ? 3031 : 91600),
    now: () => new Date('2026-11-20T00:00:00Z'),
  })
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  return { db, server, base }
}

test('api: feed, call, caller, stats and decline over real HTTP', async () => {
  const { db, server, base } = await serve(null)
  try {
    const feed = await (await fetch(`${base}/api/feed`)).json()
    assert.ok('ringing' in feed && Array.isArray(feed.voicemail))
    assert.ok(feed.ringing || feed.voicemail.length > 0, 'feed must not be empty with fixture calls')
    const card = await (await fetch(`${base}/api/calls/${encodeURIComponent('alwayswincrypto/2450')}`)).json()
    assert.equal(card.coin, 'ETH')
    const caller = await (await fetch(`${base}/api/callers/alwayswincrypto`)).json()
    assert.equal(caller.record.handle, 'alwayswincrypto')
    const stats = await (await fetch(`${base}/api/stats`)).json()
    assert.ok(stats.calls >= 6)
    const d = await fetch(`${base}/api/calls/${encodeURIComponent('alwayswincrypto/2450')}/decline`, { method: 'POST' })
    assert.equal(d.status, 200)
    const row = db.prepare("select decision from answers where call_id = 'alwayswincrypto/2450'").get() as { decision: string }
    assert.equal(row.decision, 'decline')
    assert.equal((await fetch(`${base}/api/calls/nope%2F1`)).status, 404)
  } finally { server.close() }
})

test('api: answer without a configured trader is an honest 503, never a fake fill', async () => {
  const { server, base } = await serve(null)
  try {
    const r = await fetch(`${base}/api/calls/${encodeURIComponent('alwayswincrypto/2450')}/answer`, { method: 'POST' })
    assert.equal(r.status, 503)
    assert.match((await r.json()).error, /not configured/i)
  } finally { server.close() }
})

test('api: answer passes the safe plan to the trader and records the result', async () => {
  const seen: OrderPlan[] = []
  const { db, server, base } = await serve({ placeBracket: async (_card, plan) => { seen.push(plan); return { status: 'filled', oid: 77, fillPx: 3030.5 } } })
  try {
    const r = await fetch(`${base}/api/calls/${encodeURIComponent('alwayswincrypto/2450')}/answer`, { method: 'POST', body: JSON.stringify({ riskPct: 0.5 }) })
    assert.equal(r.status, 200)
    const body = await r.json()
    assert.equal(body.status, 'filled')
    assert.equal(seen.length, 1)
    assert.equal(seen[0].riskPct, 0.5)
    assert.ok(seen[0].leverage >= 1)
    const row = db.prepare("select decision, order_status, hl_oid, fill_px from answers where call_id = 'alwayswincrypto/2450'").get() as Record<string, unknown>
    assert.deepEqual({ ...row }, { decision: 'answer', order_status: 'filled', hl_oid: 77, fill_px: 3030.5 })
  } finally { server.close() }
})
