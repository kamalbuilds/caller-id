// Every figure below was read from the running server on 2026-11-29 (GET /api/stats, /api/feed and
// the store), or is the exact text of the lens card that call produced.
export const FPS = 30;
export const DURATION = 2750;

export const T = {
  l01: [0, 5.87],
  l02: [6.22, 9.56],
  l03: [10.26, 13.41],
  l04: [13.76, 19.17],
  l05: [19.52, 21.74],
  l06: [22.09, 26.15],
  l07: [26.5, 30.06],
  l08: [30.41, 35.29],
  l09: [35.89, 37.5],
  l10: [37.85, 41.72],
  l11: [42.07, 45.6],
  l12: [46.3, 49.05],
  l13: [49.4, 54.09],
  l14: [54.44, 61.0],
  l15: [61.7, 66.08],
  l16: [66.43, 71.06],
  l18: [71.66, 78.25],
  l19: [78.6, 86.38],
  l17: [86.72, 91.15],
} as const;

export const f = (s: number): number => Math.round(s * FPS);

export const POST = {
  handle: "KuoalaOfficial",
  time: "09:41",
  text: "#ETH/USDT\nDirection: LONG\nLeverage: 10x\nEntry: 1562.78 , 1611.12\nStop Loss: 1498.3416\nTargets: 1619.09 , 1667.18 , 1715.27 , 1763.37 , 1811.46",
};

export const CALL = {
  handle: "valuealphacrypto",
  side: "SHORT",
  coin: "ETH",
  entry: "1622.06",
  stop: "1661.08",
  targets: "1593 / 1575.5",
  tp1: "73%",
  avgR: "+0.2R",
  calls: 65,
  state: "TAKEABLE",
  riskUsd: 100,
  size: "2.57",
  leverage: 3,
  liq: "2130.4",
  stopGap: "38.85",
  liqGap: "508.27",
  multiple: "13.1",
};

export const CHANNEL = {
  handle: "CryptoFutureKing",
  closed: 20,
  liquidated: 10,
  tp1: 13,
};

export const SCALE = {
  channels: 52,
  posts: 5472,
  calls: 2291,
  graded: 1388,
  liquidated: 65,
  gradedForLiq: 608,
};

export const VM = [
  { handle: "Binancecryptomillions", coin: "ETH", side: "LONG", reason: "missed" },
  { handle: "zorathzzzz_x", coin: "HIVE", side: "SHORT", reason: "not on HL" },
  { handle: "cryptoexpertpump", coin: "ETH", side: "LONG", reason: "missed" },
  { handle: "TheTradeRoom_Signals", coin: "ETH", side: "LONG", reason: "missed" },
  { handle: "Crypto_Free_Trading_Signal", coin: "ETH", side: "LONG", reason: "missed" },
];
