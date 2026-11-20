import { test } from 'node:test'
import assert from 'node:assert/strict'
import { interpretStatuses } from '../src/trader.ts'

test('entry filled and stop accepted -> filled, no flatten', () => {
  const r = interpretStatuses([{ filled: { oid: 1, avgPx: '3030.5', totalSz: '2' } }, 'waitingForTrigger', 'waitingForTrigger'])
  assert.deepEqual(r, { result: { status: 'filled', oid: 1, fillPx: 3030.5 }, flatten: null })
})

test('stop resting with an oid also counts as protected', () => {
  const r = interpretStatuses([{ filled: { oid: 1, avgPx: '3030.5', totalSz: '2' } }, { resting: { oid: 2 } }, { resting: { oid: 3 } }])
  assert.equal(r.flatten, null)
  assert.equal(r.result.status, 'filled')
})

test('entry filled but stop rejected -> flatten the filled size and report an error, never a naked fill', () => {
  const r = interpretStatuses([{ filled: { oid: 1, avgPx: '3030.5', totalSz: '1.9876' } }, { error: 'Invalid TP/SL price' }, 'waitingForTrigger'])
  assert.deepEqual(r.flatten, { size: '1.9876' })
  assert.equal(r.result.status, 'error')
  assert.match(String(r.result.error), /stop rejected/i)
})

test('entry not filled -> error, nothing to flatten', () => {
  const r = interpretStatuses([{ error: 'Order could not immediately match against any resting orders.' }])
  assert.equal(r.result.status, 'error')
  assert.equal(r.flatten, null)
})

test('missing stop status after a fill is treated as rejected', () => {
  const r = interpretStatuses([{ filled: { oid: 1, avgPx: '100', totalSz: '3' } }])
  assert.deepEqual(r.flatten, { size: '3' })
})
