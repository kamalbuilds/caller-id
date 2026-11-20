// Shared contract for every server module. Lanes import from here and never redefine these.

export type Side = 'long' | 'short'

export interface Post {
  id: string // "<handle>/<num>", e.g. "alwayswincrypto/2450"
  handle: string
  num: number
  postedAt: string // ISO UTC, from the post's datetime attribute
  text: string
}

export interface ParsedCall {
  coin: string // Hyperliquid coin symbol, e.g. "ETH"
  side: Side
  leverage: number | null // as stated by the caller
  entry: number
  targets: number[] // ascending distance from entry
  stop: number | null // as stated by the caller
}

export interface Call extends ParsedCall {
  id: string // same as the post id
  handle: string
  postedAt: string
  firstSeenAt: string // when Caller ID first stored it
  dupOf: string | null // id of the earlier identical call from the same channel, if a repost
}

export interface Candle {
  t: number // open time, ms
  o: number
  h: number
  l: number
  c: number
}

export type OutcomeStatus =
  | 'pending' // not filled yet and the horizon has not passed
  | 'open' // filled, neither TP1 nor stop reached yet
  | 'tp1' // filled, TP1 reached before stop
  | 'stop' // filled, stop reached first
  | 'missed' // TP1 reached before the entry ever filled (the call described a finished move)
  | 'expired' // the candles cover the full horizon and the entry never filled
  | 'unlisted' // coin not on Hyperliquid

export interface Outcome {
  callId: string
  status: OutcomeStatus
  r: number | null // realised R multiple: +reward/risk at TP1, -1 at stop, null if not closed
  filledAt: number | null
  closedAt: number | null
  late: boolean // price already beyond entry (in the trade's direction) at post time
  liquidatedAtStated: boolean | null // following at the caller's stated leverage with no stop: liquidated before TP1? null if no leverage stated
}

export interface CallerRecord {
  handle: string
  calls: number // graded calls (excludes unlisted and dups)
  closed: number // tp1 + stop
  tp1Rate: number | null // tp1 / closed
  avgR: number | null // mean r over closed, after fees
  lateRate: number | null // late / calls
  missedRate: number | null // missed / calls
  liqAtStated: { n: number; of: number } // liquidated count over calls with stated leverage
}

export type EntryState = 'TAKEABLE' | 'CHASING' | 'MISSED'

export interface OrderPlan {
  riskPct: number // of account
  riskUsd: number
  size: number // in coin units
  notional: number
  leverage: number // integer, isolated
  liqPx: number
  stop: number
  stopSource: 'caller' | 'ours'
  tp1: number
}

export type OrderReject = { reject: string }

export interface CallCard {
  id: string
  handle: string
  coin: string
  side: Side
  statedLeverage: number | null
  entry: number
  stop: number
  stopSource: 'caller' | 'ours'
  targets: number[]
  postedAt: string
  mid: number | null
  entryState: EntryState
  distancePct: number // signed: + means price moved in the trade's favour past entry
  record: CallerRecord
  order: OrderPlan | OrderReject
  screen: 'ring' | 'voicemail'
  screenReason: string
}

export interface AnswerResult {
  status: 'filled' | 'resting' | 'error'
  oid?: number
  fillPx?: number
  error?: string
}

// Places the entry with its reduce-only stop and TP1 on the exchange. Implemented in trader.ts.
export interface Trader {
  placeBracket(card: CallCard, plan: OrderPlan): Promise<AnswerResult>
}
