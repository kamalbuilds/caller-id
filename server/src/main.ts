// Caller ID server entrypoint: storage, channel polling, grading and the HTTP API.
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { openDb } from './db.ts'
import { createServer } from './api.ts'
import { defaultSettings } from './service.ts'
import { backfill, gradeAll, pollChannels } from './jobs.ts'
import { allMids, candles as hlCandles, meta as hlMeta } from './hl.ts'
import type { Trader } from './types.ts'

const dbPath = process.env.DB_PATH || 'data/callerid.db'
mkdirSync(dirname(dbPath), { recursive: true })
const db = openDb(dbPath)

const handles: string[] = []
try {
  const raw = JSON.parse(readFileSync(new URL('../channels.json', import.meta.url), 'utf8')) as {
    channels?: { handle?: string }[]
  }
  handles.push(
    ...(raw.channels ?? [])
      .map((c) => c.handle)
      .filter((h): h is string => typeof h === 'string' && h.length > 0),
  )
} catch {
  // no channels.json: start empty, the API still serves stored calls
}

const midsCache = { at: 0, value: {} as Record<string, number> }
const metaCache = { at: 0, value: [] as { coin: string; maxLeverage: number; szDecimals: number }[] }

const getMids = async (): Promise<Record<string, number>> => {
  const now = Date.now()
  if (now - midsCache.at < 2_000) return midsCache.value
  midsCache.value = await allMids()
  midsCache.at = now
  return midsCache.value
}

const getMeta = async (): Promise<{ coin: string; maxLeverage: number; szDecimals: number }[]> => {
  const now = Date.now()
  if (now - metaCache.at < 3_600_000) return metaCache.value
  metaCache.value = await hlMeta()
  metaCache.at = now
  return metaCache.value
}

const getCandles = (coin: string, startMs: number, endMs: number) => hlCandles(coin, startMs, endMs)

let trader: Trader | null = null
if (process.env.HL_AGENT_KEY && process.env.HL_ACCOUNT_ADDRESS) {
  const modulePath = './trader.ts'
  const mod = (await import(modulePath)) as {
    createHyperliquidTrader: (opts: {
      agentKey: string
      accountAddress: string
      testnet: boolean
    }) => Trader
  }
  trader = mod.createHyperliquidTrader({
    agentKey: process.env.HL_AGENT_KEY,
    accountAddress: process.env.HL_ACCOUNT_ADDRESS,
    testnet: process.env.HL_TESTNET !== '0',
  })
}

const server = createServer({
  db,
  getMids,
  getMeta,
  getCandles,
  trader,
  settings: defaultSettings,
  now: () => new Date(),
})

const port = Number(process.env.PORT || 8787)
server.listen(port, () => {
  console.log(`caller-id listening on ${port} channels=${handles.length} trader=${trader != null}`)
})

async function pollTick(): Promise<void> {
  const now = new Date()
  const result = await pollChannels(db, handles, now)
  console.log(`poll: channels=${handles.length} posts=${result.posts} newCalls=${result.newCalls}`)
}

async function gradeTick(): Promise<void> {
  const now = new Date()
  try {
    const result = await gradeAll(db, now, { meta: getMeta, candles: getCandles })
    console.log(`grade: graded=${result.graded}`)
  } catch (err) {
    console.error(`grade failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}

for (const handle of handles) {
  const result = await backfill(db, handle, 5)
  console.log(`backfill @${handle}: posts=${result.posts} newCalls=${result.newCalls}`)
}
await pollTick()
await gradeTick()

setInterval(() => void pollTick(), 60_000)
setInterval(() => void gradeTick(), 5 * 60_000)
