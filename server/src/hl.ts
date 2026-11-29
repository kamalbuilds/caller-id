// Hyperliquid info API client. No dependencies: global fetch only.
import type { Candle } from './types.ts'

const DAY = 86_400_000
const INTERVAL_MS: Record<'1m' | '15m' | '1h', number> = {
  '1m': 60_000,
  '15m': 900_000,
  '1h': 3_600_000,
}
const MAX_BARS_PER_REQUEST = 5000

// Finest candle interval Hyperliquid still serves for a start time of this age.
export function pickInterval(startMs: number, nowMs: number): '1m' | '15m' | '1h' {
  const age = nowMs - startMs
  if (age <= 3 * DAY) return '1m'
  if (age <= 50 * DAY) return '15m'
  return '1h'
}

export async function info(
  body: object,
  backoffMs = 2_000,
  url = process.env.HL_INFO_URL || 'https://api.hyperliquid.xyz/info',
): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) return res.json()
    if (res.status !== 429 || attempt >= 5) throw new Error(`HL info ${res.status}: ${await res.text()}`)
    await new Promise((r) => setTimeout(r, backoffMs * 2 ** attempt))
  }
}

export async function meta(): Promise<{ coin: string; maxLeverage: number; szDecimals: number }[]> {
  const m = await info({ type: 'meta' })
  return m.universe.map((u: { name: string; maxLeverage: number; szDecimals: number }) => ({
    coin: u.name,
    maxLeverage: u.maxLeverage,
    szDecimals: u.szDecimals,
  }))
}

export async function allMids(): Promise<Record<string, number>> {
  const raw: Record<string, string> = await info({ type: 'allMids' })
  const out: Record<string, number> = {}
  for (const [coin, px] of Object.entries(raw)) out[coin] = Number(px)
  return out
}

interface RawCandle { t: number; o: string; h: string; l: string; c: string }

// candleSnapshot over [startMs, endMs], chunked to at most 5000 bars per request.
export async function candles(coin: string, startMs: number, endMs: number): Promise<Candle[]> {
  const interval = pickInterval(startMs, Date.now())
  const step = INTERVAL_MS[interval]
  const span = MAX_BARS_PER_REQUEST * step
  const out: Candle[] = []
  const seen = new Set<number>()
  let cursor = startMs
  while (cursor <= endMs) {
    const end = Math.min(endMs, cursor + span - 1)
    const raw: RawCandle[] = await info({
      type: 'candleSnapshot',
      req: { coin, interval, startTime: cursor, endTime: end },
    })
    for (const b of raw) {
      const t = Number(b.t)
      if (t < startMs || t > endMs || seen.has(t)) continue
      seen.add(t)
      out.push({ t, o: Number(b.o), h: Number(b.h), l: Number(b.l), c: Number(b.c) })
    }
    const next = raw.length > 0 ? Number(raw[raw.length - 1].t) + step : end + 1
    if (next <= cursor) break // no forward progress; stop rather than loop forever
    cursor = next
  }
  out.sort((a, b) => a.t - b.t)
  return out
}
