import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parsePosts } from '../src/tme.ts'
import { parseCall } from '../src/parse.ts'
import { openDb } from '../src/db.ts'
import { ingestPosts, listCalls } from '../src/ingest.ts'

const html = readFileSync(new URL('./fixtures/alwayswincrypto.html', import.meta.url), 'utf8')

test('parsePosts reads every post of a t.me/s page', () => {
  const posts = parsePosts(html)
  assert.ok(posts.length >= 20, `got ${posts.length}`)
  for (const p of posts) {
    assert.match(p.id, /^alwayswincrypto\/\d+$/)
    assert.equal(p.id, `${p.handle}/${p.num}`)
    assert.ok(!Number.isNaN(Date.parse(p.postedAt)), p.postedAt)
    assert.equal(typeof p.text, 'string')
  }
  assert.ok(!posts.some(p => /&#39;|&amp;|<br/.test(p.text)), 'entities and tags must be decoded')
})

test('parseCall extracts a full long call exactly', () => {
  const p = parsePosts(html).find(x => x.id === 'alwayswincrypto/2450')
  assert.ok(p)
  assert.deepEqual(parseCall(p.text), { coin: 'ETH', side: 'long', leverage: 20, entry: 3030, targets: [3100, 3190, 3270, 3370], stop: 2980 })
})

test('parseCall extracts a short call', () => {
  const p = parsePosts(html).find(x => x.id === 'alwayswincrypto/2459')
  assert.ok(p)
  assert.deepEqual(parseCall(p.text), { coin: 'ETH', side: 'short', leverage: 20, entry: 3065, targets: [2965, 2910, 2880], stop: 3100 })
})

test('parseCall rejects results, promos and chatter', () => {
  assert.equal(parseCall('#BTC/USDT Take-Profit target 1 ✅ | Profit: 4.1696% 📈 | Period: 1 hr 50 min ⏰'), null)
  assert.equal(parseCall('💰 Price for VIP Membership 💰 | 1 Month - 💵99$'), null)
  assert.equal(parseCall('BTC looking strong today, might go up'), null)
})

test('parseCall handles a call without stop or leverage, and entry zones', () => {
  assert.deepEqual(parseCall('SOL/USDT SHORT | Entry 72.5 | Target 1 70 | Target 2 68'), { coin: 'SOL', side: 'short', leverage: null, entry: 72.5, targets: [70, 68], stop: null })
  // zone "Entries 100 - 104": entry is the zone midpoint
  const z = parseCall('#LINK/USDT LONG | Leverage 10x | Entries 100 - 104 | Target 1 110 | SL 95')
  assert.ok(z)
  assert.equal(z.entry, 102)
  assert.equal(z.leverage, 10)
})

test('ingest stores calls once, keeps first sight, links reposts', () => {
  const db = openDb(':memory:')
  const posts = parsePosts(html)
  const first = ingestPosts(db, posts, new Date('2026-11-20T00:00:00Z'))
  assert.ok(first.newCalls >= 6, `newCalls ${first.newCalls}`)
  const again = ingestPosts(db, posts, new Date('2026-11-21T00:00:00Z'))
  assert.equal(again.newCalls, 0)
  const calls = listCalls(db, 'alwayswincrypto')
  const c2450 = calls.find(c => c.id === 'alwayswincrypto/2450')
  assert.ok(c2450)
  assert.equal(c2450.firstSeenAt, '2026-11-20T00:00:00.000Z')
  assert.equal(c2450.dupOf, null)
  const c2454 = calls.find(c => c.id === 'alwayswincrypto/2454')
  assert.ok(c2454, 'repost is stored')
  assert.equal(c2454.dupOf, 'alwayswincrypto/2450')
})
