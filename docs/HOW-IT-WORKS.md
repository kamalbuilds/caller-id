# How Caller ID works

One call travels from a public Telegram channel to a graded card on the lens and, on answer, to a Hyperliquid testnet bracket order. Every stage below is a module in `server/src/`, and every number on the card comes from the stage named beside it.

```
t.me/s/<handle> --parsePosts--> posts --parseCall--> calls --dupOf--> deduped calls
                                                        |
                              Hyperliquid candleSnapshot|
                                                        v
                                     replay grader --> outcomes
                                                        |
                                              callerRecord (record)
                                                        |
             live mid + maxLeverage --> entryState + planOrder --> screen
                                                        |
                                                   GET /api/feed
                                                    /          \
                                              G2 lens        /try
                                                    \
                                             POST answer --> bracket order
```

## 1. Reading Telegram

`server/src/tme.ts` fetches `https://t.me/s/<handle>`, the public web preview of a channel. No bot joins the channel, no account logs in, and no API key is used. `parsePosts` walks each `data-post="handle/num"` marker, reads the `datetime` attribute for the post time and the `tgme_widget_message_text` div for the body. Line breaks become ` | ` so a multi-line call survives as one string. Pagination is `?before=<num>`, which the backfill job uses to walk backwards.

`server/src/jobs.ts` polls every configured handle once a minute. At startup it backfills up to five preview pages per channel, then polls once, then grades once.

## 2. Parsing a call

`server/src/parse.ts` normalises the text to NFKC, folds en and em dashes to `-`, and collapses the ` | ` separators. A post with a `profit:` line (unless that line is a take-profit field) or a `period:` line is treated as a result, not a new call, because it describes a finished trade.

- Coin: `X/USDT`, `XUSDT`, or `$X`.
- Side: `LONG` or `BUY` is long, `SHORT` or `SELL` is short.
- Leverage: the first `NNx` token. A range such as `10X - 30X` uses the low end.
- Entry: the number after `entry`, `entry zone`, `entry price` or `entries`. A zone such as `0.102, 0.100` becomes the midpoint. `Buy:` is used when no entry label exists.
- Targets: `TP1`, `TP2` and so on, else `target(s)`, else `take profit`. The list is kept in the order the caller wrote it.
- Stop: `stop loss`, `stoploss`, `stop` or `SL`.

Eight real channel formats are pinned in `server/test/parse-formats.test.ts`, including Cornix-style posts, bold Unicode labels, entry zones and numbered target lists. A call needs a coin, a side, an entry and at least one target; a missing stop is allowed and supplied later.

## 3. First sight and reposts

`server/src/ingest.ts` stores every post under its `handle/num` id, so a post seen twice is stored once. The first time a post becomes a call, `firstSeenAt` records when Caller ID saw it. A new call is linked to an earlier one when the same handle posted the same coin, side, entry and stop within the previous 72 hours; the later call gets `dupOf` set to the earlier id. Duplicates are excluded from grading, from the feed and from the caller record.

## 4. Replay grading

`server/src/grade.ts` replays each call against Hyperliquid candles from `candleSnapshot`, fetched by `server/src/hl.ts`. Candles start one day before the post, so average true range has history, and end at the smaller of now and post time plus the 7 day horizon. The candle interval is 1 minute up to 3 days old, 15 minutes up to 50 days, and 1 hour beyond that, chunked to 5,000 bars per request. A 429 is retried five times with exponential backoff from 2 seconds.

For each bar after the post:

- A fill happens when the bar's low is at or below entry and its high is at or above entry.
- If TP1 is touched before any fill, the call is `missed`: it described a move that had already happened.
- If the horizon passes with no fill, it is `expired`.
- `late` is set when the first bar is already beyond entry in the trade's direction.
- After a fill, a bar touching the stop closes the call at `-1R` minus fees. A bar touching TP1 closes it at `(TP1 - entry) / stopDistance` minus fees. When one bar touches both, the stop wins.
- The fee in R is `2 * feeRate * entry / stopDistance` with `feeRate` 0.00045.
- Separately, and ignoring the stop, the call is marked liquidated at the caller's stated leverage if price reaches `entry * (1 - (1 / leverage - 1 / (2 * maxLeverage)))` for a long, or the mirrored price for a short, before TP1.

Unlisted coins are marked `unlisted` without fetching candles. Closed outcomes (`tp1`, `stop`, `missed`, `expired`, `unlisted`) are final and skipped on later passes. The grader runs every five minutes.

## 5. The caller record

`callerRecord` in `server/src/grade.ts` builds the number on the card: calls graded (unlisted excluded), closed calls (TP1 plus stop), TP1 rate, average R after fees, late rate, missed rate, and the count liquidated at the stated leverage. Only closed calls count toward average R; an open call cannot flatter a record.

## 6. Screening

`server/src/screen.ts` produces the entry state from the live mid:

- Long: `MISSED` when mid is through the stop or at least halfway to TP1, `TAKEABLE` at or below entry plus 0.2%, `CHASING` above that.
- Short: `MISSED` when mid is through the stop or at least halfway to TP1, `TAKEABLE` at or above entry minus 0.2%, `CHASING` below that.

`screenCall` then rings only when the entry is `TAKEABLE`, the order plan did not reject, the caller has at least `bar.minClosed` (5) closed calls, and average R is at least `bar.minAvgR` (0). Every other card goes to Voicemail with a sentence naming the reason. `server/src/service.ts` picks the newest ringing card for the feed; all remaining cards are Voicemail.

## 7. Sizing and the liquidation-safe leverage

`server/src/risk.ts` turns a card and an account into an order:

```
stopDistance = |entry - stop|
size         = accountUsd * riskPct / 100 / stopDistance
notional     = size * entry
leverage     = max(1, ceil(notional / (accountUsd * 0.2)))
maxSafe      = floor(1 / (2 * stopDistance / entry + 1 / (2 * maxLeverage)))
```

The plan is refused when the stop is on the wrong side of entry, when the notional is under 10 USD, when `openRiskPct + riskPct` would exceed the 5% cap, when `maxSafe` is below 1, or when the required leverage is above `maxSafe`. The leverage is never clamped down to fit, because a clamped order would carry more risk than the wearer asked for. When the plan is accepted, the liquidation price is `entry * (1 - (1 / leverage - 1 / (2 * maxLeverage)))` for a long, mirrored for a short, which places liquidation at least twice the stop distance away.

When the caller gave no stop, `atrStop` uses the last 14 candles in the window it was given and sets the stop 1.5 average true ranges from entry. The card passes the latest candles it fetched; the grader passes the 14 bars before the post, so both use the same method on the data each one holds. The card marks that stop as ours, not the caller's.

The account is read by `server/src/account.ts`. An agent wallet resolves to the account that approved it through `userRole`; a unified or portfolio-margin account reads USDC from `spotClearinghouseState`, otherwise the perp `accountValue` is used. With no trader configured the reference account is 10,000 USD, which is what sizes the card in the README.

## 8. Answering

`server/src/order.ts` builds one grouped bracket: an IOC entry limit 0.5% through the market, a reduce-only stop trigger and a reduce-only TP1 trigger, grouped `normalTpsl`, with prices rounded to the exchange's tick and size rounded down to its lot step. `server/src/trader.ts` sets isolated leverage, sends the group, then reads the three statuses:

- Entry resting: reported as `resting`.
- Entry filled and stop resting: reported as `filled` with the order id and fill price.
- Entry filled and stop rejected or missing: the filled size is closed at once with a reduce-only IOC 5% through the mid, and the result is an error that says the stop was rejected.

The answer row stores decision, risk, size, leverage, liquidation price, order status, order id and fill price. `GET /api/feed` sums the risk of answered and resting orders to enforce the 5% cap on the next call.

## 9. Background jobs

| Job | Interval |
|---|---|
| Backfill five preview pages per channel | once at startup |
| Poll each channel's newest preview page | 60 seconds |
| Grade every non-final call | 5 minutes |
| Mid price cache | 2 seconds |
| Exchange metadata cache | 1 hour |
| Account collateral cache | 10 seconds |
