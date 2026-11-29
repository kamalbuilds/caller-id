// Position sizing and liquidation-safe leverage for Caller ID orders.
import type { Candle, OrderPlan, OrderReject, Side } from './types.ts'

export interface PlanInput {
  accountUsd: number
  riskPct: number
  openRiskPct: number
  capPct: number
  maxLev: number
  marginCapPct: number
  side: Side
  entry: number
  stop: number
  stopSource: 'caller' | 'ours'
  tp1: number
}

export function planOrder(input: PlanInput): OrderPlan | OrderReject {
  const { accountUsd, riskPct, openRiskPct, capPct, maxLev, marginCapPct, side, entry, stop, stopSource, tp1 } = input
  const stopDist = Math.abs(entry - stop)
  const wrongSide = side === 'long' ? stop >= entry : stop <= entry
  if (wrongSide) return { reject: `stop ${stop} is on the wrong side of entry ${entry} for a ${side}` }
  if (openRiskPct + riskPct > capPct) {
    return { reject: `open risk ${openRiskPct}% + ${riskPct}% would exceed the ${capPct}% account risk cap` }
  }
  const riskUsd = (accountUsd * riskPct) / 100
  const size = riskUsd / stopDist
  const notional = size * entry
  if (notional < 10) return { reject: `order value $${notional.toFixed(2)} is under the Hyperliquid $10 minimum at this account size` }
  const leverage = Math.max(1, Math.ceil(notional / ((accountUsd * marginCapPct) / 100)))
  const maxSafe = Math.floor(1 / ((2 * stopDist) / entry + 1 / (2 * maxLev)))
  const allowed = Math.min(maxLev, maxSafe)
  if (allowed < 1) return { reject: 'the stop is too tight for any liquidation-safe leverage at this account size' }
  if (leverage > allowed) {
    return { reject: `required leverage ${leverage}x exceeds the safe maximum ${allowed}x for this stop distance` }
  }
  const liqOffset = 1 / leverage - 1 / (2 * maxLev)
  const liqPx = side === 'long' ? entry * (1 - liqOffset) : entry * (1 + liqOffset)
  return { riskPct, riskUsd, size, notional, leverage, liqPx, stop, stopSource, tp1 }
}

export function atrStop(candles: Candle[], side: Side, entry: number, mult = 1.5, period = 14): number {
  const window = candles.slice(-period)
  if (window.length === 0) return entry
  let sum = 0
  for (let i = 0; i < window.length; i++) {
    const bar = window[i]
    if (i === 0) {
      sum += bar.h - bar.l
    } else {
      const prevC = window[i - 1].c
      sum += Math.max(bar.h - bar.l, Math.abs(bar.h - prevC), Math.abs(bar.l - prevC))
    }
  }
  const atr = sum / window.length
  return side === 'long' ? entry - mult * atr : entry + mult * atr
}
