import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { parsePosts } from '../src/tme.ts'
import { openDb } from '../src/db.ts'
import { ingestPosts } from '../src/ingest.ts'
import { defaultSettings } from '../src/service.ts'
import { createServer } from '../src/api.ts'

const html = readFileSync(new URL('./fixtures/alwayswincrypto.html', import.meta.url), 'utf8')

test('GET /try serves a self-contained page that reads the feed and can answer or decline', async () => {
  const db = openDb(':memory:')
  ingestPosts(db, parsePosts(html), new Date('2026-11-20T00:00:00Z'))
  const server = createServer({
    db, trader: null, settings: defaultSettings,
    getMids: async () => ({ ETH: 3031 }),
    getMeta: async () => [{ coin: 'ETH', maxLeverage: 25, szDecimals: 4 }],
    getCandles: async () => [],
    now: () => new Date('2026-11-20T00:00:00Z'),
  })
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  try {
    const res = await fetch(`${base}/try`)
    assert.equal(res.status, 200)
    assert.match(res.headers.get('content-type') ?? '', /text\/html/)
    const page = await res.text()
    assert.ok(page.length > 1500, 'page is not a stub')
    for (const needle of ['/api/feed', '/answer', '/decline', 'INCOMING', 'VOICEMAIL', 'riskPct']) {
      assert.ok(page.includes(needle), `page must reference ${needle}`)
    }
    assert.doesNotMatch(page, /<script[^>]+src=|<link[^>]+href=["']http/i, 'no external scripts or stylesheets')
    assert.equal((await fetch(`${base}/nope`)).status, 404)
  } finally {
    server.close()
  }
})
