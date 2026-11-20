import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCall } from '../src/parse.ts'

// Real posts from public channels tracked by Litmusignals, scanned 2026-11-20. Each one failed the first parser.
const cases: [string, string, object][] = [
  ['AbCryptoworld02/2307', '🟢$ETH/USDT My Long Trade | Setup | | Entry - 1787 | Leverage 100X | Target - 1835 | SL - 1757',
    { coin: 'ETH', side: 'long', leverage: 100, entry: 1787, targets: [1835], stop: 1757 }],
  ['AbCryptoworld02/2305', '🟢$XRP/USDT My Long Trade | Setup | | Entry - 0.621 | Leverage 100X | Target - 0.750 | SL - .530',
    { coin: 'XRP', side: 'long', leverage: 100, entry: 0.621, targets: [0.75], stop: 0.53 }],
  ['ADRIAN_TRADINGS01/3895', '⚡️$MMT/USDT⚡️ | | LONG | Leverage: 25X | | Entry: 0.258 - 0.25 | | Target: | | 1)0.267 | 2)0.285 | 3)0.31 | | Stoploss: 0.222',
    { coin: 'MMT', side: 'long', leverage: 25, entry: 0.254, targets: [0.267, 0.285, 0.31], stop: 0.222 }],
  ['alphatrader_zone/4744', '⚡️$ONE/USDT⚡️ SHORT Leverage: 25X Entry: 0.00136 - 0.001405 Target: 1)0.00132 2)0.00124 3)0.00108 Stoploss: 0.00155',
    { coin: 'ONE', side: 'short', leverage: 25, entry: 0.0013825, targets: [0.00132, 0.00124, 0.00108], stop: 0.00155 }],
  ['AltcoinMoefree1/25387', '$BARD/USDT–LONG–10X - 30X | | 𝐄𝐧𝐭𝐫𝐲 𝐙𝐨𝐧𝐞: | 0.102, 0.100 | | 𝐓𝐚𝐤𝐞 𝐏𝐫𝐨𝐟𝐢𝐭: | TP1 0.104 | TP2 0.110 | TP3 0.120 | | 𝐒𝐭𝐨𝐩 𝐋𝐨𝐬𝐬: - 0.0950',
    { coin: 'BARD', side: 'long', leverage: 10, entry: 0.101, targets: [0.104, 0.11, 0.12], stop: 0.095 }],
  ['AltcoinMoefree1/25390', '$AKE/USDT | | SHORT | | LEVERAGE: 25x | | ENTRY PRICE: 0.0088 | 2nd ENTRY: 0.00915 | | TAKE-PROFITS | 0.0084- 0.0078- 0.0070 | | | STOP LOSS: 0.0102',
    { coin: 'AKE', side: 'short', leverage: 25, entry: 0.0088, targets: [0.0084, 0.0078, 0.007], stop: 0.0102 }],
  ['AltcoinMoefree1/25409', '$INJ/USDT | | Short | Buy: 6.366 | | Target: 6.32144 - 6.27051 - 6.20685 - 6.12409 - 6.03497 | | StopLoss: 6.68430 | | Leverage: 20x',
    { coin: 'INJ', side: 'short', leverage: 20, entry: 6.366, targets: [6.32144, 6.27051, 6.20685, 6.12409, 6.03497], stop: 6.6843 }],
  ['altFINsignalfeed/955', '💥 Futures (Free Signal) 🔴 SHORT #ZIL/USDT Entry zone : 0.0012596 - 0.0012230 Take Profits : 0.0012168 0.0011799 0.0011430 0.0011062 0.0010693 Stop loss :0.00130861 Leverage : 20x',
    { coin: 'ZIL', side: 'short', leverage: 20, entry: 0.0012413, targets: [0.0012168, 0.0011799, 0.001143, 0.0011062, 0.0010693], stop: 0.00130861 }],
]

for (const [id, text, want] of cases) {
  test(`parses ${id}`, () => {
    const got = parseCall(text) as Record<string, unknown> | null
    assert.ok(got, 'returned null')
    const w = want as Record<string, unknown>
    for (const k of ['coin', 'side', 'leverage', 'stop']) assert.deepEqual(got[k], w[k], k)
    assert.ok(Math.abs((got.entry as number) - (w.entry as number)) < 1e-9, `entry ${got.entry}`)
    assert.deepEqual((got.targets as number[]).map(n => +n.toPrecision(8)), (w.targets as number[]).map(n => +n.toPrecision(8)))
  })
}

test('a stated leverage range uses the low end (safer, and the card shows it)', () => {
  assert.equal((parseCall('$BARD/USDT–LONG–10X - 30X Entry: 0.1 TP1 0.11 SL 0.09') as { leverage: number }).leverage, 10)
})
