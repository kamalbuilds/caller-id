// Parse Cornix-style and common free-text trading calls into a ParsedCall.
import type { ParsedCall, Side } from './types.ts'

function parseNum(s: string): number | null {
  const n = parseFloat(s.replace(/,/g, ''))
  return Number.isFinite(n) ? n : null
}

// Result / update posts describe a finished move, not a new call.
function isResultPost(text: string): boolean {
  return /take[-\s]?profit/i.test(text) || /profit\s*:/i.test(text) || /period\s*:/i.test(text)
}

function extractCoin(text: string): string | null {
  const pair = text.match(/([A-Za-z][A-Za-z0-9]{1,9})\s*\/\s*USDT/i)
  if (pair) return pair[1].toUpperCase()
  const dollar = text.match(/\$([A-Za-z][A-Za-z0-9]{1,9})/)
  if (dollar) return dollar[1].toUpperCase()
  const fused = text.match(/([A-Za-z][A-Za-z0-9]{1,9})USDT/)
  if (fused) return fused[1].toUpperCase()
  return null
}

function extractSide(text: string): Side | null {
  const m = text.match(/\b(LONG|SHORT|BUY|SELL)\b/i)
  if (!m) return null
  const w = m[1].toUpperCase()
  return w === 'LONG' || w === 'BUY' ? 'long' : 'short'
}

function extractLeverage(text: string): number | null {
  const m = text.match(/\b(\d+(?:\.\d+)?)\s*x\b/i)
  return m ? parseNum(m[1]) : null
}

// Entry / Entries / Entry zone; a range "a - b" resolves to its midpoint.
function extractEntry(text: string): number | null {
  const m = text.match(/(?:entry\s*zone|entries|entry)\s*:?\s*(\d[\d.,]*(?:\s*-\s*\d[\d.,]*)?)/i)
  if (!m) return null
  const parts = m[1].split('-').map(parseNum).filter((n): n is number => n != null)
  if (parts.length === 0) return null
  if (parts.length === 1) return parts[0]
  return (parts[0] + parts[parts.length - 1]) / 2
}

// "Target N x" / "TPN x" individually, or a "Targets: a - b - c" list. Order is
// preserved (Target 1 first), which is ascending distance from entry.
function extractTargets(text: string): number[] {
  const out: number[] = []
  const re = /(?:target|tp)\s*\d+\s*[:\s]\s*(\d[\d.,]*)/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    const n = parseNum(m[1])
    if (n != null) out.push(n)
  }
  if (out.length > 0) return out
  const list = text.match(/targets\s*:?\s*(\d[\d.,]*(?:\s*-\s*\d[\d.,]*)+)/i)
  if (list) {
    for (const part of list[1].split('-')) {
      const n = parseNum(part)
      if (n != null) out.push(n)
    }
  }
  return out
}

function extractStop(text: string): number | null {
  const m = text.match(/\b(?:stop\s*loss|stoploss|stop|sl)\s*:?\s*(\d[\d.,]*)/i)
  return m ? parseNum(m[1]) : null
}

export function parseCall(text: string): ParsedCall | null {
  if (!text || isResultPost(text)) return null
  const coin = extractCoin(text)
  const side = extractSide(text)
  const entry = extractEntry(text)
  const targets = extractTargets(text)
  if (!coin || !side || entry == null || targets.length === 0) return null
  return {
    coin,
    side,
    leverage: extractLeverage(text),
    entry,
    targets,
    stop: extractStop(text),
  }
}
