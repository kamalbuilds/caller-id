# Caller ID

A trade call lands in a Telegram channel you follow, and your Even G2 lens rings with it. Before you answer you see who is calling, their record graded against real Hyperliquid candles, whether the entry is still takeable, and an order already sized to your risk with the stop attached. Tap to answer, double-tap to decline.

Heads Up: Even Realities Hackathon · Track 02 Crypto & DeFi (Hyperliquid) · Best Telegram integration.

## What it does

- **Reads the channels traders already follow.** 54 public signal channels today, read straight from Telegram's public web preview: no login, no API keys, no bot in the channel. 2,196 calls parsed from 5,168 posts on first start (`GET /api/stats`).
- **Grades every caller on price, not on their own recap.** Each call is stored the moment it is seen and replayed on Hyperliquid candles: TP1 hit rate, average R after fees, how often the call came after the move, and how often following it at the caller's stated leverage would have been liquidated.
- **Screens calls like a phone screens calls.** Only a takeable call from a caller above your bar rings the lens. Everything else goes to Voicemail, readable with one swipe.
- **Makes the answered call liquidation-proof by construction.** Leverage is an output of your risk budget, never the caller's "20x": size = risk / stop distance, isolated margin, liquidation at least twice the stop distance away, a 5% cap on total open risk. A property test checks this over 5,000 random calls.
- **Places the order as one bracket.** Answering sends an IOC entry with a reduce-only stop and TP1 to Hyperliquid testnet through an agent key that can trade but cannot withdraw. A fill whose stop the exchange rejects is closed at once and reported, never shown as a protected position.
- **Works without the glasses too.** The same card, with Answer and Decline buttons, arrives in a Telegram bot.

## On the lens

```
INCOMING  @alwayswincrypto
LONG ETH 20x  entry 3030  stop 2980
TP 3100 / 3190 / 3270 / 3370
TP1 42%  -0.3R avg  31 calls
At 20x: liquidated 6/24
TAKEABLE +0.03%
risk 1%  2 ETH  4x  liq 2363
tap answer  double decline
```

Tap answers, double-tap declines, swipe changes risk between 0.5%, 1% and 2%, swipe up opens Voicemail. The app keeps running with the phone locked in a pocket.

## Run it

Requires Node 24 (TypeScript runs natively; the database is the built-in `node:sqlite`).

```bash
# server: ingest, grade, API on :8787
cd server && npm install && npm start
# optional: HL_AGENT_KEY, HL_ACCOUNT_ADDRESS (Hyperliquid testnet API wallet), TELEGRAM_BOT_TOKEN in server/.env

# glasses app in the Even Hub simulator
cd app && npm install
VITE_API_URL=http://localhost:8787 npx vite --port 5173
npx evenhub-simulator http://localhost:5173
```

Tests: `cd server && node --test test/*.test.ts` and `cd app && node --test test/view.test.ts`.

## How it is built

| Part | File |
|---|---|
| Telegram public preview reader | `server/src/tme.ts` |
| Call parser, 9+ real channel formats | `server/src/parse.ts` |
| Store (first sight, reposts linked) | `server/src/db.ts`, `server/src/ingest.ts` |
| Replay grader and caller record | `server/src/grade.ts`, `server/src/hl.ts` |
| Risk sizing and liquidation-safe leverage | `server/src/risk.ts` |
| Entry check and call screening | `server/src/screen.ts`, `server/src/service.ts` |
| Hyperliquid bracket and trader | `server/src/order.ts`, `server/src/trader.ts` |
| HTTP API and background jobs | `server/src/api.ts`, `server/src/jobs.ts`, `server/src/main.ts` |
| Telegram bot | `server/src/bot.ts` |
| G2 app: views, gestures, SDK glue | `app/src/view.ts`, `app/src/state.ts`, `app/src/main.ts` |

## Work done before the build week

The rules ask what existed before Nov 23. Built between Nov 20 and Nov 22 and included here: the research in `docs/` and `gtm/`, the spikes in `spikes/`, and the first version of every module listed above.
