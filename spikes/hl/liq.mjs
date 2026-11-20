const post = b => fetch('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json())
const meta = await post({ type: 'meta' })
const eth = meta.universe.find(u => u.name === 'ETH')
const mm = 1 / (2 * eth.maxLeverage)            // HL maintenance margin = half of initial margin at max leverage
const liqDist = lev => 1 / lev - mm              // isolated long: fraction of entry the price can fall before liquidation (ignores fees/funding)
const entry = 3030, stop = 2980, stopDist = (entry - stop) / entry
console.log('ETH maxLeverage', eth.maxLeverage, 'mm', mm.toFixed(4))
for (const lev of [5, 10, 20, 25]) console.log(`lev ${lev}x  liq ${(liqDist(lev) * 100).toFixed(2)}% below entry  stop ${(stopDist * 100).toFixed(2)}%  stop-before-liq ${liqDist(lev) > stopDist}`)
const maxSafeLev = Math.floor(1 / (2 * stopDist + mm))  // invariant: liq at least 2x the stop distance away
console.log('max leverage with liq >= 2x stop distance:', maxSafeLev)
