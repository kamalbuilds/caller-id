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
