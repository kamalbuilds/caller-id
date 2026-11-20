import type { OrderPlan, Side } from './types.ts'

export type WireOrder = {
  a: number
  b: boolean
  p: string
  s: string
  r: boolean
  t: { limit: { tif: 'Ioc' } } | { trigger: { isMarket: true; triggerPx: string; tpsl: 'sl' | 'tp' } }
}

function fixed(value: number, decimals: number): string {
  return value.toFixed(decimals).replace(/(?:\.0+|(?<=\.[0-9]*?)0+)$/, '').replace(/\.$/, '') || '0'
}

function decimalsForPrice(px: number, szDecimals: number): number {
  const exponent = Math.floor(Math.log10(Math.abs(px)))
  return Math.max(0, Math.min(6 - szDecimals, 5 - exponent - 1))
}

export function roundPx(px: number, szDecimals: number, dir: 'up' | 'down'): string {
  if (!Number.isFinite(px) || px <= 0) throw new RangeError('price must be positive and finite')
  const decimals = decimalsForPrice(px, szDecimals)
  const factor = 10 ** decimals
  const scaled = px * factor
  const rounded = dir === 'down' ? Math.floor(scaled + Number.EPSILON * scaled) : Math.ceil(scaled - Number.EPSILON * scaled)
  return fixed(rounded / factor, decimals)
}

export function roundSz(sz: number, szDecimals: number): string {
  if (!Number.isFinite(sz) || sz < 0) throw new RangeError('size must be finite and non-negative')
  const factor = 10 ** szDecimals
  return fixed(Math.floor(sz * factor + Number.EPSILON * sz * factor) / factor, szDecimals)
}

function triggerDir(side: Side, kind: 'sl' | 'tp'): 'up' | 'down' {
  if (side === 'long') return kind === 'sl' ? 'down' : 'up'
  return kind === 'sl' ? 'up' : 'down'
}

export function buildBracket(input: {
  asset: number
  side: Side
  entry: number
  plan: OrderPlan
  szDecimals: number
  slippage: number
}): { grouping: 'normalTpsl'; orders: WireOrder[]; leverage: { asset: number; isCross: false; leverage: number } } | { reject: string } {
  const size = roundSz(input.plan.size, input.szDecimals)
  if (size === '0') return { reject: 'size rounds to zero at the market size precision' }
  const buy = input.side === 'long'
  const entryPx = input.entry * (buy ? 1 + input.slippage : 1 - input.slippage)
  const entry = roundPx(entryPx, input.szDecimals, buy ? 'down' : 'up')
  const stop = roundPx(input.plan.stop, input.szDecimals, triggerDir(input.side, 'sl'))
  const tp = roundPx(input.plan.tp1, input.szDecimals, triggerDir(input.side, 'tp'))
  return {
    grouping: 'normalTpsl',
    orders: [
      { a: input.asset, b: buy, p: entry, s: size, r: false, t: { limit: { tif: 'Ioc' } } },
      { a: input.asset, b: !buy, p: stop, s: size, r: true, t: { trigger: { isMarket: true, triggerPx: stop, tpsl: 'sl' } } },
      { a: input.asset, b: !buy, p: tp, s: size, r: true, t: { trigger: { isMarket: true, triggerPx: tp, tpsl: 'tp' } } },
    ],
    leverage: { asset: input.asset, isCross: false, leverage: input.plan.leverage },
  }
}
