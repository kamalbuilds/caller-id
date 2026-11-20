# caller-id: tools that put us ahead

swept: 2026-11-20

What shipped recently (SDKs, protocol features, precompiles, papers, APIs, models) that teams on the
default stack are not using. Each entry ends adopted, spiked, rejected with a reason, or candidate.

### Even Hub simulator 0.9.5 automation API (screenshot + input over HTTP)
https://www.npmjs.com/package/@evenrealities/evenhub-simulator
released: 2026-09-01
edge: scripted demo capture and a must-fail UI test (a tap must change the lens frame) without glasses; most teams record by hand.
competitors: none of the 7 G2 Telegram repos read (G2gram, TeleGlance, ERGram, GazeChat, even-messages, even-bridge, mfethe1/even-g2-apps) drive it.
status: spike spikes/sim (before.png vs after.png differ after POST /api/input click; console "event 0 source 1")

### Even Hub SDK 0.0.16: IMU reports and headless background WebView
https://www.npmjs.com/package/@evenrealities/even_hub_sdk
released: 2026-09-24
edge: the session keeps pushing frames with the phone locked in a pocket, so a call can ring on the lens mid-dinner; IMU allows a nod to answer when hands are full.
competitors: Anchor (AGI House) used the accelerometer for drift detection, not input; none of the Telegram clients use IMU.
status: spike spikes/sim (built against 0.0.16)

### Even Hub CLI 0.2.0 (.ehpk packaging, QR sideload)
https://www.npmjs.com/package/@evenrealities/evenhub-cli
released: 2026-10-20
edge: ships the optional .ehpk the brief asks for, so judges with a G2 can install in one scan.
competitors: default stack; everyone has it.
status: candidate (build week, npm run pack)

### @maticsh/testing 0.2.0 fake glasses for G2 app tests
https://www.npmjs.com/package/@maticsh/testing
released: 2026-10-22
edge: unit tests for the card renderer and gesture routing without the simulator window.
competitors: none found; query "@maticsh/testing" on GitHub code search returned only its own repo.
status: candidate

### @nktkas/hyperliquid 0.33.3 TypeScript SDK (agent wallets, candleSnapshot)
https://github.com/nktkas/hyperliquid
released: 2026-08-02
edge: typed approveAgent and order signing for the backend; the agent key trades but cannot withdraw, and the main wallet signs once on a pairing page. Candles: 1m ~3.6 days, 15m ~52 days, 1h ~210 days per 5,000-bar request, enough to grade 50 days of calls.
competitors: Cornix uses user-pasted exchange API keys; ChainRated and x-trades grade on a website with no execution.
status: spike spikes/hl (probe.mjs on the raw info API: 1m 5229 bars, 15m 5015, 1h 5004; testnet 213 perps with live mids)

### @evenrealities/pretext 0.1.4 pixel-accurate font measurement
https://www.npmjs.com/package/@evenrealities/pretext
released: 2026-04-16
edge: the G2 font is proportional (spikes/sim/before.png shows ragged columns); pretext aligns the caller stats into columns and truncates at exact pixel width.
competitors: none of the 7 Telegram repos use it.
status: candidate (build week, app/src/ui/fit.ts)

### even-sim-recorder 0.2.3 simulator display recorder
https://www.npmjs.com/package/even-sim-recorder
released: 2026-07-14
edge: clean lens capture for the 3-minute demo film, no phone camera through a lens.
competitors: unknown in this edition until submissions open 2026-11-23.
status: candidate

### GramJS (telegram) 2.26.22 MTProto client vs public web preview
https://github.com/gram-js/gramjs
released: 2025-02-12
edge: private VIP channels need MTProto login, but public channels read from t.me/s/alwayswincrypto with no api_id, no login. First run uses the preview; MTProto is opt-in.
competitors: all 7 G2 Telegram clients require api_id/hash, a bot token, or Beeper before the first message shows.
status: spike spikes/tme (extract.mjs parsed 23 posts from alwayswincrypto incl. a full call: ETH LONG 20x entry 3030 SL 2980, post alwayswincrypto/2450)

### TON Connect 5.0.1 (Telegram's own Gram wallet first in the picker)
https://www.npmjs.com/package/@tonconnect/sdk
released: 2026-11-13
edge: would let a Gram wallet holder sign from Telegram.
competitors: likely used by TON-native entries.
status: rejected: Hyperliquid has no TON settlement path; adding a second chain dilutes the one-tap loop in a 7-day build.

### Paper: pump-and-dump messages are indistinguishable from organic ones by text (arXiv 2609.01176)
https://arxiv.org/abs/2609.01176
released: 2026-09-01
edge: across 14,499 channels, text classifiers cannot separate manipulative calls; grading must come from price outcomes of the caller's history, which is exactly the ledger.
competitors: text-sentiment "alpha" digests (cold idea G17 Alpha Radar) rely on reading the message.
status: adopted docs/WIN-CONDITIONS.md (Asset we will own: outcome-graded ledger, not text scoring)

## Sweep log

- github "evenhub" sort:stars -> 40 hits, official everything-evenhub (79 stars) and evenhub-templates (55)
- exa "Telegram app for Even Realities G2 glasses read and reply messages" -> 10 hits, 7 Telegram clients plus Chesly
- npm "evenrealities" -> 20 hits, pretext, even-sim-recorder, @maticsh/testing, even-notifications
- exa "Even Realities hackathon winners G2 apps Even Hub" -> 8 hits, LA Hacks top 3 and AGI House Anchor
- exa "academic paper performance of cryptocurrency trading signals Telegram channels" -> 6 hits, arXiv 2609.01176 and Springer 28,000-signal event study
- slopcheck "5 candidate one-liners against brief.txt" -> 5 hits, only Telegram call to trade CLEAR
- twitter "telegram calls track record fake" -> 5 hits, DegenKit_ grading 1,163 calls
