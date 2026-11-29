import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { parsePosts } from '../src/tme.ts'
import { openDb } from '../src/db.ts'
import { ingestPosts } from '../src/ingest.ts'
import { defaultSettings } from '../src/service.ts'
import { createServer } from '../src/api.ts'
import { planOrder } from '../src/risk.ts'
import { readAccount } from '../src/account.ts'
import type { OrderPlan } from '../src/types.ts'

const eth = { riskPct: 1, openRiskPct: 0, capPct: 5, maxLev: 25, marginCapPct: 20, side: 'long' as const, entry: 3030, stop: 2980, stopSource: 'caller' as const, tp1: 3100 }

test('planOrder sizes to the account it is given', () => {
  const big = planOrder({ ...eth, accountUsd: 10_000 }) as OrderPlan
  const small = planOrder({ ...eth, accountUsd: 1_000 }) as OrderPlan
  assert.equal(big.riskUsd, 100)
  assert.equal(small.riskUsd, 10)
  assert.ok(Math.abs(small.size * 10 - big.size) < 1e-9)
  assert.equal(small.leverage, big.leverage)
})

test('planOrder refuses an order under the Hyperliquid 10 USD minimum instead of sending it', () => {
  const tiny = planOrder({ ...eth, accountUsd: 1 })
  assert.ok('reject' in tiny, 'a 1 USD account cannot place a 1% risk order')
  assert.match(tiny.reject, /\$10 minimum/)
  const enough = planOrder({ ...eth, accountUsd: 20 })
  assert.ok(!('reject' in enough), 'notional 12.12 USD clears the minimum')
})

test('readAccount resolves an API wallet address to the account that approved it and reads unified collateral', async () => {
  const calls: { type: string; user: string }[] = []
  const info = async (body: { type: string; user: string }) => {
    calls.push(body)
    if (body.type === 'userRole') return body.user === '0xagent' ? { role: 'agent', data: { user: '0xmaster' } } : { role: 'user' }
    if (body.type === 'userAbstraction') return 'unifiedAccount'
    if (body.type === 'spotClearinghouseState') return { balances: [{ coin: 'USDC', total: '250.5' }, { coin: 'HYPE', total: '3' }] }
    if (body.type === 'clearinghouseState') return { marginSummary: { accountValue: '0.0' } }
    throw new Error(`unexpected ${body.type}`)
  }
  const acct = await readAccount(info, '0xagent')
  assert.equal(acct.address, '0xmaster')
  assert.equal(acct.usd, 250.5)
  const reads = calls.filter(c => c.type !== 'userRole')
  assert.ok(reads.length > 0)
  assert.ok(reads.every(c => c.user === '0xmaster'), 'balance reads must use the account, not the API wallet')
})

test('readAccount uses the perp account value for a classic account', async () => {
  const info = async (body: { type: string; user: string }) => {
    if (body.type === 'userRole') return { role: 'user' }
    if (body.type === 'userAbstraction') return 'default'
    if (body.type === 'clearinghouseState') return { marginSummary: { accountValue: '812.4' } }
    if (body.type === 'spotClearinghouseState') return { balances: [{ coin: 'USDC', total: '50' }] }
    throw new Error(`unexpected ${body.type}`)
  }
  const acct = await readAccount(info, '0xabc')
  assert.equal(acct.address, '0xabc')
  assert.equal(acct.usd, 812.4)
})

const html = readFileSync(new URL('./fixtures/alwayswincrypto.html', import.meta.url), 'utf8')
const flat = (px: number) => Array.from({ length: 20 }, (_, i) => ({ t: i * 60_000, o: px, h: px + 10, l: px - 10, c: px }))

async function serve(getAccountUsd?: () => Promise<number>) {
  const db = openDb(':memory:')
  ingestPosts(db, parsePosts(html), new Date('2026-11-20T00:00:00Z'))
  const server = createServer({
    db, trader: null, getAccountUsd,
    settings: { ...defaultSettings, bar: { ...defaultSettings.bar, allowUnproven: true }, feedWindowMs: 10 * 365 * 864e5 },
    getMids: async () => ({ ETH: 3031, BTC: 91600 }),
    getMeta: async () => [{ coin: 'ETH', maxLeverage: 25, szDecimals: 4 }, { coin: 'BTC', maxLeverage: 40, szDecimals: 5 }],
    getCandles: async (coin: string) => flat(coin === 'ETH' ? 3031 : 91600),
    now: () => new Date('2026-11-20T00:00:00Z'),
  })
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r))
  return { server, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}` }
}
const id = encodeURIComponent('alwayswincrypto/2450')

test('api sizes cards to the connected exchange account and says where the size came from', async () => {
  const { server, base } = await serve(async () => 1_000)
  try {
    const card = await (await fetch(`${base}/api/calls/${id}`)).json()
    assert.equal(card.order.riskUsd, 10)
    const feed = await (await fetch(`${base}/api/feed`)).json()
    assert.deepEqual(feed.account, { usd: 1000, source: 'exchange' })
  } finally {
    server.close()
  }
})

test('api uses the 10,000 USD reference account when no exchange account is connected', async () => {
  const { server, base } = await serve()
  try {
    const card = await (await fetch(`${base}/api/calls/${id}`)).json()
    assert.equal(card.order.riskUsd, 100)
    const feed = await (await fetch(`${base}/api/feed`)).json()
    assert.deepEqual(feed.account, { usd: 10000, source: 'reference' })
  } finally {
    server.close()
  }
})
