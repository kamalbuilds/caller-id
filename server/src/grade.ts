// Pure replay grading of parsed calls against Hyperliquid candles.
import type { Call, Candle, Outcome, CallerRecord } from './types.ts'

export interface ReplayOpts {
  horizonMs: number
  feeRate: number
  maxLev: number
}

// Liquidation price at the caller's stated leverage, ignoring any stop.
function liquidationPrice(entry: number, leverage: number, maxLev: number, long: boolean): number {
  const buffer = 1 / leverage - 1 / (2 * maxLev)
  return long ? entry * (1 - buffer) : entry * (1 + buffer)
}

export function replay(call: Call, candles: Candle[], opts: ReplayOpts): Outcome {
  const postedAt = Date.parse(call.postedAt)
  const deadline = postedAt + opts.horizonMs // entry may only fill strictly before this
  const bars = candles.filter((b) => b.t >= postedAt).sort((a, b) => a.t - b.t)
  const long = call.side === 'long'
  const entry = call.entry
  const tp1 = call.targets[0]
  const stop = call.stop
  const risk = stop === null ? null : Math.abs(entry - stop)
  const fee = risk === null || risk === 0 ? 0 : (2 * opts.feeRate * entry) / risk
  const liqPx =
    call.leverage === null ? null : liquidationPrice(entry, call.leverage, opts.maxLev, long)

  const o: Outcome = {
    callId: call.id,
    status: 'pending',
    r: null,
    filledAt: null,
    closedAt: null,
    late: false,
    liquidatedAtStated: call.leverage === null ? null : false,
  }
  if (bars.length === 0) return o

  const fills = (b: Candle) => b.l <= entry && entry <= b.h
  const touchesTp1 = (b: Candle) => (long ? b.h >= tp1 : b.l <= tp1)
  const touchesStop = (b: Candle) => stop !== null && (long ? b.l <= stop : b.h >= stop)
  const touchesLiq = (b: Candle) => liqPx !== null && (long ? b.l <= liqPx : b.h >= liqPx)

  o.late = long ? bars[0].l > entry : bars[0].h < entry

  let filled = false
  let tp1Seen = false
  for (const b of bars) {
    if (!filled) {
      if (b.t >= deadline) {
        o.status = 'expired' // horizon reached without a fill; later bars cannot fill it
        return o
      }
      if (fills(b)) {
        filled = true
        o.filledAt = b.t
        o.status = 'open'
      } else if (touchesTp1(b)) {
        o.status = 'missed'
        return o
      }
      continue // the fill bar itself only fills
    }
    // Liquidation track: stop is ignored; only reaching TP1 ends it.
    // A bar touching both liq and TP1 counts as liquidated (conservative, like stops).
    if (!tp1Seen && touchesLiq(b)) o.liquidatedAtStated = true
    if (o.closedAt === null) {
      if (touchesStop(b)) {
        // A bar touching both stop and TP1 counts as stop (conservative).
        o.status = 'stop'
        o.r = -1 - fee
        o.closedAt = b.t
      } else if (touchesTp1(b)) {
        o.status = 'tp1'
        o.r = risk === null || risk === 0 ? null : Math.abs(tp1 - entry) / risk - fee
        o.closedAt = b.t
      }
    }
    if (touchesTp1(b)) tp1Seen = true
  }

  if (!filled) {
    o.status = bars[bars.length - 1].t >= deadline ? 'expired' : 'pending'
  }
  return o
}

export function callerRecord(handle: string, outcomes: Outcome[]): CallerRecord {
  const listed = outcomes.filter((o) => o.status !== 'unlisted')
  const calls = listed.length
  const closed = listed.filter((o) => o.status === 'tp1' || o.status === 'stop')
  const tp1s = closed.filter((o) => o.status === 'tp1').length
  const late = listed.filter((o) => o.late).length
  const missed = listed.filter((o) => o.status === 'missed').length
  const withLev = listed.filter((o) => o.liquidatedAtStated !== null)
  return {
    handle,
    calls,
    closed: closed.length,
    tp1Rate: closed.length > 0 ? tp1s / closed.length : null,
    avgR: closed.length > 0 ? closed.reduce((s, o) => s + (o.r ?? 0), 0) / closed.length : null,
    lateRate: calls > 0 ? late / calls : null,
    missedRate: calls > 0 ? missed / calls : null,
    liqAtStated: { n: withLev.filter((o) => o.liquidatedAtStated === true).length, of: withLev.length },
  }
}
