# API

The server listens on `PORT`, default 8787. Every JSON response carries `access-control-allow-origin: *`. `OPTIONS` on any path returns 204 with the CORS headers. An unexpected exception returns 500 `{"error":"internal error"}`. Any unmatched route returns 404 `{"error":"not found"}`.

## GET /health

Liveness only. Returns 200.

```json
{ "ok": true }
```

## GET /try

The browser twin of the lens. Returns 200 `text/html` with one self-contained page: the same card, Answer and Decline buttons, the risk selector and the Voicemail list, fed by the same API every 3 seconds. No query parameters.

## GET /api/feed

The current ring and the Voicemail queue. No query parameters. Returns 200.

```json
{
  "ringing": {
    "id": "cryptoconnectionpublic/1482",
    "handle": "cryptoconnectionpublic",
    "coin": "ETH",
    "side": "long",
    "statedLeverage": null,
    "entry": 1656.37,
    "stop": 1608,
    "stopSource": "caller",
    "targets": [1716.8325, 1777.295],
    "postedAt": "2026-11-29T11:52:13.000Z",
    "mid": 1633.26,
    "entryState": "TAKEABLE",
    "distancePct": -1.3958,
    "record": { "handle": "cryptoconnectionpublic", "calls": 65, "closed": 51, "tp1Rate": 0.549, "avgR": 0.1997, "lateRate": 0.1846, "missedRate": 0.1692, "liqAtStated": { "n": 0, "of": 0 } },
    "order": { "riskPct": 1, "riskUsd": 100, "size": 2.0674, "notional": 3424.37, "leverage": 2, "liqPx": 861.31, "stop": 1608, "stopSource": "caller", "tp1": 1716.8325 },
    "screen": "ring",
    "screenReason": "Takeable entry from a proven caller: 51 closed calls at +0.20R average."
  },
  "voicemail": [ { "id": "Binancecryptomillions/12621", "screen": "voicemail", "screenReason": "The move is already past the halfway point to TP1, or through the stop." } ],
  "account": { "usd": 10000, "source": "reference" },
  "positions": [ { "callId": "cryptoconnectionpublic/1482", "coin": "ETH", "side": "long", "riskPct": 1, "size": 2.0674, "leverage": 2, "liqPx": 861.31, "orderStatus": "filled", "hlOid": 123456789, "fillPx": 1656.9, "createdAt": "2026-11-29T11:53:02.000Z" } ],
  "channels": 52,
  "lastCallAgo": "6m"
}
```

`ringing` is the newest card that passed screening, or null. `voicemail` holds every other card in the 24 hour feed window, newest first. A card whose `order` is `{"reject":"..."}` has no plan and cannot be answered. `account.source` is `exchange` when a trader is configured and the collateral was read from Hyperliquid, otherwise `reference`. `positions` lists answered and resting orders, and their risk sums against the 5% cap.

## GET /api/calls/:id

One card. `:id` is the post id, `handle/number`. Optional query `riskPct` is 0.5, 1 or 2 and re-sizes the plan for that risk step; any other value falls back to the default 1.

- 200: a `CallCard`, the same shape as one entry in `ringing`.
- 404: `{"error":"call not found"}`.

## POST /api/calls/:id/answer

Places the bracket for one card. Body is optional JSON:

```json
{ "riskPct": 1 }
```

`riskPct` must be 0.5, 1 or 2. An empty body uses the default 1.

- 200: the exchange result.
  ```json
  { "status": "filled", "oid": 123456789, "fillPx": 1656.9 }
  ```
  A resting entry returns `{"status":"resting","oid":123456789}`. A rejected entry or a stop the exchange refused returns `{"status":"error","error":"Stop rejected (...); position closed."}`.
- 400: `{"error":"riskPct must be 0.5, 1 or 2"}`.
- 404: `{"error":"call not found"}`.
- 409: the plan refused this call. The body is `{"error":"<reason>"}`, for example `"open risk 4.5% + 1% would exceed the 5% account risk cap"`, `"order value $8.20 is under the Hyperliquid $10 minimum at this account size"`, or `"required leverage 6x exceeds the safe maximum 4x for this stop distance"`.
- 503: `{"error":"trading not configured"}` when `HL_AGENT_KEY` or `HL_ACCOUNT_ADDRESS` is absent.

The answer row is written before the response, with decision, risk, size, leverage, liquidation price, order status, order id and fill price. The feed excludes answered calls from ringing.

## POST /api/calls/:id/decline

Sends one card to Voicemail. No body.

- 200: `{"ok":true}`.
- 404: `{"error":"call not found"}`.

## GET /api/callers/:handle

The caller record plus the 20 most recent calls from that handle. `:handle` is the channel handle without `@`.

```json
{
  "record": { "handle": "cryptoconnectionpublic", "calls": 65, "closed": 51, "tp1Rate": 0.549, "avgR": 0.1997, "lateRate": 0.1846, "missedRate": 0.1692, "liqAtStated": { "n": 0, "of": 0 } },
  "calls": [ { "id": "cryptoconnectionpublic/1482", "coin": "ETH", "side": "long", "leverage": null, "entry": 1656.37, "targets": [1716.8325, 1777.295], "stop": 1608, "postedAt": "2026-11-29T11:52:13.000Z", "dupOf": null, "outcome": { "status": "open", "r": null, "late": false, "liquidatedAtStated": null } } ]
}
```

Returns 200 with an empty `calls` list and a zeroed record for a handle never seen. Reposts are excluded. `outcome` is null until a call has been graded.

## GET /api/stats

Counts used by the README. Returns 200.

```json
{ "channels": 52, "posts": 5471, "calls": 2290, "graded": 1388, "answers": 1, "fills": 0 }
```

`channels` is distinct handles that produced posts, not the configured channel count. `graded` counts calls with a closed outcome. `answers` counts answer and decline decisions; `fills` counts answer rows whose order status is `filled`.
