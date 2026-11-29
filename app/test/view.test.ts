import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderIncoming, renderAnswered, renderVoicemail, renderWaiting, MAX_LINES, MAX_CHARS } from '../src/view.ts'
import { initial, reduce } from '../src/state.ts'
import type { CallCard } from '../../server/src/types.ts'

const card: CallCard = {
  id: 'alwayswincrypto/2450', handle: 'alwayswincrypto', coin: 'ETH', side: 'long', statedLeverage: 20,
  entry: 3030, stop: 2980, stopSource: 'caller', targets: [3100, 3190, 3270, 3370], postedAt: '2026-11-20T00:00:00Z',
  mid: 3031, entryState: 'TAKEABLE', distancePct: 0.03,
  record: { handle: 'alwayswincrypto', calls: 31, closed: 24, tp1Rate: 0.42, avgR: -0.3, lateRate: 0.2, missedRate: 0.1, liqAtStated: { n: 6, of: 24 } },
  order: { riskPct: 1, riskUsd: 100, size: 2, notional: 6060, leverage: 4, liqPx: 2363.4, stop: 2980, stopSource: 'caller', tp1: 3100 },
  screen: 'ring', screenReason: 'Takeable call from a caller above your bar.',
}

test('lens limits match the measured 576x288 display (spike: 9 lines of 44 chars fit)', () => {
  assert.ok(MAX_LINES <= 10)
  assert.ok(MAX_CHARS <= 48)
})

const fits = (s: string) => {
  const lines = s.split('\n')
  assert.ok(lines.length <= MAX_LINES, `${lines.length} lines`)
  for (const l of lines) assert.ok(l.length <= MAX_CHARS, `too wide: "${l}"`)
}

test('incoming card names the caller, the trade, the record, the liquidation replay, the order and the gestures', () => {
  const s = renderIncoming(card, 1)
  fits(s)
  for (const needle of ['INCOMING', '@alwayswincrypto', 'LONG ETH', '3030', '2980', '42%', '-0.3R', '6/24', 'risk 1%', '2 ETH', 'TAKEABLE']) assert.ok(s.includes(needle), `missing ${needle}\n${s}`)
  assert.match(s, /tap.*answer/i)
  assert.match(s, /double.*decline/i)
})

test('incoming card marks our stop and shows a rejected order honestly', () => {
  const ours = renderIncoming({ ...card, stopSource: 'ours' }, 1)
  assert.match(ours, /stop.*ours/i)
  const rej = renderIncoming({ ...card, order: { reject: 'Stop too tight for a safe leverage (max 3x).' } }, 1)
  fits(rej)
  assert.match(rej, /too tight/i)
  assert.doesNotMatch(rej, /tap.*answer/i)
})

test('answered, voicemail and waiting screens fit the lens', () => {
  fits(renderAnswered(card, { status: 'filled', oid: 1, fillPx: 3030.5 }))
  assert.match(renderAnswered(card, { status: 'filled', oid: 1, fillPx: 3030.5 }), /3030\.5/)
  assert.match(renderAnswered(card, { status: 'error', error: 'Insufficient margin' }), /Insufficient margin/)
  const vm = renderVoicemail(Array.from({ length: 12 }, (_, i) => ({ ...card, id: `a/${i}`, screen: 'voicemail' as const, screenReason: 'Caller below your bar.' })))
  fits(vm)
  fits(renderWaiting({ channels: 20, lastCallAgo: '4m', voicemail: 3 }))
})

test('gestures: tap answers, double tap declines, swipes change risk between 0.5, 1 and 2 percent', () => {
  let s = reduce(initial, { type: 'feed', ringing: card, voicemail: [] })
  assert.equal(s.screen, 'incoming')
  assert.equal(s.riskPct, 1)
  s = reduce(s, { type: 'swipe', dir: 'up' })
  assert.equal(s.riskPct, 2)
  s = reduce(s, { type: 'swipe', dir: 'up' })
  assert.equal(s.riskPct, 2)
  s = reduce(s, { type: 'swipe', dir: 'down' })
  s = reduce(s, { type: 'swipe', dir: 'down' })
  assert.equal(s.riskPct, 0.5)
  const answering = reduce(s, { type: 'tap' })
  assert.equal(answering.screen, 'answering')
  assert.deepEqual(answering.effect, { type: 'answer', callId: card.id, riskPct: 0.5 })
  const declined = reduce(s, { type: 'double' })
  assert.equal(declined.screen, 'waiting')
  assert.deepEqual(declined.effect, { type: 'decline', callId: card.id })
  const done = reduce(answering, { type: 'answered', result: { status: 'filled', oid: 1, fillPx: 3030.5 } })
  assert.equal(done.screen, 'answered')
})

test('gestures: a rejected order cannot be answered; double tap on waiting asks to exit', () => {
  const rej = reduce(initial, { type: 'feed', ringing: { ...card, order: { reject: 'cap' } }, voicemail: [] })
  assert.equal(reduce(rej, { type: 'tap' }).effect, null)
  assert.deepEqual(reduce(initial, { type: 'double' }).effect, { type: 'exit' })
})

test('a declined call does not ring again on the next feed poll', () => {
  let s = reduce(initial, { type: 'feed', ringing: card, voicemail: [] })
  s = reduce(s, { type: 'double' })
  s = reduce(s, { type: 'feed', ringing: card, voicemail: [] })
  assert.equal(s.screen, 'waiting')
})

test('voicemail lines carry a short reason code, never a sentence cut mid-word', async () => {
  const { shortReason } = await import('../src/view.ts')
  const rec = (closed: number, avgR: number | null) => ({ ...card.record, closed, avgR })
  assert.equal(shortReason({ ...card, order: { reject: 'ONG is not listed on Hyperliquid' }, entryState: 'MISSED' }), 'not on HL')
  assert.equal(shortReason({ ...card, entryState: 'MISSED' }), 'missed')
  assert.equal(shortReason({ ...card, entryState: 'CHASING' }), 'chasing')
  assert.equal(shortReason({ ...card, order: { reject: 'open risk 4.5% + 1% would exceed the 5% account risk cap' } }), 'risk cap')
  assert.equal(shortReason({ ...card, record: rec(2, 1) }), 'unproven')
  assert.equal(shortReason({ ...card, screen: 'voicemail', record: rec(10, -0.2) }), 'below bar')
  assert.equal(shortReason(card), 'ringing')
  const vm = renderVoicemail([{ ...card, entryState: 'MISSED', screen: 'voicemail', screenReason: 'The move is already past the halfway point to TP1 or through the stop.' }])
  assert.ok(vm.includes('missed'))
  assert.ok(!vm.includes('The move'))
})

test('sub-1 prices keep a real liquidation price and ratios stay short', () => {
  const sui: CallCard = {
    ...card, coin: 'SUI', side: 'short', statedLeverage: null, entry: 0.6514, stop: 0.6561, targets: [0.6491, 0.6467],
    distancePct: 0.0015,
    record: { ...card.record, tp1Rate: 1, avgR: 0.38461, liqAtStated: { n: 0, of: 0 } },
    order: { riskPct: 1, riskUsd: 100, size: 21276.6, notional: 13859, leverage: 7, liqPx: 0.7397, stop: 0.6561, stopSource: 'caller', tp1: 0.6491 },
  }
  const s = renderIncoming(sui, 1)
  fits(s)
  assert.ok(s.includes('liq 0.7397'), s)
  assert.ok(s.includes('0.4R avg'), s)
  assert.ok(s.includes('TAKEABLE +0.00%'), s)
  assert.ok(s.includes('21277 SUI'), s)
})
