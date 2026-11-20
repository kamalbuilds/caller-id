# caller-id: design

What the user sees and does, screen by screen, and the visual system it uses.

## The core loop

Call posted in a channel -> lens rings (INCOMING CALL, caller handle) -> caller record line -> your sized order line -> tap answer / double-tap decline / ring scroll risk -> answered card with fill price and stop -> live PnL line until stop or TP.

## Screens

- Incoming: caller handle, side, coin, entry, stop, targets; record (calls, TP1 %, avg R after fees, late %); entry check (price now vs entry: TAKEABLE / CHASING +x% / MISSED, since ChainRated found 49% of replayed calls hit target before entry); your order (risk %, size). Spike: spikes/sim/before.png.
- Answered: fill price, size, stop on book, live PnL in R.
- Declined: one line, then back to waiting.
- Waiting: last call time per channel, open positions count.
- Report card (morning): yesterday's answered vs declined calls, graded.

## States (empty, loading, error, success)

- Empty: "No calls yet. Watching 20 channels." plus the most recent call, replayed against the live price.
- Loading: card shows the call immediately; grade line reads "grading" until the replay returns.
- Error: order rejected -> card shows the exchange reason in one line, nothing retried silently.
- Success: fill price from the exchange response, not the requested price.

## Visual system

576 x 288 monochrome green, firmware font (proportional, measured with @evenrealities/pretext). One card per screen, 9 lines max, the call reads like a phone ringing: header line is the caller, last line is the two gestures.

## Liquidation-proof by construction

A stop alone does not stop liquidations: at the caller's 20x on ETH (Hyperliquid max 25x, maintenance margin 2%), liquidation sits 3.00% below entry and the stop 1.65% below, a 1.35% gap a cascade can slip through (spikes/hl/liq.mjs). In the last 24h, 142,308 liquidation orders totalled $699.9M, about $4,918 each, 86% longs (cdata cg-lass liquidations, 2026-11-20). These are retail-sized positions caught without room between stop and liquidation.

Caller ID enforces five rules on every answered call, so that an answered call cannot be the one that liquidates the account:

1. Leverage is an output, never an input. Size = risk budget / stop distance (default 1% of account). The caller's "20x" is ignored; leverage is the lowest that fits the margin, capped so liquidation is at least 2x the stop distance beyond entry (ETH at a 1.65% stop: max 18x).
2. Isolated margin per call. One bad call can lose its risk budget, never the account.
3. Entry and stop go to Hyperliquid in one grouped order (entry + reduce-only stop trigger). The stop lives on the exchange, so a dead phone or a closed app changes nothing.
4. No stopless positions. 51% of parsed calls carry no stop (ChainRated); those get one at 1.5 ATR and the card says "stop: ours".
5. Total open risk cap, default 5% across all answered calls. The sixth call waits.

Shown on the card, from the ledger: "Following this caller at stated leverage: liquidated N of M calls." Run by replaying each past call at the caller's own leverage with no stop, against the same candles that grade it.

Away guard: when price is within half the stop distance of the stop, the lens (if open) and the Telegram bot ring once with one action: "cut half". Never automatic.

Check the build must pass (written week of 11-23): a property test that generates random calls (coin, side, entry, stop or none, stated leverage, account size) and asserts for every order produced: liquidation price beyond the stop by at least 2x the stop distance, stop present, risk <= budget, total open risk <= cap. Mutation: drop rule 1's cap and the test must fail.

## What Even's reviewers and judges test (rs runs even-realities-g2-even-hub-what-do-even-1795164459, tvm-ventures-steve-yun-dubai-and-daos-hu-1795164462)

Even's submission review ("pocket test"): launches with the phone locked and the Even app backgrounded; core flow completes with glasses and ring alone; first run that needs setup explains what to do, never a black screen; setup persists; every gesture gets feedback; long-running work continues with the phone locked; responsive after idle and app switches; exit cleans up. Test on a beta build with a five-minute locked-phone run, not QR local testing.

Even's stated philosophy: "An app on Even Hub borrows a corner of your vision and a few gestures of your hand, and gives them back the moment you are done." Builder Day awards: Best Everyday Use Case, Best Brand Fit (Quiet Tech).

Design consequence, quiet by default: Caller ID screens calls. Only calls that pass the screen ring the lens (caller graded at or above the user's bar, entry still takeable, risk fits). Everything else goes to Voicemail: a silent list read when the user asks, summarized once per hour at most. A judge sees one ring, not a stream.

TVM portfolio is all financial primitives, including a perp DEX (Tradoor), DeDust, Factorial, Torch, Fiva, Ethena (https://www.tvm.ventures/). Steve Yun (2025): payments plus Mini Apps fit TON; distribution (untargeted Telegram ads) is the bottleneck. Caller ID's acquisition loop through callers' own channels answers that bottleneck directly.
