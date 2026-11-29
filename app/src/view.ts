// Pure lens renderers. Every screen fits the measured 576x288 display:
// at most MAX_LINES lines of at most MAX_CHARS characters each.
import type { CallCard } from '../../server/src/types.ts'

export const MAX_LINES = 9
export const MAX_CHARS = 44

export interface AnswerResult {
  status: 'filled' | 'resting' | 'error'
  oid?: number
  fillPx?: number
  error?: string
}

export interface WaitingInfo {
  channels: number
  lastCallAgo: string
  voicemail: number
}

// Compact number formatting: no thousands separators, at most one decimal
// for prices >= 1000, two for smaller magnitudes, four for sub-1 prices.
const fmt = (n: number, dp = 2): string => {
  if (!Number.isFinite(n)) return '?'
  const a = Math.abs(n)
  const d = a >= 1000 ? 1 : a >= 1 ? dp : 4
  const p = 10 ** d
  return String(Math.round(n * p) / p)
}

const pct = (rate: number | null): string => (rate == null ? '--' : `${Math.round(rate * 100)}%`)

// Greedy word wrap; words longer than the lens are hard-split.
const wrap = (text: string): string[] => {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(w => w.length > 0)) {
    if (line.length === 0) line = word
    else if (line.length + 1 + word.length <= MAX_CHARS) line += ` ${word}`
    else {
      lines.push(line)
      line = word
    }
    while (line.length > MAX_CHARS) {
      lines.push(line.slice(0, MAX_CHARS))
      line = line.slice(MAX_CHARS)
    }
  }
  if (line.length > 0) lines.push(line)
  return lines
}

// Hard guarantee on the lens limits, whatever the data throws at us.
const fit = (lines: string[]): string =>
  lines.map(l => (l.length > MAX_CHARS ? l.slice(0, MAX_CHARS) : l)).slice(0, MAX_LINES).join('\n')

const tradeLine = (card: CallCard): string => {
  const lev = card.statedLeverage != null ? ` ${card.statedLeverage}x` : ''
  const ours = card.stopSource === 'ours' ? ' ours' : ''
  return `${card.side.toUpperCase()} ${card.coin}${lev}  entry ${fmt(card.entry)}  stop ${fmt(card.stop)}${ours}`
}

const tpLine = (card: CallCard): string => {
  let targets = card.targets.slice(0, 4)
  let line = `TP ${targets.map(t => fmt(t)).join(' / ')}`
  while (line.length > MAX_CHARS && targets.length > 1) {
    targets = targets.slice(0, -1)
    line = `TP ${targets.map(t => fmt(t)).join(' / ')}`
  }
  return line
}

const recordLine = (card: CallCard): string => {
  const r = card.record.avgR == null ? '--' : `${card.record.avgR.toFixed(1)}R`
  return `TP1 ${pct(card.record.tp1Rate)}  ${r} avg  ${card.record.calls} calls`
}

const entryLine = (card: CallCard): string =>
  `${card.entryState} ${card.distancePct >= 0 ? '+' : ''}${card.distancePct.toFixed(2)}%`

const orderLine = (card: CallCard, riskPct: number): string | null => {
  if ('reject' in card.order) return null
  const o = card.order
  return `risk ${fmt(riskPct)}%  ${o.size >= 1000 ? Math.round(o.size) : fmt(o.size)} ${card.coin}  ${o.leverage}x  liq ${fmt(o.liqPx)}`
}

export const shortReason = (card: CallCard): string => {
  if ('reject' in card.order && /not listed/i.test(card.order.reject)) return 'not on HL'
  if (card.entryState === 'MISSED') return 'missed'
  if (card.entryState === 'CHASING') return 'chasing'
  if ('reject' in card.order) return 'risk cap'
  if (card.record.closed < 5) return 'unproven'
  return card.screen === 'voicemail' ? 'below bar' : 'ringing'
}

export const renderIncoming = (card: CallCard, riskPct: number): string => {
  const lines = [`INCOMING  @${card.handle}`, tradeLine(card), tpLine(card), recordLine(card)]
  if (card.statedLeverage != null && card.record.liqAtStated.of > 0) {
    lines.push(`At ${card.statedLeverage}x: liquidated ${card.record.liqAtStated.n}/${card.record.liqAtStated.of}`)
  }
  lines.push(entryLine(card))
  const order = orderLine(card, riskPct)
  if (order == null && 'reject' in card.order) {
    lines.push(...wrap(card.order.reject).slice(0, 2))
    lines.push('double decline')
  } else if (order != null) {
    lines.push(order)
    lines.push('tap answer  double decline')
  }
  return fit(lines)
}

export const renderAnswered = (card: CallCard, result: AnswerResult): string => {
  const head = `${card.side.toUpperCase()} ${card.coin}  @${card.handle}`
  const oid = result.oid != null ? `  oid ${result.oid}` : ''
  if (result.status === 'error') {
    return fit(['NOT FILLED', head, ...wrap(result.error ?? 'Order failed').slice(0, 2), 'tap dismiss'])
  }
  if (result.status === 'filled') {
    const px = result.fillPx != null ? fmt(result.fillPx) : fmt(card.entry)
    const lines = ['FILLED', head, `fill ${px}${oid}`]
    if (!('reject' in card.order)) {
      lines.push(`stop ${fmt(card.order.stop)}  TP1 ${fmt(card.order.tp1)}  ${card.order.leverage}x`)
    }
    lines.push('tap dismiss')
    return fit(lines)
  }
  return fit(['RESTING', head, `entry ${fmt(card.entry)}${oid}`, 'limit on book', 'tap dismiss'])
}

export const renderVoicemail = (cards: CallCard[]): string => {
  const newest = [...cards].sort((a, b) => b.postedAt.localeCompare(a.postedAt))
  const lines = [`VOICEMAIL  ${newest.length}`]
  for (const c of newest.slice(0, MAX_LINES - 1)) {
    const reason = shortReason(c)
    const suffix = ` ${c.side === 'long' ? 'L' : 'S'} ${c.coin} ${reason}`
    const handle = c.handle.slice(0, Math.max(0, MAX_CHARS - suffix.length - 1))
    lines.push(`@${handle}${suffix}`)
  }
  if (newest.length === 0) lines.push('none')
  return fit(lines)
}

export const renderWaiting = (info: WaitingInfo): string =>
  fit([
    'CALLER ID',
    `watching ${info.channels} channels`,
    info.lastCallAgo.length > 0 ? `last call ${info.lastCallAgo} ago` : 'no calls yet',
    `voicemail ${info.voicemail}`,
    '',
    'swipe up voicemail',
    'double exit',
  ])
