import { ExchangeClient, HttpTransport, InfoClient } from '@nktkas/hyperliquid'
import { privateKeyToAccount } from 'viem/accounts'
import type { AnswerResult, CallCard, Trader, OrderPlan } from './types.ts'
import { buildBracket, roundPx } from './order.ts'

type TraderOptions = { agentKey: unknown; accountAddress: string; testnet: boolean }
type Status = string | { filled: { oid: number; avgPx: string; totalSz: string } } | { resting: { oid: number } } | { error: string }

// Reads the exchange's per-order statuses for [entry, stop, tp]. A filled entry is only reported as
// filled when its stop is on the book; otherwise the caller must flatten the filled size at once.
export function interpretStatuses(statuses: Status[]): { result: AnswerResult; flatten: { size: string } | null } {
  const entry = statuses[0]
  if (entry === undefined || typeof entry === 'string') return { result: { status: 'error', error: `entry: ${entry ?? 'no status'}` }, flatten: null }
  if ('error' in entry) return { result: { status: 'error', error: entry.error }, flatten: null }
  if ('resting' in entry) return { result: { status: 'resting', oid: entry.resting.oid }, flatten: null }
  const stop = statuses[1]
  const stopOk = typeof stop === 'string' ? stop !== '' : stop !== undefined && 'resting' in stop
  if (!stopOk) {
    const why = stop === undefined ? 'no stop status' : typeof stop === 'string' ? stop : 'error' in stop ? stop.error : 'unexpected stop status'
    return { result: { status: 'error', oid: entry.filled.oid, error: `Stop rejected (${why}); position closed.` }, flatten: { size: entry.filled.totalSz } }
  }
  return { result: { status: 'filled', oid: entry.filled.oid, fillPx: Number(entry.filled.avgPx) }, flatten: null }
}

// The agent (API) wallet signs for the account that approved it: no vault address. accountAddress is
// only the account the agent trades for, kept for queries.
export function createHyperliquidTrader({ agentKey, testnet }: TraderOptions): Trader {
  const transport = new HttpTransport({ isTestnet: testnet })
  const info = new InfoClient({ transport })
  const exchange = new ExchangeClient({ transport, wallet: privateKeyToAccount(agentKey as `0x${string}`) })

  return {
    async placeBracket(card: CallCard, plan: OrderPlan): Promise<AnswerResult> {
      try {
        const meta = await info.meta()
        const asset = meta.universe.findIndex(x => x.name === card.coin)
        if (asset < 0) return { status: 'error', error: `${card.coin} is not listed on Hyperliquid` }
        const market = meta.universe[asset]
        const bracket = buildBracket({ asset, side: card.side, entry: card.entry, plan, szDecimals: market.szDecimals, slippage: 0.005 })
        if ('reject' in bracket) return { status: 'error', error: bracket.reject }
        await exchange.updateLeverage(bracket.leverage)
        const res = await exchange.order({ orders: bracket.orders, grouping: bracket.grouping })
        const { result, flatten } = interpretStatuses(res.response.data.statuses as Status[])
        if (flatten) {
          // Close the unprotected fill: reduce-only IOC on the opposite side, 5% through the market.
          const mids = await info.allMids()
          const mid = Number(mids[card.coin])
          const closeBuy = card.side === 'short'
          const px = roundPx(mid * (closeBuy ? 1.05 : 0.95), market.szDecimals, closeBuy ? 'up' : 'down')
          await exchange.order({ orders: [{ a: asset, b: closeBuy, p: px, s: flatten.size, r: true, t: { limit: { tif: 'Ioc' } } }], grouping: 'na' })
        }
        return result
      } catch (error) {
        return { status: 'error', error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

export function createHyperliquidClients({ agentKey, testnet }: TraderOptions) {
  const transport = new HttpTransport({ isTestnet: testnet })
  return { info: new InfoClient({ transport }), exchange: new ExchangeClient({ transport, wallet: privateKeyToAccount(agentKey as `0x${string}`) }) }
}
