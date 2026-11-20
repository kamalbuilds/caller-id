const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json())
const now = Date.now()
for (const interval of ['1m', '15m', '1h']) {
  const c = await post('https://api.hyperliquid.xyz/info', { type: 'candleSnapshot', req: { coin: 'ETH', interval, startTime: now - 400 * 864e5, endTime: now } })
  console.log(interval, 'bars', c.length, 'from', new Date(c[0].t).toISOString().slice(0, 10), 'last close', c.at(-1).c)
}
const meta = await post('https://api.hyperliquid-testnet.xyz/info', { type: 'meta' })
const mids = await post('https://api.hyperliquid-testnet.xyz/info', { type: 'allMids' })
console.log('testnet perps', meta.universe.length, 'ETH', mids.ETH, 'BTC', mids.BTC, 'SOL', mids.SOL)
