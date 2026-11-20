import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planOrder, atrStop } from '../src/risk.ts'
import { entryState, screenCall } from '../src/screen.ts'
import type { CallerRecord, OrderPlan } from '../src/types.ts'

const base = { accountUsd: 10_000, riskPct: 1, openRiskPct: 0, capPct: 5, maxLev: 25, marginCapPct: 20 }

test('ETH call from the channel: 1% risk, isolated, liq far beyond the stop', () => {
  const p = planOrder({ ...base, side: 'long', entry: 3030, stop: 2980, stopSource: 'caller', tp1: 3100 }) as OrderPlan
  assert.ok(!('reject' in p))
  assert.equal(p.riskUsd, 100)
  assert.ok(Math.abs(p.size - 2) < 1e-9) // 100 / 50
  assert.ok(Math.abs(p.notional - 6060) < 1e-6)
  assert.equal(p.leverage, 4) // ceil(6060 / 2000): margin capped at 20% of account
  assert.ok(Math.abs(p.liqPx - 3030 * (1 - (1 / 4 - 1 / 50))) < 1e-6)
})

test('rejects when open risk would exceed the cap', () => {
  const r = planOrder({ ...base, openRiskPct: 4.5, side: 'long', entry: 100, stop: 95, stopSource: 'caller', tp1: 110 })
  assert.ok('reject' in r)
})

test('rejects a stop on the wrong side of entry', () => {
  assert.ok('reject' in planOrder({ ...base, side: 'long', entry: 100, stop: 101, stopSource: 'caller', tp1: 110 }))
  assert.ok('reject' in planOrder({ ...base, side: 'short', entry: 100, stop: 99, stopSource: 'caller', tp1: 90 }))
})

// Property test: the guarantee Caller ID sells. Must fail if any rule is dropped.
test('property: every accepted order keeps liquidation at least 2x the stop distance away, within risk and margin', () => {
  let seed = 42
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
  let accepted = 0
  for (let i = 0; i < 5000; i++) {
    const side = rnd() < 0.5 ? 'long' : 'short'
    const entry = 0.01 + rnd() * 100_000
    const stopDist = entry * (0.001 + rnd() * 0.2)
    const stop = side === 'long' ? entry - stopDist : entry + stopDist
    const tp1 = side === 'long' ? entry + stopDist * 2 : entry - stopDist * 2
    const input = { accountUsd: 50 + rnd() * 100_000, riskPct: 0.25 + rnd() * 2, openRiskPct: rnd() * 6, capPct: 5,
      maxLev: [3, 5, 10, 20, 25, 40, 50][Math.floor(rnd() * 7)], marginCapPct: 20, side, entry, stop, stopSource: 'caller', tp1 } as const
    const p = planOrder(input)
    if ('reject' in p) continue
    accepted++
    assert.ok(Number.isInteger(p.leverage) && p.leverage >= 1 && p.leverage <= input.maxLev, `lev ${p.leverage}`)
    assert.ok(p.riskUsd <= input.accountUsd * input.riskPct / 100 + 1e-6, 'risk within budget')
    assert.ok(Math.abs(p.size * stopDist - p.riskUsd) < 1e-6 * Math.max(1, p.riskUsd), 'size matches risk')
    assert.ok(input.openRiskPct + input.riskPct <= input.capPct + 1e-9, 'open risk cap')
    assert.ok(p.notional / p.leverage <= input.accountUsd * input.marginCapPct / 100 + 1e-6, 'margin cap')
    const liqDist = Math.abs(entry - p.liqPx)
    assert.ok(liqDist >= 2 * stopDist - 1e-9 * entry, `liq ${liqDist} vs stop ${stopDist}`)
    assert.ok(side === 'long' ? p.liqPx < stop : p.liqPx > stop, 'liq beyond stop')
  }
  assert.ok(accepted > 500, `only ${accepted} accepted: property is vacuous`)
})

test('atrStop places a stop 1.5 ATR(14) away on the losing side', () => {
  const candles = Array.from({ length: 20 }, (_, i) => ({ t: i, o: 100, h: 101, l: 99, c: 100 })) // true range 2 each bar
  assert.ok(Math.abs(atrStop(candles, 'long', 100) - 97) < 1e-9)
  assert.ok(Math.abs(atrStop(candles, 'short', 100) - 103) < 1e-9)
})

test('entryState: takeable near entry, chasing past it, missed beyond half way to TP1 or past the stop', () => {
  assert.equal(entryState('long', 100, 95, 110, 100.1), 'TAKEABLE')
  assert.equal(entryState('long', 100, 95, 110, 99), 'TAKEABLE')
  assert.equal(entryState('long', 100, 95, 110, 103), 'CHASING')
  assert.equal(entryState('long', 100, 95, 110, 106), 'MISSED')
  assert.equal(entryState('long', 100, 95, 110, 94), 'MISSED')
  assert.equal(entryState('short', 100, 105, 90, 99.9), 'TAKEABLE')
  assert.equal(entryState('short', 100, 105, 90, 97), 'CHASING')
  assert.equal(entryState('short', 100, 105, 90, 94), 'MISSED')
})

const rec = (closed: number, avgR: number | null): CallerRecord =>
  ({ handle: 'x', calls: closed, closed, tp1Rate: null, avgR, lateRate: null, missedRate: null, liqAtStated: { n: 0, of: 0 } })
const plan = { riskPct: 1, riskUsd: 100, size: 1, notional: 100, leverage: 1, liqPx: 1, stop: 1, stopSource: 'caller', tp1: 1 } as const

test('screenCall rings only takeable calls from callers above the bar', () => {
  const bar = { minAvgR: 0, minClosed: 5, allowUnproven: false }
  assert.equal(screenCall({ record: rec(10, 0.3), entryState: 'TAKEABLE', order: plan, bar }).screen, 'ring')
  assert.equal(screenCall({ record: rec(10, -0.2), entryState: 'TAKEABLE', order: plan, bar }).screen, 'voicemail')
  assert.equal(screenCall({ record: rec(10, 0.3), entryState: 'CHASING', order: plan, bar }).screen, 'voicemail')
  assert.equal(screenCall({ record: rec(10, 0.3), entryState: 'TAKEABLE', order: { reject: 'cap' }, bar }).screen, 'voicemail')
  assert.equal(screenCall({ record: rec(2, 1), entryState: 'TAKEABLE', order: plan, bar }).screen, 'voicemail')
  assert.equal(screenCall({ record: rec(2, 1), entryState: 'TAKEABLE', order: plan, bar: { ...bar, allowUnproven: true } }).screen, 'ring')
  assert.ok(screenCall({ record: rec(10, -0.2), entryState: 'TAKEABLE', order: plan, bar }).reason.length > 0)
})
