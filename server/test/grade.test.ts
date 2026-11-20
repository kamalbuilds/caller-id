import { test } from 'node:test'
import assert from 'node:assert/strict'
import { replay, callerRecord } from '../src/grade.ts'
import { pickInterval } from '../src/hl.ts'
import type { Call, Candle, Outcome } from '../src/types.ts'

const T0 = Date.parse('2026-11-01T00:00:00Z')
const M = 60_000
const call = (over: Partial<Call> = {}): Call => ({
  id: 'x/1', handle: 'x', postedAt: new Date(T0).toISOString(), firstSeenAt: new Date(T0).toISOString(), dupOf: null,
  coin: 'ETH', side: 'long', leverage: null, entry: 100, targets: [110, 120], stop: 95, ...over,
})
// bars from [low, high] pairs, one per minute starting at T0
const bars = (...ranges: [number, number][]): Candle[] => ranges.map(([l, h], i) => ({ t: T0 + i * M, o: l, h, l, c: h }))
const opts = { horizonMs: 7 * 24 * 60 * M, feeRate: 0, maxLev: 25 }

test('long: fill then TP1 -> tp1 with reward/risk R', () => {
  const o = replay(call(), bars([100.5, 101], [99.5, 101], [104, 110.5]), opts)
  assert.equal(o.status, 'tp1')
  assert.equal(o.r, 2) // (110-100)/(100-95)
  assert.equal(o.filledAt, T0 + M)
})

test('long: fill then stop -> stop with R = -1', () => {
  const o = replay(call(), bars([99.8, 100.2], [94, 99]), opts)
  assert.equal(o.status, 'stop')
  assert.equal(o.r, -1)
})

test('stop and TP1 in the same bar after fill counts as stop (conservative)', () => {
  const o = replay(call(), bars([99.8, 100.2], [94, 111]), opts)
  assert.equal(o.status, 'stop')
})

test('TP1 reached before entry ever fills -> missed', () => {
  const o = replay(call(), bars([101, 105], [104, 111], [99, 102]), opts)
  assert.equal(o.status, 'missed')
  assert.equal(o.r, null)
})

test('unfilled: expired once candles cover the horizon, pending before; filled but unresolved -> open', () => {
  assert.equal(replay(call(), bars([101, 102], [101.5, 103], [101, 102]), { ...opts, horizonMs: 2 * M }).status, 'expired')
  assert.equal(replay(call(), bars([101, 102], [101.5, 103]), opts).status, 'pending')
  assert.equal(replay(call(), bars([99.9, 100.1], [100, 104]), opts).status, 'open')
})

test('short mirrors long', () => {
  const s = call({ side: 'short', entry: 100, stop: 105, targets: [90] })
  assert.equal(replay(s, bars([99.8, 100.2], [89, 99]), opts).status, 'tp1')
  assert.equal(replay(s, bars([99.8, 100.2], [101, 106]), opts).status, 'stop')
})

test('late: first bar already beyond entry in the trade direction', () => {
  assert.equal(replay(call(), bars([100.5, 101], [99.5, 101]), opts).late, true)
  assert.equal(replay(call(), bars([99, 99.6], [99.5, 101]), opts).late, false)
})

test('fees reduce R: round trip fee in R units = 2*feeRate*entry/|entry-stop|', () => {
  const o = replay(call(), bars([99.8, 100.2], [104, 110.5]), { ...opts, feeRate: 0.0005 })
  assert.ok(Math.abs((o.r as number) - (2 - 0.02)) < 1e-9, String(o.r))
})

test('liquidatedAtStated: 20x long on maxLev 25 liquidates 3% below entry, ignoring the stop', () => {
  const c = call({ leverage: 20, stop: 90, targets: [110] })
  assert.equal(replay(c, bars([99.8, 100.2], [96.9, 99]), opts).liquidatedAtStated, true) // 97.0 is the liq price
  assert.equal(replay(c, bars([99.8, 100.2], [97.2, 99], [100, 111]), opts).liquidatedAtStated, false)
  assert.equal(replay(call(), bars([99.8, 100.2]), opts).liquidatedAtStated, null)
})

test('callerRecord aggregates outcomes', () => {
  const o = (status: Outcome['status'], r: number | null, late = false, liq: boolean | null = null): Outcome =>
    ({ callId: 'x', status, r, filledAt: null, closedAt: null, late, liquidatedAtStated: liq })
  const rec = callerRecord('x', [o('tp1', 2, true, false), o('stop', -1, false, true), o('stop', -1), o('missed', null, true), o('unlisted', null)])
  assert.equal(rec.calls, 4)
  assert.equal(rec.closed, 3)
  assert.ok(Math.abs((rec.tp1Rate as number) - 1 / 3) < 1e-9)
  assert.equal(rec.avgR, 0)
  assert.equal(rec.lateRate, 0.5)
  assert.equal(rec.missedRate, 0.25)
  assert.deepEqual(rec.liqAtStated, { n: 1, of: 2 })
})

test('pickInterval uses the finest candles Hyperliquid still serves for that age', () => {
  const now = Date.parse('2026-11-20T00:00:00Z')
  assert.equal(pickInterval(now - 2 * 864e5, now), '1m')
  assert.equal(pickInterval(now - 30 * 864e5, now), '15m')
  assert.equal(pickInterval(now - 100 * 864e5, now), '1h')
})

test('liquidation and TP1 in the same bar counts as liquidated (conservative, like stops)', () => {
  const c = call({ leverage: 20, stop: 90, targets: [110] })
  assert.equal(replay(c, bars([99.8, 100.2], [96.9, 111]), opts).liquidatedAtStated, true)
})

test('a fill after the horizon does not count: the call expired', () => {
  const o = replay(call(), bars([101, 102], [101, 102], [101, 102], [99.5, 100.5], [104, 111]), { ...opts, horizonMs: 2 * M })
  assert.equal(o.status, 'expired')
  assert.equal(o.filledAt, null)
})
