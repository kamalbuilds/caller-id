# Caller ID

A trade call lands in a Telegram channel you follow, and your Even G2 lens rings with it. You see who is calling and their record, graded against real Hyperliquid candles, plus an order already sized to your risk with the stop attached. Tap to answer, double-tap to decline.

Heads Up: Even Realities Hackathon, Track 02 Crypto & DeFi (Hyperliquid), Best Telegram integration.

## How it works

1. Reads calls from Telegram channels: public channels through the web preview with no login, private channels through your own Telegram session.
2. Parses each call (coin, side, entry, stop, targets) and stores it the moment it is seen, so later edits and deletions become part of the record.
3. Replays every past call of that caller on Hyperliquid candles and keeps a record: calls, TP1 hit rate, average R after fees, late-call rate.
4. Rings the lens with the call, the record and an order sized to your risk. Tap places a Hyperliquid testnet order with a reduce-only stop through an agent key that can trade but cannot withdraw.

## Work done before the build week (Nov 20 to 22, 2026)

Per the rules, this is everything that existed before Nov 23:

- `docs/`, `gtm/`: research, demand evidence and design.
- `spikes/sim`: the official Even Hub minimal template, changed to render one sample card and log a tap, to learn the simulator automation API.
- `spikes/tme`: a 20-line parser for one public channel's web preview.
- `spikes/hl`: a probe of Hyperliquid candle history depth and testnet markets.

Product code starts Nov 23.
