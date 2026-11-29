# Caller ID

A trade call posted in a public Telegram channel rings on Even Realities G2 glasses like an incoming phone call. Before answering, the wearer sees who is calling, that caller's record graded on real Hyperliquid candles, whether the entry is still takeable, and an order already sized to the wearer's risk with the stop attached. Tap answers with a Hyperliquid testnet bracket order, double tap declines, and every call that does not clear the bar drops into Voicemail.

The lens card below was copied from `GET /api/feed` on this machine, rendered by `app/src/view.ts` at the default 1% risk:

```
INCOMING  @cryptoconnectionpublic
LONG ETH  entry 1656.4  stop 1608
TP 1716.8 / 1777.3
TP1 55%  0.2R avg  65 calls
TAKEABLE -1.40%
risk 1%  2.07 ETH  2x  liq 861.31
tap answer  double decline
```

The card fits the measured 576 by 288 lens in at most nine lines of 44 characters. `app/src/view.ts` enforces both limits, so a long handle or a wide target list is cut rather than allowed to overflow the display.

## What it does

- **Reads the channels traders already follow, with no bot and no login.** 54 public signal channels are configured in `server/channels.json`; `GET /api/stats` reports 5,471 posts read and 2,290 calls parsed. The reader fetches the public `t.me/s/<handle>` preview page and pulls each post's handle, number, timestamp and text out of the HTML.
- **Grades every caller on price, not on their own recap.** 1,388 calls are graded today. Each call is replayed on Hyperliquid candles from the moment it was posted: TP1 before stop is a win in R, stop first is -1R, fees are charged on both sides, a call whose entry never filled is `missed` or `expired`, and a caller who states leverage is also tracked as liquidated or not at that leverage.
- **Screens calls the way a phone screens calls.** The ring requires a takeable entry, an order that fits the account, at least 5 closed calls and an average of 0R or better. Everything else goes to Voicemail with the reason it was refused, readable with one swipe.
- **Sizes the order to the wearer, then derives leverage from it.** Risk is 0.5%, 1% or 2% of the connected account's collateral. Size is risk divided by stop distance. Leverage is chosen so liquidation sits at least twice the stop distance away, and the total open risk across answered calls is capped at 5%. At the 10,000 USD reference account, 1% risk is 100 USD.
- **Places the answer as one bracket.** Answering sends an IOC entry with a reduce-only stop and TP1 to Hyperliquid testnet through an agent wallet that can trade but cannot withdraw. If the exchange accepts the fill and rejects the stop, the filled size is closed at once and the result reports the error instead of claiming a protected position.
- **Works without the glasses.** The same card, with Answer and Decline buttons, runs in the browser twin at `GET /try`.

## How it decides

**Entry state.** For a long, the entry is `TAKEABLE` while price is at or below entry plus 0.2%, `CHASING` once price has run past that, and `MISSED` once price is through the stop or past the halfway point to TP1. A short mirrors the same tests at entry minus 0.2% and the halfway point to TP1.

**Caller record.** Only closed calls count toward the bar: TP1 hits and stops. `avgR` is the mean realised R after fees, with `feeRate` 0.00045 per side charged as `2 * feeRate * entry / stopDistance` R. The record also reports late calls (price already beyond entry at post time), missed calls, and the liquidation count at the caller's stated leverage.

**Screening.** `bar.minClosed` is 5 and `bar.minAvgR` is 0. A card rings only when the entry state is `TAKEABLE`, an order plan exists, the caller has at least 5 closed calls and an average result of at least 0R. Unproven callers are refused by default.

**Sizing.** `size = accountUsd * riskPct / 100 / stopDistance`. Notional under the Hyperliquid 10 USD minimum is refused. Margin is capped at 20% of the account, so `leverage = ceil(notional / (accountUsd * 0.2))`. When a call arrives without a stop, the stop is set at 1.5 average true ranges from entry using the latest 14 candles in the card's fetch window.

**Liquidation distance.** The safe maximum is `floor(1 / (2 * stopDistance / entry + 1 / (2 * maxLeverage)))`, so the liquidation offset `1 / leverage - 1 / (2 * maxLeverage)` always leaves at least twice the stop distance. A required leverage above that maximum is refused, never clamped.

**Open risk.** Answered and resting orders sum their risk percentages, and a new answer that would take the book above 5% is refused with 409.

## Run it

Requires Node 24. TypeScript runs natively and storage is the built-in `node:sqlite`.

Glasses app in the Even Hub simulator:

```bash
cd server && npm install && npm start
cd app && npm install
VITE_API_URL=http://localhost:8787 npx vite --port 5173
npx evenhub-simulator http://localhost:5173
```

Browser twin, the same lens and controls in a page:

```bash
cd server && npm install && npm start
open http://localhost:8787/try
```

Order placement needs `HL_AGENT_KEY` and `HL_ACCOUNT_ADDRESS` in `server/.env`. Without them the API still serves cards, and answering returns 503.

Tests: `cd server && node --test 'test/**/*.test.ts'` and `cd app && node --test test/view.test.ts`.

## How it is built

| Part | File |
|---|---|
| Telegram public preview reader | `server/src/tme.ts` |
| Call parser across real channel formats | `server/src/parse.ts` |
| First-sight store and repost linking | `server/src/db.ts`, `server/src/ingest.ts` |
| Replay grader and caller record | `server/src/grade.ts`, `server/src/hl.ts` |
| Entry check and call screening | `server/src/screen.ts`, `server/src/service.ts` |
| Risk sizing and liquidation-safe leverage | `server/src/risk.ts` |
| Hyperliquid bracket and agent trader | `server/src/order.ts`, `server/src/trader.ts` |
| Account collateral read | `server/src/account.ts` |
| HTTP API, jobs and entrypoint | `server/src/api.ts`, `server/src/jobs.ts`, `server/src/main.ts` |
| Browser twin | `server/src/try.ts` |
| G2 views, gestures and SDK glue | `app/src/view.ts`, `app/src/state.ts`, `app/src/main.ts` |

## What existed before the build week

The Telegram channel research in `research/`, the Even Hub SDK spike in `spikes/sim/`, the Hyperliquid liquidation probe in `spikes/hl/` and the testnet account setup all ran between 20 and 22 November and are in this repository. The product code, the grading pipeline, the lens app and the browser twin were written during the build week.

## Links

- Demo film, 2 minutes 30 seconds: https://www.youtube.com/watch?v=rygCKafClDE
- Mirror of the same film: https://files.catbox.moe/ctr0hg.mp4
- Browser twin: run the server, then open `/try` on port 8787.
- Repository: https://github.com/kamalbuilds/caller-id
- Pipeline end to end: `docs/HOW-IT-WORKS.md`
- Every HTTP route: `docs/API.md`
