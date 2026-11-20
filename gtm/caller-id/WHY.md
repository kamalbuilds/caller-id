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

The graded call ledger: every call we see, stored at first sight with its timestamp, replayed on Hyperliquid candles, and kept even if the channel edits or deletes it.

## The bar for "it works"

A judge with only the simulator sees a real call from a real public channel with that caller's graded record, taps once, and a Hyperliquid testnet order with its stop fills within 3 seconds.
