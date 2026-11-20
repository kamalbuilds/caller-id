import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderTelegramCard, handleUpdate } from '../src/bot.ts'
import type { CallCard } from '../src/types.ts'

const card: CallCard = {
  id: 'alwayswincrypto/2450', handle: 'alwayswincrypto', coin: 'ETH', side: 'long', statedLeverage: 20,
  entry: 3030, stop: 2980, stopSource: 'caller', targets: [3100, 3190], postedAt: '2026-11-20T00:00:00Z',
  mid: 3031, entryState: 'TAKEABLE', distancePct: 0.03,
  record: { handle: 'alwayswincrypto', calls: 31, closed: 24, tp1Rate: 0.42, avgR: -0.3, lateRate: 0.2, missedRate: 0.1, liqAtStated: { n: 6, of: 24 } },
  order: { riskPct: 1, riskUsd: 100, size: 2, notional: 6060, leverage: 4, liqPx: 2363.4, stop: 2980, stopSource: 'caller', tp1: 3100 },
  screen: 'ring', screenReason: 'Takeable call from a caller above your bar.',
}

test('telegram card carries the same facts as the lens and two buttons within the 64-byte callback limit', () => {
  const m = renderTelegramCard(card, 1)
  for (const n of ['@alwayswincrypto', 'LONG ETH', '3030', '2980', '42%', '-0.3R', '6/24', 'TAKEABLE', '4x']) assert.ok(m.text.includes(n), `missing ${n}`)
  const buttons = m.reply_markup.inline_keyboard.flat()
  assert.deepEqual(buttons.map(b => b.text), ['Answer 1%', 'Decline'])
  for (const b of buttons) assert.ok(Buffer.byteLength(b.callback_data) <= 64)
})

test('a rejected order offers Decline only and says why', () => {
  const m = renderTelegramCard({ ...card, order: { reject: 'Stop too tight for a safe leverage.' } }, 1)
  assert.match(m.text, /too tight/)
  assert.deepEqual(m.reply_markup.inline_keyboard.flat().map(b => b.text), ['Decline'])
})

const deps = () => {
  const log: string[] = []
  return {
    log,
    subscribe: async (chatId: number) => { log.push(`sub ${chatId}`) },
    unsubscribe: async (chatId: number) => { log.push(`unsub ${chatId}`) },
    answer: async (id: string, riskPct: number) => { log.push(`answer ${id} ${riskPct}`); return { status: 'filled' as const, oid: 9, fillPx: 3030.5 } },
    decline: async (id: string) => { log.push(`decline ${id}`) },
  }
}

test('/start subscribes the chat and replies; /stop unsubscribes', async () => {
  const d = deps()
  const calls = await handleUpdate({ update_id: 1, message: { chat: { id: 42 }, text: '/start' } }, d)
  assert.deepEqual(d.log, ['sub 42'])
  assert.equal(calls[0].method, 'sendMessage')
  assert.equal(calls[0].body.chat_id, 42)
  await handleUpdate({ update_id: 2, message: { chat: { id: 42 }, text: '/stop' } }, d)
  assert.deepEqual(d.log, ['sub 42', 'unsub 42'])
})

test('Answer button places the order through the same API path and edits the message with the real fill', async () => {
  const d = deps()
  const data = renderTelegramCard(card, 1).reply_markup.inline_keyboard.flat()[0].callback_data
  const calls = await handleUpdate({ update_id: 3, callback_query: { id: 'q1', data, message: { message_id: 7, chat: { id: 42 } } } }, d)
  assert.deepEqual(d.log, ['answer alwayswincrypto/2450 1'])
  assert.ok(calls.some(c => c.method === 'answerCallbackQuery' && c.body.callback_query_id === 'q1'))
  const edit = calls.find(c => c.method === 'editMessageText')
  assert.ok(edit)
  assert.match(String(edit.body.text), /3030\.5/)
})

test('Decline button declines and an unknown callback is acknowledged without side effects', async () => {
  const d = deps()
  const data = renderTelegramCard(card, 1).reply_markup.inline_keyboard.flat()[1].callback_data
  await handleUpdate({ update_id: 4, callback_query: { id: 'q2', data, message: { message_id: 8, chat: { id: 42 } } } }, d)
  assert.deepEqual(d.log, ['decline alwayswincrypto/2450'])
  const d2 = deps()
  const calls = await handleUpdate({ update_id: 5, callback_query: { id: 'q3', data: 'zz|nope', message: { message_id: 9, chat: { id: 42 } } } }, d2)
  assert.deepEqual(d2.log, [])
  assert.ok(calls.some(c => c.method === 'answerCallbackQuery'))
})
