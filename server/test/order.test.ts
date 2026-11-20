import { test } from 'node:test'
import assert from 'node:assert/strict'
import { roundPx, roundSz, buildBracket } from '../src/order.ts'
import type { OrderPlan } from '../src/types.ts'

test('roundPx: at most 5 significant figures and at most 6 - szDecimals decimals (Hyperliquid perps)', () => {
  assert.equal(roundPx(3030.123, 4, 'down'), '3030.1')
  assert.equal(roundPx(91612.7, 5, 'up'), '91613')
  assert.equal(roundPx(0.000123456, 0, 'down'), '0.000123')
  assert.equal(roundPx(1.2345678, 2, 'down'), '1.2345')
  assert.equal(roundPx(123456, 2, 'down'), '123456') // integers always allowed
})

test('roundSz rounds DOWN to szDecimals so risk can only shrink', () => {
  assert.equal(roundSz(2.98765, 4), '2.9876')
  assert.equal(roundSz(0.00099, 3), '0')
  assert.equal(roundSz(15, 0), '15')
})

const plan: OrderPlan = { riskPct: 1, riskUsd: 100, size: 1.98765, notional: 6060, leverage: 4, liqPx: 2363.4, stop: 2980, stopSource: 'caller', tp1: 3100 }

test('buildBracket: IOC entry with slippage cap, reduce-only stop and TP1 triggers, grouped normalTpsl', () => {
  const b = buildBracket({ asset: 1, side: 'long', entry: 3030, plan, szDecimals: 4, slippage: 0.005 })
  if ('reject' in b) assert.fail(b.reject)
  assert.equal(b.grouping, 'normalTpsl')
  assert.equal(b.orders.length, 3)
  const [entry, sl, tp] = b.orders
  assert.deepEqual(entry, { a: 1, b: true, p: '3045.1', s: '1.9876', r: false, t: { limit: { tif: 'Ioc' } } })
  assert.deepEqual(sl, { a: 1, b: false, p: '2980', s: '1.9876', r: true, t: { trigger: { isMarket: true, triggerPx: '2980', tpsl: 'sl' } } })
  assert.deepEqual(tp, { a: 1, b: false, p: '3100', s: '1.9876', r: true, t: { trigger: { isMarket: true, triggerPx: '3100', tpsl: 'tp' } } })
  assert.deepEqual(b.leverage, { asset: 1, isCross: false, leverage: 4 })
})

test('buildBracket: short mirrors, and a size that rounds to zero is rejected', () => {
  const s = buildBracket({ asset: 0, side: 'short', entry: 91600, plan: { ...plan, size: 0.01234, stop: 93300, tp1: 90200 }, szDecimals: 5, slippage: 0.005 })
  if ('reject' in s) assert.fail(s.reject)
  assert.equal(s.orders[0].b, false)
  assert.equal(s.orders[0].p, '91142') // 91600 * 0.995; entry limits round toward the mid (buy down, sell up)
  assert.equal(s.orders[1].b, true)
  assert.ok('reject' in buildBracket({ asset: 0, side: 'long', entry: 91600, plan: { ...plan, size: 0.000001 }, szDecimals: 5, slippage: 0.005 }))
})
