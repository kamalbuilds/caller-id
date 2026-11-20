// Parse Cornix-style and common free-text trading calls into a ParsedCall.
import type { ParsedCall, Side } from './types.ts'

const NUMBER = String.raw`[-+]?(?:\d[\d,]*(?:\.\d+)?|\.\d+)`
const POSITIVE_NUMBER = String.raw`(?:\d[\d,]*(?:\.\d+)?|\.\d+)`

function normalizeText(text: string): string {
  return text.normalize('NFKC').replace(/[–—]/g, '-').replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim()
}

function parseNum(s: string): number | null {
  const n = Number(s.replace(/,/g, ''))
  return Number.isFinite(n) ? n : null
}

function isResultPost(text: string): boolean {
  const profit = /\bprofit\s*:/i.test(text) && !/\btake[-\s]profit\s*:/i.test(text)
  return profit || /\bperiod\s*:/i.test(text)
}

function extractCoin(text: string): string | null {
  const pair = text.match(/[$#]?([A-Za-z][A-Za-z0-9]{1,9})\s*\/\s*USDT\b/i)
  if (pair) return pair[1].toUpperCase()
  const fused = text.match(/\b([A-Za-z][A-Za-z0-9]{1,9})USDT\b/i)
  if (fused) return fused[1].toUpperCase()
  const dollar = text.match(/\$([A-Za-z][A-Za-z0-9]{1,9})\b/)
  if (dollar) return dollar[1].toUpperCase()
  return null
}

function extractSide(text: string): Side | null {
  const directional = text.match(/\b(LONG|SHORT)\b/i)
  const m = directional ?? text.match(/\b(BUY|SELL)\b/i)
  if (!m) return null
  const w = m[1].toUpperCase()
  return w === 'LONG' || w === 'BUY' ? 'long' : 'short'
}

function extractLeverage(text: string): number | null {
  const m = text.match(new RegExp(`\\b(${POSITIVE_NUMBER})\\s*x\\b`, 'i'))
  return m ? parseNum(m[1]) : null
}

function firstNumbersAfter(text: string, start: number): number[] {
  const tail = text.slice(start)
  const re = new RegExp(`^\\s*:?\\s*-?\\s*(${NUMBER})(?:(?:\\s*,\\s*|\\s+-\\s+)(${NUMBER}))?`)
  const m = tail.match(re)
  if (!m) return []
  return [m[1], m[2]].filter((x): x is string => Boolean(x)).map(parseNum).filter((n): n is number => n != null)
}

function extractEntry(text: string): number | null {
  const labels = /\b(entry(?:\s+(?:zone|price))?|entries)\b/gi
  let m: RegExpExecArray | null
  while ((m = labels.exec(text)) !== null) {
    const before = text.slice(Math.max(0, m.index - 12), m.index)
    if (/(?:\d+(?:st|nd|rd|th)|second)\s*$/i.test(before)) continue
    const values = firstNumbersAfter(text, m.index + m[0].length)
    if (values.length === 1) return values[0]
    if (values.length > 1) return (values[0] + values[1]) / 2
  }
  if (/\b(?:long|short)\b/i.test(text)) {
    const buy = /\bbuy\b\s*:?/i.exec(text)
    if (buy) return firstNumbersAfter(text, buy.index + buy[0].length)[0] ?? null
  }
  return null
}

function fieldEnd(text: string, start: number): number {
  const fields = /\b(?:entry(?:\s+(?:zone|price))?|entries|leverage|stop(?:\s+loss)?|stoploss|sl|take[-\s]?profits?|targets?|tp\s*\d+)\b/gi
  fields.lastIndex = start
  const m = fields.exec(text)
  return m ? m.index : text.length
}

function numbersIn(segment: string): number[] {
  const out: number[] = []
  const re = new RegExp(NUMBER, 'g')
  let m: RegExpExecArray | null
  while ((m = re.exec(segment)) !== null) {
    if (segment[m.index + m[0].length] === ')') continue
    const n = parseNum(m[0])
    if (n != null) out.push(n)
  }
  return out
}

function extractTargets(text: string): number[] {
  const numbered: number[] = []
  const tp = /\btp\s*\d+\s*:?\s*/gi
  let m: RegExpExecArray | null
  while ((m = tp.exec(text)) !== null) {
    const n = firstNumbersAfter(text, m.index + m[0].length)[0]
    if (n != null) numbered.push(n)
  }
  if (numbered.length) return numbered

  const out: number[] = []
  const labels = /\btargets?\b(?:\s*\d+)?\s*(?::|-)?/gi
  while ((m = labels.exec(text)) !== null) {
    out.push(...numbersIn(text.slice(m.index + m[0].length, fieldEnd(text, m.index + m[0].length))))
  }
  if (out.length) return out

  const profits = /\btake[-\s]?profits?\b\s*(?::|-)?/gi
  while ((m = profits.exec(text)) !== null) {
    out.push(...numbersIn(text.slice(m.index + m[0].length, fieldEnd(text, m.index + m[0].length))))
  }
  return out
}

function extractStop(text: string): number | null {
  const m = new RegExp(`\\b(?:stop\\s*loss|stoploss|stop|sl)\\b\\s*:?[ \\t-]*(${NUMBER})`, 'i').exec(text)
  return m ? parseNum(m[1]) : null
}

export function parseCall(rawText: string): ParsedCall | null {
  if (!rawText) return null
  const text = normalizeText(rawText)
  if (isResultPost(text)) return null
  const coin = extractCoin(text)
  const side = extractSide(text)
  const entry = extractEntry(text)
  const targets = extractTargets(text)
  if (!coin || !side || entry == null || targets.length === 0) return null
  return { coin, side, leverage: extractLeverage(text), entry, targets, stop: extractStop(text) }
}
