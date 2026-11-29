import { test } from 'node:test'
import assert from 'node:assert/strict'
import { info } from '../src/hl.ts'

const withFetch = async (responses: Response[], run: () => Promise<void>): Promise<number> => {
  const real = globalThis.fetch
  let calls = 0
  globalThis.fetch = (async () => responses[Math.min(calls++, responses.length - 1)].clone()) as typeof fetch
  try {
    await run()
  } finally {
    globalThis.fetch = real
  }
  return calls
}

test('info retries a 429 and returns the later success', async () => {
  const calls = await withFetch(
    [new Response('null', { status: 429 }), new Response('null', { status: 429 }), Response.json({ ok: 1 })],
    async () => assert.deepEqual(await info({ type: 'meta' }, 1), { ok: 1 }),
  )
  assert.equal(calls, 3)
})

test('info gives up on a 429 that never clears', async () => {
  const calls = await withFetch([new Response('null', { status: 429 })], async () => {
    await assert.rejects(info({ type: 'meta' }, 1), /HL info 429/)
  })
  assert.equal(calls, 6)
})

test('info does not retry a non-429 error', async () => {
  const calls = await withFetch([new Response('bad', { status: 422 })], async () => {
    await assert.rejects(info({ type: 'meta' }, 1), /HL info 422/)
  })
  assert.equal(calls, 1)
})
