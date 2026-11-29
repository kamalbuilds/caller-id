import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, MONO } from "./theme";
import { CALL, CHANNEL, FILL, f, SCALE, T, VM } from "./data";

const HAS_FILL = true;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const useIn = (frames = 12, delay = 0): number => {
  const frame = useCurrentFrame();
  return interpolate(frame - delay, [0, frames], [0, 1], { ...clamp, easing: ease });
};
const useRise = (d = 22, frames = 14, delay = 0): React.CSSProperties => {
  const p = useIn(frames, delay);
  return { opacity: p, transform: `translateY(${(1 - p) * d}px)` };
};

const Label: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ fontSize: 15, letterSpacing: "0.3em", color: C.dim, textTransform: "uppercase", ...style }}>{children}</div>
);

const Beat: React.FC<{ from: number; to: number; children: React.ReactNode; fade?: number }> = ({ from, to, children, fade = 7 }) => {
  const frame = useCurrentFrame();
  const local = frame - f(from);
  const out = f(to) - f(from);
  const opacity = interpolate(local, [0, fade, out - 5, out], [0, 1, 1, 0], clamp);
  return (
    <Sequence from={f(from)} durationInFrames={out} layout="none">
      <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>
    </Sequence>
  );
};

const INCOMING = [
  "INCOMING  @valuealphacrypto",
  "SHORT SOL  entry 70.29  stop 70.96",
  "TP 69.79 / 69.49",
  "TP1 73%  +0.2R avg  65 calls",
  "TAKEABLE +0.11%",
  "risk 1%  0.31 SOL  6x  liq 80.25",
  "answer / decline",
];

const Lens: React.FC<{ lines: string[]; scale?: number; highlight?: number[]; glow?: number; style?: React.CSSProperties }> = ({
  lines,
  scale = 2,
  highlight = [],
  glow = 0,
  style,
}) => (
  <div
    style={{
      width: 576 * scale,
      height: 288 * scale,
      background: "#000",
      border: `1px solid rgba(61,255,122,${0.12 + glow * 0.5})`,
      boxShadow: `0 0 ${50 + glow * 90}px rgba(61,255,122,${0.05 + glow * 0.16}), inset 0 0 ${40 + glow * 40}px rgba(61,255,122,${0.03 + glow * 0.05})`,
      padding: `${10 * scale}px ${12 * scale}px`,
      boxSizing: "border-box",
      position: "relative",
      ...style,
    }}
  >
    {lines.map((line, i) => (
      <div
        key={i}
        style={{
          fontSize: 21 * scale,
          lineHeight: `${31 * scale}px`,
          whiteSpace: "pre",
          color: C.lens,
          textShadow: `0 0 ${7 * scale}px rgba(61,255,122,0.3)`,
          backgroundColor: highlight.includes(i) ? "rgba(61,255,122,0.10)" : "transparent",
          marginLeft: -6 * scale,
          paddingLeft: 6 * scale,
        }}
      >
        {line}
      </div>
    ))}
    <div style={{ position: "absolute", right: 10 * scale, bottom: 6 * scale, fontSize: 10 * scale, letterSpacing: "0.16em", color: "#1b6b39" }}>
      G2 576x288
    </div>
  </div>
);

// The wearer: a stylised figure, animated by breath, blink and a hand that reaches the temple.
const Wearer: React.FC<{ progress?: number; hand?: number; scale?: number; x?: number; y?: number; dim?: number }> = ({
  progress = 0,
  hand = 0,
  scale = 1,
  x = 0,
  y = 0,
  dim = 1,
}) => {
  const frame = useCurrentFrame();
  const breath = Math.sin(frame / 26) * 3;
  const blink = frame % 96 < 3 ? 0.15 : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `scale(${scale})`, transformOrigin: "center bottom", opacity: dim }}>
      <svg width="520" height="620" viewBox="0 0 520 620">
        <defs>
          <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a1a1e" />
            <stop offset="1" stopColor="#0a0a0c" />
          </linearGradient>
          <radialGradient id="rim" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0.55" stopColor="rgba(61,255,122,0.0)" />
            <stop offset="1" stopColor="rgba(61,255,122,0.22)" />
          </radialGradient>
        </defs>
        {/* shoulders and torso */}
        <path d="M60 620 C70 470 150 420 260 418 C370 420 450 470 460 620 Z" fill="url(#body)" stroke="#2b2b33" strokeWidth="1.5" />
        <path d="M120 620 C128 486 176 438 232 430" fill="none" stroke="rgba(61,255,122,0.28)" strokeWidth="2" />
        {/* neck */}
        <rect x="228" y="360" width="64" height="80" rx="26" fill="#141419" stroke="#26262c" strokeWidth="1" />
        {/* head, breathing */}
        <g transform={`translate(0 ${breath})`}>
          <ellipse cx="260" cy="270" rx="100" ry="120" fill="#191920" stroke="#33333b" strokeWidth="1.5" />
          <ellipse cx="260" cy="270" rx="100" ry="120" fill="none" stroke="rgba(61,255,122,0.18)" strokeWidth="6" opacity={0.4 + progress * 0.6} />
          {/* glasses: two lenses joined by a bridge */}
          <g opacity={0.35 + progress * 0.65}>
            <rect x="168" y="232" width="84" height="60" rx="12" fill="#000" stroke={C.lens} strokeWidth="3" />
            <rect x="268" y="232" width="84" height="60" rx="12" fill="#000" stroke={C.lens} strokeWidth="3" />
            <path d="M252 260 L268 260" stroke={C.lens} strokeWidth="3" />
            <path d="M168 254 L138 244 M352 254 L382 244" stroke={C.lens} strokeWidth="3" opacity="0.9" />
            <rect x="168" y="232" width="84" height="60" rx="12" fill={C.lens} opacity={0.14 + progress * 0.22} />
            <rect x="268" y="232" width="84" height="60" rx="12" fill={C.lens} opacity={0.14 + progress * 0.22} />
          </g>
          {/* eyes behind the lenses */}
          <ellipse cx="214" cy="264" rx="7" ry={7 * blink} fill="#2b2b33" />
          <ellipse cx="306" cy="264" rx="7" ry={7 * blink} fill="#2b2b33" />
        </g>
        {/* hand rising to the temple, opacity driven by hand */}
        <g opacity={hand} transform={`translate(${(1 - hand) * 30} ${(1 - hand) * 60})`}>
          <path d="M392 470 C420 430 430 380 414 350 C406 336 390 340 386 352 C378 380 372 410 360 440 Z" fill="#18181d" stroke="#2a2a31" strokeWidth="1" />
          <circle cx="410" cy="348" r="16" fill="#1c1c22" stroke="#2f2f37" strokeWidth="1" />
        </g>
        <ellipse cx="260" cy="300" rx="200" ry="220" fill="url(#rim)" opacity={progress} />
      </svg>
    </div>
  );
};

const Room: React.FC<{ warm?: number }> = ({ warm = 0 }) => (
  <AbsoluteFill style={{ zIndex: -1 }}>
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(120% 90% at 50% 30%, #0d1116 0%, #05060a 55%, #000 100%)" }} />
    <div style={{ position: "absolute", inset: 0, background: `radial-gradient(50% 40% at 22% 18%, rgba(61,255,122,${0.05 + warm * 0.03}) 0%, rgba(0,0,0,0) 70%)` }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 220, background: "linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0))" }} />
  </AbsoluteFill>
);

const Phone: React.FC<{ appear?: number; glow?: number; style?: React.CSSProperties }> = ({ appear = 1, glow = 0, style }) => (
  <div
    style={{
      width: 300,
      height: 560,
      borderRadius: 34,
      background: "#0a0a0c",
      border: `1px solid ${glow > 0 ? `rgba(61,255,122,${0.3 + glow * 0.5})` : "#242429"}`,
      boxShadow: `0 30px 80px rgba(0,0,0,0.8), 0 0 ${40 * glow}px rgba(61,255,122,${0.18 * glow})`,
      padding: 16,
      boxSizing: "border-box",
      opacity: appear,
      ...style,
    }}
  >
    <div style={{ height: 24, display: "flex", justifyContent: "space-between", fontSize: 11, color: C.dim }}>
      <span>9:41</span>
      <span>TG</span>
    </div>
    <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#12281a", border: `1px solid ${C.lens}`, color: C.lens, fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>V</div>
      <div style={{ fontSize: 12, color: C.ink }}>valuealphacrypto</div>
    </div>
    <div style={{ marginTop: 12, fontSize: 12.5, lineHeight: 1.65, color: "#cfcfd4", whiteSpace: "pre-wrap" }}>
      {"#SOL/USDT\nDirection: SHORT\nEntry: 70.29\nStop Loss: 70.96\nTargets: 69.79 / 69.49"}
    </div>
    <div style={{ marginTop: 14, fontSize: 11, color: C.dim }}>forwarded 3 times</div>
  </div>
);

// ---- scenes -------------------------------------------------------------------------------

// 0-6.2: the call arrives at a person who is not looking at a chart.
const OpenScene: React.FC = () => {
  const frame = useCurrentFrame();
  const buzz = Math.sin(frame / 3) * (frame > f(2.2) && frame < f(4.2) ? 2.2 : 0);
  const glow = frame > f(2.2) ? Math.min(1, (frame - f(2.2)) / 20) : 0;
  return (
    <AbsoluteFill>
      <Room />
      <Wearer scale={1.02} x={60} y={300} hand={0} />
      <div style={{ position: "absolute", right: 230, top: 300, transform: `translateX(${buzz}px) rotate(${buzz * 0.3}deg)` }}>
        <Phone glow={glow} appear={useIn(14, 6)} />
      </div>
      <div style={{ position: "absolute", left: 96, top: 120, ...useRise(16, 14, 10) }}>
        <Label>a signal channel posts a call</Label>
      </div>
    </AbsoluteFill>
  );
};

// 6.2-9.6: the wall of calls nobody grades.
const LogWallScene: React.FC = () => {
  const frame = useCurrentFrame();
  const scroll = interpolate(frame, [0, f(3.4)], [0, -220], clamp);
  const rows = Array.from({ length: 26 }).map((_, i) => ({
    handle: `ch_${(i * 37) % 97}`,
    coin: ["ETH", "SOL", "BTC", "SUI", "LINK"][i % 5],
    dead: i % 4 === 0,
  }));
  return (
    <AbsoluteFill>
      <Room />
      <div style={{ position: "absolute", left: 120, right: 120, top: 210, height: 600, overflow: "hidden", opacity: 0.7, transform: `translateY(${scroll}px)` }}>
        {rows.map((r, i) => (
          <div key={i} style={{ display: "flex", gap: 20, alignItems: "center", padding: "14px 0", borderBottom: `1px solid ${C.line}`, fontSize: 16, color: C.muted }}>
            <span style={{ width: 120, color: C.dim }}>@{r.handle}</span>
            <span style={{ width: 80 }}>{r.coin}</span>
            <span style={{ flex: 1 }}>entry posted, five targets, twenty times leverage</span>
            <span style={{ width: 90, color: r.dead ? "#ff8f8f" : C.lens, textAlign: "right" }}>{r.dead ? "no record" : "no record"}</span>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 120, top: 110 }}>
        <Label>every post, no record behind it</Label>
      </div>
    </AbsoluteFill>
  );
};

// 10.2-13.4: the wearer puts the glasses on, and the lens comes alive.
const WearScene: React.FC = () => {
  const frame = useCurrentFrame();
  const on = interpolate(frame, [f(0.6), f(1.8)], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill>
      <Room warm={on} />
      <Wearer scale={1.05} x={520} y={300} progress={on} hand={interpolate(frame, [0, f(0.9), f(1.9)], [0, 1, 0], clamp)} />
      <div style={{ position: "absolute", right: 130, top: 300, ...useRise(18, 14, 16) }}>
        <div style={{ fontSize: 74, letterSpacing: "0.02em", color: C.ink }}>
          CALLER <span style={{ color: C.lens }}>ID</span>
        </div>
        <div style={{ marginTop: 14, fontSize: 18, letterSpacing: "0.24em", color: C.muted }}>ON EVEN G2</div>
      </div>
    </AbsoluteFill>
  );
};

// 13.8-19.2: POV, the card rings in the field of view.
const PovScene: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 34) * 10;
  const tilt = Math.cos(frame / 41) * 1.2;
  const glow = 0.45 + Math.sin(frame / 8) * 0.55;
  const rise = interpolate(frame, [0, 18], [40, 0], { ...clamp, easing: ease });
  return (
    <AbsoluteFill>
      <Room />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          perspective: 1400,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ transform: `translate3d(${drift}px, ${rise}px, 0) rotateY(${tilt}deg)`, transformStyle: "preserve-3d" }}>
          <Lens lines={INCOMING} scale={2.2} glow={glow} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 96, bottom: 84 }}>
        <Label>in the corner of the eye, the call rings</Label>
      </div>
    </AbsoluteFill>
  );
};

// 19.5-21.7: the caller has a name and a history.
const CallerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const push = interpolate(frame, [0, 22], [1, 1.08], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ width: 576 * 2.9, height: 288 * 2.9, overflow: "hidden", position: "relative", border: `1px solid rgba(61,255,122,0.35)` }}>
        <div style={{ transform: `scale(${2.9 * push})`, transformOrigin: "0 0", position: "absolute", left: 0, top: -8 }}>
          <Lens lines={INCOMING} scale={1} highlight={[0, 1]} glow={0.4} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 96, bottom: 84 }}>
        <Label>who is calling</Label>
      </div>
    </AbsoluteFill>
  );
};

// 22.1-26.2: the record is a switchboard of that caller's calls, not a promise.
const RecordScene: React.FC = () => {
  const frame = useCurrentFrame();
  const ticks = 65;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ width: 1500 }}>
        <Label>their record, replayed on hyperliquid candles</Label>
        <div style={{ display: "flex", gap: 4, marginTop: 26 }}>
          {Array.from({ length: ticks }).map((_, i) => {
            const on = interpolate(frame - 6 - i * 0.5, [0, 6], [0, 1], clamp);
            const win = i < 47;
            return <div key={i} style={{ width: 20, height: 54, background: win ? `rgba(61,255,122,${0.15 + on * 0.6})` : `rgba(255,82,82,${0.1 + on * 0.35})`, border: `1px solid ${win ? "#1d3d27" : "#3a1f22"}` }} />;
          })}
        </div>
        <div style={{ display: "flex", gap: 90, marginTop: 34 }}>
          {[
            ["65", "calls graded"],
            ["73%", "hit TP1"],
            ["+0.21R", "average after fees"],
          ].map(([n, l], i) => (
            <div key={l} style={useRise(18, 14, 18 + i * 8)}>
              <div style={{ fontSize: 84, lineHeight: 1, color: i === 2 ? C.lens : C.ink }}>{n}</div>
              <div style={{ fontSize: 12, letterSpacing: "0.16em", color: C.dim, marginTop: 10, textTransform: "uppercase" }}>{l}</div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 26.5-30.1: is the entry still there
const EntryScene: React.FC = () => {
  const frame = useCurrentFrame();
  const travel = interpolate(frame, [6, 40], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ width: 1400 }}>
        <Label>is the entry still takeable</Label>
        <div style={{ position: "relative", height: 200, marginTop: 40, borderBottom: `1px solid ${C.line}` }}>
          <div style={{ position: "absolute", left: `${18 + travel * 40}%`, bottom: 0, width: 2, height: "100%", background: C.lens, opacity: 0.25 + travel * 0.6 }} />
          <div style={{ position: "absolute", left: `${18 + travel * 40}%`, bottom: -34, fontSize: 14, letterSpacing: "0.12em", color: C.lens, whiteSpace: "nowrap" }}>price now</div>
          <div style={{ position: "absolute", left: "18%", bottom: 0, width: 2, height: "62%", background: "#4a4a52" }} />
          <div style={{ position: "absolute", left: "18%", top: -30, fontSize: 14, letterSpacing: "0.12em", color: C.muted, whiteSpace: "nowrap" }}>entry 70.29</div>
          <div style={{ position: "absolute", left: "18%", right: `${100 - (18 + travel * 40)}%`, bottom: 60, height: 2, background: `rgba(61,255,122,${0.2 + travel * 0.5})` }} />
        </div>
        <div style={{ marginTop: 60, display: "flex", gap: 30, alignItems: "baseline", ...useRise(16, 12, 24) }}>
          <div style={{ fontSize: 54, color: C.lens, letterSpacing: "0.04em" }}>TAKEABLE</div>
          <div style={{ fontSize: 20, color: C.muted }}>the short is still better than the entry. A late call would be refused.</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 30.4-35.3: sizing and the liquidation floor
const OrderScene: React.FC = () => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [10, 46], [0, 1], { ...clamp, easing: ease });
  const stopW = 7 + 8 * grow;
  const liqW = 7 + 66 * grow;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ display: "flex", gap: 70, alignItems: "center", width: 1620 }}>
        <div style={{ width: 620 }}>
          <Label>sized to your risk</Label>
          <div style={{ marginTop: 20, fontSize: 92, lineHeight: 1, color: C.ink }}>$100</div>
          <div style={{ marginTop: 12, fontSize: 19, color: C.muted }}>1% of the account, not the caller's 20x</div>
          <div style={{ marginTop: 26, fontSize: 22, color: C.ink }}>
            {CALL.size} SOL <span style={{ color: C.dim }}>at</span> {CALL.leverage}x <span style={{ color: C.dim }}>isolated</span>
          </div>
        </div>
        <div style={{ width: 860 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, letterSpacing: "0.14em", color: C.dim, textTransform: "uppercase" }}>
            <span>stop 0.67 away</span>
            <span>liquidation 9.96 away</span>
          </div>
          <div style={{ marginTop: 14, height: 120, borderLeft: `1px solid ${C.line}`, position: "relative" }}>
            <div style={{ position: "absolute", top: 16, left: 0, height: 26, width: `${stopW}%`, background: "#5a4a22" }} />
            <div style={{ position: "absolute", top: 62, left: 0, height: 26, width: `${liqW}%`, background: "#1b6b39" }} />
          </div>
          <div style={{ marginTop: 18, fontSize: 26, color: C.muted }}>
            liquidation sits <span style={{ color: C.lens }}>14.9x</span> further than the stop
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 35.9-37.5: the tap
const TapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const ripple = interpolate(frame, [4, 18], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <Room />
      <Wearer scale={1.0} x={180} y={280} progress={1} hand={interpolate(frame, [0, f(0.6), f(1.4)], [0, 1, 0.9], clamp)} />
      <div style={{ position: "absolute", right: 260, top: 300, opacity: 0.45 }}>
        <Lens lines={INCOMING} scale={1.5} glow={0.6} />
      </div>
      <div style={{ position: "absolute", left: 300, top: 330 }}>
        <div style={{ width: 60 + ripple * 260, height: 60 + ripple * 260, border: `2px solid rgba(61,255,122,${0.9 - ripple * 0.85})`, borderRadius: "50%", transform: "translate(-50%,-50%)" }} />
      </div>
      <div style={{ position: "absolute", left: 120, bottom: 90, fontSize: 24, letterSpacing: "0.3em", color: C.lens, opacity: ripple }}>TAP</div>
    </AbsoluteFill>
  );
};

// 37.9-45.6: one bracket, three legs, snapping together
const BracketScene: React.FC = () => {
  const frame = useCurrentFrame();
  const legs = [
    { k: "ENTRY", v: "70.29", note: "IOC, 0.5% through the book", y: 0 },
    { k: "STOP", v: "70.96", note: "reduce only, market trigger", y: 1 },
    { k: "TP1", v: "69.79", note: "reduce only, market trigger", y: 2 },
  ];
  const snap = interpolate(frame, [f(1.2), f(2.4)], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ width: 1300 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Label>one bracket, one tap</Label>
          <div style={{ fontSize: 13, letterSpacing: "0.16em", color: C.lens, border: `1px solid #2a3a2c`, padding: "4px 10px", borderRadius: 3 }}>HYPERLIQUID TESTNET</div>
        </div>
        <div style={{ position: "relative", marginTop: 30, height: 300 }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 2, background: `rgba(61,255,122,${0.15 + snap * 0.5})` }} />
          {legs.map((l, i) => (
            <div
              key={l.k}
              style={{
                position: "absolute",
                left: interpolate(frame - f(0.3 + i * 0.35), [0, 14], [60, 30], { ...clamp, easing: ease }),
                top: 18 + i * 92,
                display: "flex",
                gap: 28,
                alignItems: "baseline",
                opacity: useIn(12, f(0.3 + i * 0.35)),
              }}
            >
              <div style={{ width: 14, height: 14, borderRadius: "50%", background: C.lens, marginTop: 6 }} />
              <div style={{ fontSize: 13, letterSpacing: "0.16em", color: C.dim, width: 110 }}>{l.k}</div>
              <div style={{ fontSize: 46, color: C.ink }}>{l.v}</div>
              <div style={{ fontSize: 16, color: C.muted }}>{l.note}</div>
            </div>
          ))}
          <div style={{ position: "absolute", left: 8, top: 10, height: 250, width: 2, background: `rgba(61,255,122,${0.2 + snap * 0.4})` }} />
        </div>
        <div style={{ marginTop: 18, fontSize: 18, color: C.muted, ...useRise(14, 12, 40) }}>
          A fill whose stop the exchange rejects is closed at once and reported. Never shown as a protected position.
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 46.3-49.0: everything else goes to voicemail
const VoicemailScene: React.FC = () => {
  const frame = useCurrentFrame();
  const slide = interpolate(frame, [0, 16], [50, 0], { ...clamp, easing: ease });
  return (
    <AbsoluteFill>
      <Room />
      <Wearer scale={1.0} x={140} y={300} progress={1} hand={0} dim={0.85} />
      <div style={{ position: "absolute", right: 170, top: 210, transform: `translateX(${slide}px)` }}>
        <Lens
          lines={["VOICEMAIL  379", ...VM.map((v) => `@${v.handle.slice(0, 30)} ${v.side === "LONG" ? "L" : "S"} ${v.coin} ${v.reason}`), "swipe down to ring the newest"]}
          scale={2.2}
          glow={0.2}
        />
      </div>
      <div style={{ position: "absolute", left: 96, bottom: 90 }}>
        <Label>everything else goes to voicemail</Label>
      </div>
    </AbsoluteFill>
  );
};

// 49.4-54.1: the refusal reasons, as a tray
const ReasonsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const rows = [
    { k: "missed", d: "already past the halfway point to TP1", c: "#ff8f8f", b: "#3a1f22" },
    { k: "chasing", d: "price has run past the entry", c: C.warn, b: "#4a3a1c" },
    { k: "unproven", d: "too few closed calls to prove a record", c: C.dim, b: C.line },
    { k: "risk cap", d: "no safe order fits, so nothing is sent", c: C.dim, b: C.line },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ width: 1240 }}>
        <Label>why a call is refused</Label>
        <div style={{ marginTop: 26 }}>
          {rows.map((r, i) => {
            const p = useIn(14, 8 + i * 10);
            return (
              <div key={r.k} style={{ display: "flex", alignItems: "center", gap: 26, padding: "20px 0", borderBottom: `1px solid ${C.line}`, opacity: p, transform: `translateY(${(1 - p) * 18}px)` }}>
                <div style={{ fontSize: 13, letterSpacing: "0.1em", color: r.c, border: `1px solid ${r.b}`, padding: "4px 10px", borderRadius: 3, width: 130, textAlign: "center" }}>{r.k}</div>
                <div style={{ fontSize: 26, color: C.muted }}>{r.d}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 54.4-61.0: one channel, its own leverage
const ChannelScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ width: 1240 }}>
        <div style={useRise(18, 12, 2)}>
          <Label>one channel, at its own leverage</Label>
          <div style={{ fontSize: 34, marginTop: 16, color: C.ink }}>@{CHANNEL.handle}</div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 34 }}>
          {Array.from({ length: CHANNEL.closed }).map((_, i) => {
            const on = interpolate(frame - 10 - i * 1.6, [0, 8], [0, 1], clamp);
            const dead = i < CHANNEL.liquidated;
            return <div key={i} style={{ width: 46, height: 92, background: dead ? `rgba(255,82,82,${0.22 + on * 0.6})` : `rgba(61,255,122,${0.14 + on * 0.34})`, border: `1px solid ${dead ? "#5a2020" : "#1d3d27"}` }} />;
          })}
        </div>
        <div style={{ display: "flex", gap: 100, marginTop: 40 }}>
          <div>
            <div style={{ fontSize: 92, lineHeight: 1, color: C.danger }}>
              {CHANNEL.liquidated}<span style={{ fontSize: 40, color: C.muted }}> / {CHANNEL.closed}</span>
            </div>
            <div style={{ fontSize: 12, letterSpacing: "0.16em", color: C.dim, marginTop: 12, textTransform: "uppercase" }}>liquidated at the stated leverage</div>
          </div>
          <div>
            <div style={{ fontSize: 92, lineHeight: 1, color: C.lens }}>{CHANNEL.tp1}</div>
            <div style={{ fontSize: 12, letterSpacing: "0.16em", color: C.dim, marginTop: 12, textTransform: "uppercase" }}>reached TP1</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 61.7-66.1: scale
const ScaleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const names = Array.from({ length: 36 }).map((_, i) => `@ch_${(i * 53) % 211}`);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ position: "absolute", inset: 0, opacity: 0.16, transform: `translateY(${-interpolate(frame, [0, f(4.4)], [0, 120], clamp)}px)` }}>
        {Array.from({ length: 3 }).map((_, c) => (
          <div key={c} style={{ display: "flex", gap: 40, justifyContent: "center", padding: "10px 0", fontSize: 15, color: C.muted }}>
            {names.slice(c * 12, c * 12 + 12).map((n) => (
              <span key={n}>{n}</span>
            ))}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 110 }}>
        {[
          [SCALE.channels, "public channels"],
          [SCALE.calls, "calls read"],
          [SCALE.graded, "graded on candles"],
        ].map(([n, l], i) => (
          <div key={String(l)} style={useRise(20, 14, i * 8)}>
            <div style={{ fontSize: 132, lineHeight: 1, color: i === 2 ? C.lens : C.ink }}>{n as number}</div>
            <div style={{ fontSize: 12, letterSpacing: "0.18em", color: C.dim, marginTop: 12, textTransform: "uppercase" }}>{l as string}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// 66.4-71.1: the tape, replayed
const MethodScene: React.FC = () => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [6, 48], [0, 1], { ...clamp, easing: ease });
  const bars = Array.from({ length: 52 }).map((_, i) => {
    const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    return { h: 40 + r * 170, up: r > 0.42 };
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ width: 1420 }}>
        <Label>checked against the market, not the caller recap</Label>
        <div style={{ position: "relative", height: 300, marginTop: 30, borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "flex-end", gap: 6 }}>
          {bars.map((b, i) => {
            const on = i / bars.length < draw;
            return <div key={i} style={{ flex: 1, height: on ? b.h : 0, background: b.up ? "rgba(61,255,122,0.5)" : "rgba(255,82,82,0.3)", borderTop: `1px solid ${b.up ? C.lens : "#5a2020"}` }} />;
          })}
          <div style={{ position: "absolute", left: "64%", top: 0, bottom: 0, width: 2, background: `rgba(255,82,82,${0.2 + draw * 0.6})` }} />
          <div style={{ position: "absolute", left: "64%", bottom: -30, fontSize: 14, letterSpacing: "0.12em", color: "#ff8f8f" }}>STOP</div>
          <div style={{ position: "absolute", left: "72%", top: 0, bottom: 0, width: 2, background: `rgba(61,255,122,${0.2 + draw * 0.7})` }} />
          <div style={{ position: "absolute", left: "72%", top: -30, fontSize: 14, letterSpacing: "0.12em", color: C.lens }}>TP1</div>
        </div>
        <div style={{ marginTop: 30, fontSize: 22, color: C.muted }}>stored the moment it is seen, replayed on Hyperliquid candles, fees charged both sides</div>
      </div>
    </AbsoluteFill>
  );
};

// 71.7-78.3: a price feed versus a decision
const DiffScene: React.FC = () => {
  const frame = useCurrentFrame();
  const split = interpolate(frame, [8, 30], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 60, width: 1560, alignItems: "center" }}>
        <div style={{ opacity: 1 - split * 0.6, transform: `translateY(${(1 - useIn(14, 2)) * 18}px)` }}>
          <Label>a price feed</Label>
          <div style={{ marginTop: 18, height: 230, border: `1px solid ${C.line}`, display: "flex", alignItems: "flex-end", gap: 4, padding: 14 }}>
            {Array.from({ length: 46 }).map((_, i) => {
              const r = Math.abs(Math.sin(i * 3.7));
              return <div key={i} style={{ flex: 1, height: `${18 + r * 170}px`, background: i % 3 === 0 ? "rgba(255,82,82,0.28)" : "rgba(61,255,122,0.2)" }} />;
            })}
          </div>
          <div style={{ marginTop: 16, fontSize: 22, color: C.dim }}>what the market did</div>
        </div>
        <div style={useRise(18, 14, 14)}>
          <Label>caller id</Label>
          <div style={{ marginTop: 18, border: `1px solid rgba(61,255,122,0.3)`, padding: "22px 24px", background: "#050805" }}>
            <div style={{ fontSize: 26, color: C.lens }}>@valuealphacrypto</div>
            <div style={{ fontSize: 19, color: C.muted, marginTop: 12 }}>65 calls graded · 73% hit TP1 · +0.21R</div>
            <div style={{ fontSize: 19, color: C.muted, marginTop: 6 }}>entry still takeable · stop 70.96</div>
            <div style={{ fontSize: 19, color: C.ink, marginTop: 16 }}>answer or decline</div>
          </div>
          <div style={{ marginTop: 16, fontSize: 22, color: C.muted }}>whether to answer</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 78.6-86.4: your risk, not theirs
const RiskScene: React.FC = () => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [10, 46], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Room />
      <div style={{ width: 1320 }}>
        <Label>your risk, not the caller's</Label>
        <div style={{ display: "flex", gap: 60, alignItems: "flex-end", marginTop: 32 }}>
          <div>
            <div style={{ fontSize: 112, lineHeight: 1, color: C.ink }}>1<span style={{ fontSize: 48 }}>%</span></div>
            <div style={{ fontSize: 12, letterSpacing: "0.16em", color: C.dim, marginTop: 12, textTransform: "uppercase" }}>of the account</div>
          </div>
          <div style={{ fontSize: 34, color: C.dim, paddingBottom: 30 }}>not</div>
          <div style={{ opacity: 0.4 }}>
            <div style={{ fontSize: 112, lineHeight: 1, color: C.dim }}>20<span style={{ fontSize: 48 }}>x</span></div>
            <div style={{ fontSize: 12, letterSpacing: "0.16em", color: C.dim, marginTop: 12, textTransform: "uppercase" }}>the caller's leverage</div>
          </div>
        </div>
        <div style={{ marginTop: 50 }}>
          <div style={{ height: 18, background: "#5a4a22", width: `${8 + grow * 9}%` }} />
          <div style={{ height: 18, background: "#1b6b39", width: `${8 + grow * 64}%`, marginTop: 16 }} />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontSize: 17, color: C.muted }}>
            <span>stop 0.67</span>
            <span style={{ color: C.lens }}>liquidation 9.96 away, 14.9x the stop</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 86.7-end: close on the product
const EndScene: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = 0.5 + Math.sin(frame / 9) * 0.5;
  return (
    <AbsoluteFill>
      <Room />
      <Wearer scale={0.95} x={120} y={300} progress={1} hand={0} dim={0.9} />
      <div style={{ position: "absolute", right: 150, top: 250 }}>
        <Lens lines={INCOMING} scale={1.9} glow={glow} />
        <div style={{ marginTop: 40, textAlign: "left" }}>
          <div style={{ fontSize: 56, color: C.ink }}>
            CALLER <span style={{ color: C.lens }}>ID</span>
          </div>
          <div style={{ marginTop: 12, fontSize: 22, color: C.muted }}>Screen the call before you take the trade.</div>
          <div style={{ marginTop: 22, display: "flex", gap: 22, fontSize: 15, color: C.dim }}>
            <span>github.com/kamalbuilds/caller-id</span>
            <span style={{ color: C.lens }}>/try</span>
            <span>testnet</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Chrome: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 40, left: 64, fontSize: 14, letterSpacing: "0.34em", color: "rgba(233,233,236,0.42)" }}>
        CALLER<span style={{ color: C.lens }}>ID</span>
      </div>
      <div style={{ position: "absolute", top: 42, right: 64, fontSize: 11, letterSpacing: "0.22em", color: "rgba(139,139,147,0.5)" }}>
        EVEN G2 · HYPERLIQUID TESTNET
      </div>
      <div style={{ position: "absolute", left: 0, bottom: 0, height: 2, width: `${(frame / durationInFrames) * 100}%`, background: "rgba(61,255,122,0.3)" }} />
    </AbsoluteFill>
  );
};

const Vignette: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(0,0,0,0.62) 100%)" }} />
);

export const Film: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily: MONO, color: C.ink }}>
      <Audio src={staticFile("narration.wav")} />
      <Beat from={T.l01[0]} to={T.l02[0]}>
        <OpenScene />
      </Beat>
      <Beat from={T.l02[0]} to={T.l03[0]}>
        <LogWallScene />
      </Beat>
      <Beat from={T.l03[0]} to={T.l04[0]}>
        <WearScene />
      </Beat>
      <Beat from={T.l04[0]} to={T.l05[0]}>
        <PovScene />
      </Beat>
      <Beat from={T.l05[0]} to={T.l06[0]} fade={4}>
        <CallerScene />
      </Beat>
      <Beat from={T.l06[0]} to={T.l07[0]}>
        <RecordScene />
      </Beat>
      <Beat from={T.l07[0]} to={T.l08[0]}>
        <EntryScene />
      </Beat>
      <Beat from={T.l08[0]} to={T.l09[0]}>
        <OrderScene />
      </Beat>
      <Beat from={T.l09[0]} to={T.l10[0]} fade={3}>
        <TapScene />
      </Beat>
      <Beat from={T.l10[0]} to={T.l11[0]}>
        <BracketScene />
      </Beat>
      <Beat from={T.l11[0]} to={T.l12[0]}>
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
          <Room />
          <div style={{ display: "flex", gap: 60, alignItems: "center", width: 1720 }}>
            <Lens
              lines={["FILLED", "SHORT SOL  @valuealphacrypto", `fill ${FILL.px}  oid ${FILL.oid}`, "stop 70.96  TP1 69.79  6x", "dismiss"]}
              scale={1.7}
              highlight={[0]}
              glow={0.8}
            />
            <div style={{ width: 760 }}>
              <Label>hyperliquid testnet, the same tap</Label>
              <div style={{ marginTop: 18 }}>
                {([["FILL", FILL.px, "0.31 SOL sold, order 66161771175"], ["STOP", "70.96", "reduce only, resting, order 66161771176"], ["TP1", "69.79", "reduce only, resting, order 66161771177"], ["LIQUIDATION", FILL.liq, "8.1 times further than the stop"]] as [string, string, string][]).map(([k, v, note], i) => (
                  <div key={k} style={{ display: "flex", gap: 16, alignItems: "baseline", padding: "11px 0", borderBottom: `1px solid ${C.line}`, opacity: useIn(10, 8 + i * 6) }}>
                    <div style={{ width: 150, fontSize: 12, letterSpacing: "0.14em", color: C.dim }}>{k}</div>
                    <div style={{ fontSize: 28, color: k === "LIQUIDATION" ? C.muted : C.ink }}>{v}</div>
                    <div style={{ fontSize: 13, color: C.muted }}>{note}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </AbsoluteFill>
      </Beat>
      <Beat from={T.l12[0]} to={T.l13[0]}>
        <VoicemailScene />
      </Beat>
      <Beat from={T.l13[0]} to={T.l14[0]}>
        <ReasonsScene />
      </Beat>
      <Beat from={T.l14[0]} to={T.l15[0]}>
        <ChannelScene />
      </Beat>
      <Beat from={T.l15[0]} to={T.l16[0]}>
        <ScaleScene />
      </Beat>
      <Beat from={T.l16[0]} to={T.l18[0]}>
        <MethodScene />
      </Beat>
      <Beat from={T.l18[0]} to={T.l19[0]}>
        <DiffScene />
      </Beat>
      <Beat from={T.l19[0]} to={T.l17[0]}>
        <RiskScene />
      </Beat>
      <Sequence from={f(T.l17[0])} durationInFrames={durationInFrames - f(T.l17[0])}>
        <EndScene />
      </Sequence>
      <Chrome />
      <Vignette />
    </AbsoluteFill>
  );
};
