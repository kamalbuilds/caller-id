import { ExchangeClient, HttpTransport, InfoClient } from '@nktkas/hyperliquid'
import type { AnswerResult, CallCard, Trader, OrderPlan } from './types.ts'
import { buildBracket } from './order.ts'

type TraderOptions = { agentKey: unknown; accountAddress: string; testnet: boolean }

export function createHyperliquidTrader({ agentKey, accountAddress, testnet }: TraderOptions): Trader {
  const transport = new HttpTransport({ isTestnet: testnet })
  const info = new InfoClient({ transport })
  const exchange = new ExchangeClient({ transport, wallet: agentKey as never, defaultVaultAddress: accountAddress as `0x${string}` })

  return {
    async placeBracket(card: CallCard, plan: OrderPlan): Promise<AnswerResult> {
      try {
        const meta = await info.meta()
        const asset = meta.universe.findIndex(x => x.name === card.coin)
        if (asset < 0) return { status: 'error', error: `asset ${card.coin} is not listed on Hyperliquid` }
        const market = meta.universe[asset]
        const bracket = buildBracket({ asset, side: card.side, entry: card.entry, plan, szDecimals: market.szDecimals, slippage: 0.005 })
        if ('reject' in bracket) return { status: 'error', error: bracket.reject }
        await exchange.updateLeverage(bracket.leverage)
        const result = await exchange.order({ orders: bracket.orders, grouping: bracket.grouping })
        const status = result.response.data.statuses[0]
        if (typeof status === 'string') return { status: 'error', error: status }
        if ('filled' in status) return { status: 'filled', oid: status.filled.oid, fillPx: Number(status.filled.avgPx) }
        if ('resting' in status) return { status: 'resting', oid: status.resting.oid }
        return { status: 'error', error: status.error }
      } catch (error) {
        return { status: 'error', error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

export function createHyperliquidClients({ agentKey, accountAddress, testnet }: TraderOptions) {
  const transport = new HttpTransport({ isTestnet: testnet })
  return {
    info: new InfoClient({ transport }),
    exchange: new ExchangeClient({ transport, wallet: agentKey as never, defaultVaultAddress: accountAddress as `0x${string}` }),
  }
}
