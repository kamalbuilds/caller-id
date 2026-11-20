import { createHyperliquidClients, createHyperliquidTrader } from '../src/trader.ts'
import type { CallCard, OrderPlan } from '../src/types.ts'

const agentKey = process.env.HL_AGENT_KEY
const accountAddress = process.env.HL_ACCOUNT_ADDRESS
if (!agentKey || !accountAddress) {
  console.error('HL_AGENT_KEY / HL_ACCOUNT_ADDRESS not set')
  process.exit(1)
}

const clients = createHyperliquidClients({ agentKey, accountAddress, testnet: true })
const meta = await clients.info.meta()
const ethIndex = meta.universe.findIndex(x => x.name === 'ETH')
if (ethIndex < 0) throw new Error('ETH is not listed on Hyperliquid testnet')
const eth = meta.universe[ethIndex]
const mids = await clients.info.allMids()
const entry = Number(mids.ETH)
const size = 10 ** -eth.szDecimals
const plan: OrderPlan = { riskPct: 0, riskUsd: 0, size, notional: size * entry, leverage: 2, liqPx: entry * 0.5, stop: entry * 0.99, stopSource: 'ours', tp1: entry * 1.01 }
const card = { coin: 'ETH', side: 'long', entry } as CallCard
const result = await createHyperliquidTrader({ agentKey, accountAddress, testnet: true }).placeBracket(card, plan)
console.log(result)
if (result.status === 'resting' && result.oid !== undefined) {
  await clients.exchange.cancel({ cancels: [{ a: ethIndex, o: result.oid }] })
  console.log({ cancelled: result.oid })
}
