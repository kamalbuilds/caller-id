// Call cards and the ring/voicemail feed: the pure layer between stored calls and the API.
import type { Call, CallCard, CallerRecord, Candle, EntryState, OrderPlan, OrderReject } from './types.ts'
import { planOrder, atrStop } from './risk.ts'
import { entryState as entryStateOf, screenCall } from './screen.ts'

export type Settings = {
  accountUsd: number
  riskPct: number
  capPct: number
  marginCapPct: number
  bar: { minAvgR: number; minClosed: number; allowUnproven: boolean }
  horizonMs: number
  feeRate: number
  feedWindowMs: number
}

export const defaultSettings: Settings = {
  accountUsd: 10000,
  riskPct: 1,
  capPct: 5,
  marginCapPct: 20,
  bar: { minAvgR: 0, minClosed: 5, allowUnproven: false },
  horizonMs: 7 * 24 * 60 * 60 * 1000,
  feeRate: 0.00045,
  feedWindowMs: 24 * 60 * 60 * 1000,
}

export interface BuildCardContext {
  mid: number | null
  maxLev: number | null
  record: CallerRecord
  candles: Candle[]
  openRiskPct: number
  settings: Settings
  riskPct?: number
}

// Signed percentage distance from entry, positive when price has moved in the
// trade's favour: above entry for a long, below entry for a short.
function distancePctOf(side: Call['side'], entry: number, mid: number | null): number {
  if (mid === null || entry === 0) return 0
  return side === 'long' ? ((mid - entry) / entry) * 100 : ((entry - mid) / entry) * 100
}

export function buildCard(call: Call, ctx: BuildCardContext): CallCard {
  const stop = call.stop ?? atrStop(ctx.candles, call.side, call.entry)
  const stopSource: 'caller' | 'ours' = call.stop === null ? 'ours' : 'caller'
  const tp1 = call.targets[0]

  let state: EntryState
  let order: OrderPlan | OrderReject
  if (ctx.mid === null || ctx.maxLev === null) {
    state = 'MISSED'
    order = { reject: `${call.coin} is not listed on Hyperliquid` }
  } else {
    state = entryStateOf(call.side, call.entry, stop, tp1, ctx.mid)
    order = planOrder({
      accountUsd: ctx.settings.accountUsd,
      riskPct: ctx.riskPct ?? ctx.settings.riskPct,
      openRiskPct: ctx.openRiskPct,
      capPct: ctx.settings.capPct,
      maxLev: ctx.maxLev,
      marginCapPct: ctx.settings.marginCapPct,
      side: call.side,
      entry: call.entry,
      stop,
      stopSource,
      tp1,
    })
  }

  const screened = screenCall({ record: ctx.record, entryState: state, order, bar: ctx.settings.bar })

  return {
    id: call.id,
    handle: call.handle,
    coin: call.coin,
    side: call.side,
    statedLeverage: call.leverage,
    entry: call.entry,
    stop,
    stopSource,
    targets: call.targets,
    postedAt: call.postedAt,
    mid: ctx.mid,
    entryState: state,
    distancePct: distancePctOf(call.side, call.entry, ctx.mid),
    record: ctx.record,
    order,
    screen: screened.screen,
    screenReason: screened.reason,
  }
}

export interface Feed {
  ringing: CallCard | null
  voicemail: CallCard[]
}

// Newest ringing card gets the call; every other card goes to voicemail, newest first.
export function buildFeed(cards: CallCard[]): Feed {
  const sorted = [...cards].sort((a, b) => {
    const byTime = Date.parse(b.postedAt) - Date.parse(a.postedAt)
    if (byTime !== 0) return byTime
    return b.id.localeCompare(a.id)
  })
  const ringing = sorted.find((c) => c.screen === 'ring') ?? null
  return { ringing, voicemail: sorted.filter((c) => c !== ringing) }
}
