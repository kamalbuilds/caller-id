// Telegram surface for Caller ID: renders the ringing card as plain text,
// turns Bot API updates into calls, and long-polls getUpdates to serve them.
import type { AnswerResult, CallCard } from './types.ts'

export interface InlineButton {
  text: string
  callback_data: string
}

export interface TelegramCard {
  text: string
  reply_markup: { inline_keyboard: InlineButton[][] }
}

export interface TelegramCall {
  method: string
  body: Record<string, unknown>
}

export interface BotDeps {
  subscribe(chatId: number): Promise<void> | void
  unsubscribe(chatId: number): Promise<void> | void
  answer(id: string, riskPct: number): Promise<AnswerResult>
  decline(id: string): Promise<void> | void
}

export interface BotUpdate {
  update_id: number
  message?: { chat: { id: number }; text?: string }
  callback_query?: {
    id: string
    data?: string
    message?: { message_id: number; chat: { id: number } }
  }
}

const WELCOME =
  'Caller ID is on. Calls that pass your screen ring here with the record and a sized order. Answer places it, Decline sends it to voicemail.'

// Compact number formatting, matching the lens: at most one decimal for
// prices >= 1000, two for smaller magnitudes, four for sub-1 prices.
const fmt = (n: number, dp = 2): string => {
  if (!Number.isFinite(n)) return '?'
  const a = Math.abs(n)
  const d = a >= 1000 ? 1 : a >= 1 ? dp : 4
  const p = 10 ** d
  return String(Math.round(n * p) / p)
}

const pct = (rate: number | null): string => (rate == null ? '--' : `${Math.round(rate * 100)}%`)

const handleOf = (id: string): string => {
  const cut = id.lastIndexOf('/')
  return cut > 0 ? id.slice(0, cut) : id
}

export function renderTelegramCard(card: CallCard, riskPct: number): TelegramCard {
  const lev = card.statedLeverage != null ? ` ${card.statedLeverage}x` : ''
  const lines = [`@${card.handle}`, `${card.side.toUpperCase()} ${card.coin}${lev}`]
  const ours = card.stopSource === 'ours' ? ' ours' : ''
  lines.push(`entry ${fmt(card.entry)}  stop ${fmt(card.stop)}${ours}`)
  lines.push(`TP ${card.targets.map(t => fmt(t)).join(' / ')}`)
  const r = card.record.avgR == null ? '--' : `${fmt(card.record.avgR, 1)}R`
  lines.push(`TP1 ${pct(card.record.tp1Rate)}  ${r} avg  ${card.record.calls} calls`)
  if (card.statedLeverage != null && card.record.liqAtStated.of > 0) {
    lines.push(`At ${card.statedLeverage}x: liquidated ${card.record.liqAtStated.n}/${card.record.liqAtStated.of}`)
  }
  lines.push(`${card.entryState} ${card.distancePct >= 0 ? '+' : ''}${fmt(card.distancePct)}%`)

  const buttons: InlineButton[] = []
  if ('reject' in card.order) {
    lines.push(card.order.reject)
    buttons.push({ text: 'Decline', callback_data: `d|${card.id}` })
  } else {
    const o = card.order
    lines.push(`risk ${fmt(riskPct)}%  ${fmt(o.size)} ${card.coin}  ${o.leverage}x  liq ${fmt(Math.round(o.liqPx))}`)
    buttons.push({ text: `Answer ${riskPct}%`, callback_data: `a|${card.id}|${riskPct}` })
    buttons.push({ text: 'Decline', callback_data: `d|${card.id}` })
  }

  return { text: lines.join('\n'), reply_markup: { inline_keyboard: [buttons] } }
}

function renderAnswerResult(id: string, result: AnswerResult): string {
  const head = `@${handleOf(id)}`
  if (result.status === 'error') {
    return ['NOT FILLED', head, result.error ?? 'Order failed', 'tap dismiss'].join('\n')
  }
  if (result.status === 'filled') {
    return ['FILLED', head, `fill ${fmt(result.fillPx ?? 0)}${result.oid != null ? `  oid ${result.oid}` : ''}`, 'tap dismiss'].join('\n')
  }
  return ['RESTING', head, `limit on book${result.oid != null ? `  oid ${result.oid}` : ''}`, 'tap dismiss'].join('\n')
}

function renderDeclined(id: string): string {
  return ['DECLINED', `@${handleOf(id)}`, 'tap dismiss'].join('\n')
}

export async function handleUpdate(update: BotUpdate, deps: BotDeps): Promise<TelegramCall[]> {
  if (update.message) {
    const chatId = update.message.chat.id
    if (update.message.text === '/start') {
      await deps.subscribe(chatId)
      return [{ method: 'sendMessage', body: { chat_id: chatId, text: WELCOME } }]
    }
    if (update.message.text === '/stop') {
      await deps.unsubscribe(chatId)
      return []
    }
    return []
  }

  const q = update.callback_query
  if (!q) return []
  const calls: TelegramCall[] = [{ method: 'answerCallbackQuery', body: { callback_query_id: q.id } }]
  const msg = q.message
  if (!msg) return calls

  const data = q.data ?? ''
  if (data.startsWith('a|')) {
    const [, id, riskRaw] = data.split('|')
    const riskPct = Number(riskRaw)
    if (!id || !Number.isFinite(riskPct)) return calls
    const result = await deps.answer(id, riskPct)
    calls.push({
      method: 'editMessageText',
      body: { chat_id: msg.chat.id, message_id: msg.message_id, text: renderAnswerResult(id, result) },
    })
    return calls
  }

  if (data.startsWith('d|')) {
    const id = data.slice(2)
    if (!id) return calls
    await deps.decline(id)
    calls.push({
      method: 'editMessageText',
      body: { chat_id: msg.chat.id, message_id: msg.message_id, text: renderDeclined(id) },
    })
    return calls
  }

  return calls
}

const API_ROOT = 'https://api.telegram.org'

async function callApi(token: string, method: string, body: Record<string, unknown>): Promise<unknown> {
  const res = await fetch(`${API_ROOT}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`telegram ${method} ${res.status}: ${text}`)
  return text.length > 0 ? JSON.parse(text) : null
}

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

// Long-poll getUpdates, serve every update through handleUpdate, and push each
// new ringing card once to every current subscriber. Runs until the process ends.
export async function startBot(opts: {
  token: string
  getRinging(): CallCard | null
  deps: BotDeps
  subscribers(): number[]
}): Promise<void> {
  const { token, getRinging, deps, subscribers } = opts
  const pushed = new Set<string>()
  let offset = 0

  for (;;) {
    let updates: BotUpdate[] = []
    try {
      const res = (await callApi(token, 'getUpdates', { offset, timeout: 30 })) as { result?: BotUpdate[] } | null
      updates = res?.result ?? []
    } catch (err) {
      console.error(`telegram getUpdates failed: ${err instanceof Error ? err.message : String(err)}`)
      await sleep(1000)
      continue
    }

    for (const update of updates) {
      offset = Math.max(offset, update.update_id + 1)
      let calls: TelegramCall[] = []
      try {
        calls = await handleUpdate(update, deps)
      } catch (err) {
        console.error(`telegram update ${update.update_id} failed: ${err instanceof Error ? err.message : String(err)}`)
        continue
      }
      for (const call of calls) {
        try {
          await callApi(token, call.method, call.body)
        } catch (err) {
          console.error(`telegram ${call.method} failed: ${err instanceof Error ? err.message : String(err)}`)
        }
      }
    }

    const card = getRinging()
    if (card && card.screen === 'ring' && !pushed.has(card.id)) {
      pushed.add(card.id)
      const riskPct = 'reject' in card.order ? 0 : card.order.riskPct
      const rendered = renderTelegramCard(card, riskPct)
      for (const chatId of subscribers()) {
        try {
          await callApi(token, 'sendMessage', {
            chat_id: chatId,
            text: rendered.text,
            reply_markup: rendered.reply_markup,
          })
        } catch (err) {
          console.error(`telegram sendMessage to ${chatId} failed: ${err instanceof Error ? err.message : String(err)}`)
        }
      }
    }
  }
}
