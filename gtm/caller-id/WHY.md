# caller-id: why we are building it, and why a user picks it

## The one sentence

A trade call lands in a Telegram channel you follow, and your lens rings with it, showing the caller's real record and an order sized to your risk. Tap to answer, double-tap to decline.

## Who it is for

Perp traders who follow Telegram signal channels and act on calls themselves, often away from the desk.

## What they do today, and what breaks

They see the notification, unlock the phone, read the call, open the exchange, size the trade in their head, and often skip the stop. By then price has moved; 68% of signals in one hands-on test were posted after the move began (doesitpay.org). Or they let Cornix auto-execute every call and lose as fast as the channel does. Either way they never see the caller's real record, because channels delete losers and post their own win rates.

## Why caller-id and not the others

- Cornix: executes every call blind and set-and-forget. Caller ID asks every time and shows the grade first.
- ChainRated, Litmusignals, SignalTrack: grade channels on a website after the fact. x-trades.live shows running calls next to the caller's RR and rank, on the web. Caller ID puts a Hyperliquid-specific grade and an entry-still-valid check on the call, on the lens, next to an order you confirm.
- Telegram clients on G2 (Chesly, G2gram, Elegram): show the message. Caller ID turns it into a graded, sized, one-tap order.
- Exchange app on the phone: five steps, two hands, no record of the caller.

## What makes it ours

No caller has to join for a grade to exist: Caller ID reads the channels that already post calls, so supply is there on day one and the first user is served alone.


The graded call ledger: every call we see, stored at first sight with its timestamp, replayed on Hyperliquid candles, and kept even if the channel edits or deletes it.

## The bar for "it works"

A judge with only the simulator sees a real call from a real public channel with that caller's graded record, taps once, and a Hyperliquid testnet order with its stop fills within 3 seconds.

## How big it gets

Caller ID is a decision-time trading layer on top of Telegram's signal economy, not a glasses app. The G2 lens is the hero surface; the same graded call card ships as a Telegram bot and Mini App so every channel subscriber can answer a call, glasses or not.

Numbers (read 2026-11-20 with cdata and the DefiLlama API):

- Hyperliquid fees: $4.16M 24h, $96.4M 30d (https://api.llama.fi/summary/fees/hyperliquid).
- Interfaces earning Hyperliquid builder-code fees, 30d: Axiom $17.0M, trade[XYZ] $11.6M, GMGN $6.9M, fomo Perps $2.2M, MetaMask Perps $2.1M, Trust Wallet Perps $1.8M (https://api.llama.fi/overview/fees?dataType=dailyFees). Routing answered calls through our builder code is a proven revenue model.
- Telegram trading bots, 29 tracked: $4.4M fees 30d, led by Terminal $3.3M; Banana Gun down to $47/day. Telegram alone is a shrinking venue; Telegram calls executed on Hyperliquid is where the flow is.
- Liquidations 24h: $700M across venues, 86% longs, $141M on Hyperliquid (cdata cg-lass liquidations). The stop goes on the book with every answered call.
- Audience: Litmusignals monitors 1,439 Telegram signal channels with 28M combined subscribers (https://litmusignals.com/).

## The acquisition loop

1. Every call in a tracked channel gets a public Caller ID page: the call, its timestamp at first sight, and the replayed outcome.
2. Callers with good grades share their Caller ID badge in their own channel, because an independent grade is marketing an honest caller cannot buy elsewhere.
3. Their subscribers open the bot or Mini App, and the next call they answer routes through our builder code.
4. G2 owners get the same card on the lens: the demo that makes the product memorable, and the surface for the moment the phone is away.

Cost to acquire is a caller's post. Revenue per user is a builder fee on every answered call.
