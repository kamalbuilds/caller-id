import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parsePosts } from '../src/tme.ts'
import { openDb } from '../src/db.ts'
import { ingestPosts } from '../src/ingest.ts'
import { gradeAll } from '../src/jobs.ts'
import type { Candle } from '../src/types.ts'

const html = readFileSync(new URL('./fixtures/alwayswincrypto.html', import.meta.url), 'utf8')

test('gradeAll writes one outcome per non-duplicate call, marks unlisted coins, and is idempotent', async () => {
  const db = openDb(':memory:')
  ingestPosts(db, parsePosts(html), new Date('2026-11-20T00:00:00Z'))
  const requested: string[] = []
  const deps = {
    meta: async () => [{ coin: 'ETH', maxLeverage: 25, szDecimals: 4 }], // BTC deliberately absent -> unlisted
    candles: async (coin: string, start: number, end: number): Promise<Candle[]> => {
      requested.push(coin)
      const out: Candle[] = []
      for (let t = start; t <= Math.min(end, start + 3 * 864e5); t += 3600_000) out.push({ t, o: 3000, h: 3200, l: 2900, c: 3000 })
      return out
    },
  }
  const now = new Date('2026-11-20T00:00:00Z')
  const first = await gradeAll(db, now, deps)
  const rows = db.prepare('select status from outcomes').all() as { status: string }[]
  assert.ok(rows.length >= 5, `rows ${rows.length}`)
  assert.ok(rows.some(r => r.status === 'unlisted'), 'BTC calls must be unlisted')
  assert.ok(rows.some(r => r.status === 'stop' || r.status === 'tp1'), 'ETH calls must resolve on these bars')
  assert.ok(!requested.includes('BTC'), 'never fetch candles for unlisted coins')
  const dupRow = db.prepare("select count(*) as n from outcomes where call_id = 'alwayswincrypto/2454'").get() as { n: number }
  assert.equal(dupRow.n, 0, 'reposts are not graded twice')
  const second = await gradeAll(db, now, deps)
  assert.equal(second.graded, 0, 'closed outcomes are final')
  assert.ok(first.graded >= 5)
})
