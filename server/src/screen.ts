// Entry freshness and the ring/voicemail screen for Caller ID call cards.
import type { CallerRecord, EntryState, OrderPlan, OrderReject, Side } from './types.ts'

export function entryState(side: Side, entry: number, stop: number, tp1: number, mid: number): EntryState {
  if (side === 'long') {
    if (mid <= stop || mid >= entry + 0.5 * (tp1 - entry)) return 'MISSED'
    if (mid <= entry * 1.002) return 'TAKEABLE'
    return 'CHASING'
  }
  if (mid >= stop || mid <= entry - 0.5 * (entry - tp1)) return 'MISSED'
  if (mid >= entry * 0.998) return 'TAKEABLE'
  return 'CHASING'
}

export interface ScreenBar {
  minAvgR: number
  minClosed: number
  allowUnproven: boolean
}

export interface ScreenInput {
  record: CallerRecord
  entryState: EntryState
  order: OrderPlan | OrderReject
  bar: ScreenBar
}

export function screenCall({ record, entryState: state, order, bar }: ScreenInput): { screen: 'ring' | 'voicemail'; reason: string } {
  if (state === 'MISSED') return { screen: 'voicemail', reason: 'The move is already past the halfway point to TP1 or through the stop.' }
  if (state === 'CHASING') return { screen: 'voicemail', reason: 'Price has run past entry; taking it here means chasing.' }
  if ('reject' in order) return { screen: 'voicemail', reason: `No safe order fits this call: ${order.reject}` }
  if (record.closed < bar.minClosed) {
    if (bar.allowUnproven) return { screen: 'ring', reason: `Only ${record.closed} closed calls, but unproven callers are allowed.` }
    return { screen: 'voicemail', reason: `Caller has only ${record.closed} closed calls, below the ${bar.minClosed} needed to prove a record.` }
  }
  const avgR = record.avgR ?? Number.NEGATIVE_INFINITY
  if (avgR < bar.minAvgR) {
    return { screen: 'voicemail', reason: `Caller's average R of ${record.avgR} is below the ${bar.minAvgR} bar.` }
  }
  return { screen: 'ring', reason: `Takeable entry from a proven caller: ${record.closed} closed calls at ${record.avgR} average R.` }
}
