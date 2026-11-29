import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, MONO } from "./theme";
import { CALL, CHANNEL, f, POST, SCALE, T, VM } from "./data";

const HAS_FILL = false; // flipped on when a funded testnet bracket has been placed and captured

const ease = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const useIn = (frames = 12, delay = 0): number => {
  const frame = useCurrentFrame();
  return interpolate(frame - delay, [0, frames], [0, 1], { ...clamp, easing: ease });
};

const useRise = (distance = 24, frames = 14, delay = 0): React.CSSProperties => {
  const p = useIn(frames, delay);
  return { opacity: p, transform: `translateY(${(1 - p) * distance}px)` };
};

const Label: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ fontSize: 15, letterSpacing: "0.28em", color: C.dim, textTransform: "uppercase", ...style }}>{children}</div>
);

const Beat: React.FC<{ from: number; to: number; children: React.ReactNode; fade?: number }> = ({ from, to, children, fade = 8 }) => {
  const frame = useCurrentFrame();
  const local = frame - f(from);
  const out = f(to) - f(from);
  const opacity = interpolate(local, [0, fade, out - 6, out], [0, 1, 1, 0], clamp);
  return (
    <Sequence from={f(from)} durationInFrames={out} layout="none">
      <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>
    </Sequence>
  );
};

const LensCard: React.FC<{
  lines: string[];
  highlight?: number[];
  scale?: number;
  style?: React.CSSProperties;
  glow?: number;
}> = ({ lines, highlight = [], scale = 2.4, style, glow = 0 }) => (
  <div
    style={{
      width: 576 * scale,
      height: 288 * scale,
      backgroundColor: "#000",
      border: `1px solid ${glow > 0 ? `rgba(61,255,122,${0.25 + glow * 0.5})` : C.line}`,
      boxShadow: `0 0 ${60 + glow * 80}px rgba(61,255,122,${0.06 + glow * 0.16}), inset 0 0 ${40 + glow * 40}px rgba(61,255,122,${0.03 + glow * 0.06})`,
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
          textShadow: `0 0 ${12 * scale * 0.5}px rgba(61,255,122,0.35)`,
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

const INCOMING = [
  "INCOMING  @valuealphacrypto",
  "SHORT ETH  entry 1622.06  stop 1661.08 ours",
  "TP 1593 / 1575.5",
  "TP1 73%  +0.2R avg  65 calls",
  "TAKEABLE -0.93%",
  "risk 1%  2.57 ETH  3x  liq 2130.4",
  "answer / decline",
];

const VOICEMAIL = [
  `VOICEMAIL  ${SCALE.channels > 0 ? 379 : 0}`,
  ...VM.map((v) => `@${v.handle.slice(0, 34)} ${v.side === "LONG" ? "L" : "S"} ${v.coin} ${v.reason}`),
  "swipe down to ring the newest",
];

const TelegramPost: React.FC<{ compact?: boolean; dim?: number }> = ({ compact = false, dim = 1 }) => (
  <div
    style={{
      width: compact ? 420 : 760,
      backgroundColor: "#101014",
      border: `1px solid ${C.line}`,
      borderRadius: 10,
      padding: compact ? "14px 18px" : "22px 26px",
      opacity: dim,
      transition: "none",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: compact ? 8 : 14 }}>
      <div style={{ width: compact ? 22 : 30, height: compact ? 22 : 30, borderRadius: "50%", background: "#1d3d27", border: `1px solid ${C.lens}`, color: C.lens, display: "flex", alignItems: "center", justifyContent: "center", fontSize: compact ? 11 : 13 }}>
        K
      </div>
      <div style={{ fontSize: compact ? 13 : 16, color: C.ink }}>@{POST.handle}</div>
      <div style={{ fontSize: compact ? 11 : 13, color: C.dim, marginLeft: "auto" }}>{POST.time}</div>
    </div>
    <pre style={{ margin: 0, fontFamily: MONO, fontSize: compact ? 12 : 17, lineHeight: compact ? 1.5 : 1.65, color: "#d7d7db", whiteSpace: "pre-wrap" }}>
      {compact ? "#ETH/USDT  LONG 10x\nEntry 1611.12  Stop 1498.34" : POST.text}
    </pre>
  </div>
);

const OpenScene: React.FC = () => {
  const frame = useCurrentFrame();
  const push = interpolate(frame, [0, f(5.4)], [0, -40], clamp);
  const dim = interpolate(frame, [f(4.3), f(5.6)], [1, 0.25], clamp);
  const ring = spring({ frame: frame - f(3.4), fps: 30, config: { damping: 12, mass: 0.7 } });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ transform: `translate(${push}px, ${push * 0.3}px)`, ...useRise(30, 14, 4) }}>
        <TelegramPost dim={dim} />
      </div>
      <div style={{ position: "absolute", right: 150, top: 470, opacity: interpolate(frame, [f(4.2), f(5.2)], [0, 1], clamp) }}>
        {[0, 1, 2].map((i) => {
          const p = interpolate(ring, [0, 1], [0, 1]);
          const delayed = Math.max(0, p - i * 0.18);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                width: 120 + delayed * 260,
                height: 120 + delayed * 260,
                border: `1px solid rgba(61,255,122,${0.5 - i * 0.14})`,
                borderRadius: "50%",
                left: -(120 + delayed * 260) / 2,
                top: -(120 + delayed * 260) / 2,
              }}
            />
          );
        })}
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.lens, position: "absolute", left: -4, top: -4 }} />
      </div>
    </AbsoluteFill>
  );
};

const RecordGapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const slide = interpolate(frame, [0, 16], [40, 0], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 90, flexDirection: "row" }}>
      <div style={{ opacity: 0.55, transform: `translateX(${-slide}px)` }}>
        <TelegramPost compact />
      </div>
      <div style={{ width: 520, ...useRise(20, 14, 10) }}>
        <Label>caller record</Label>
        <div style={{ display: "flex", gap: 54, marginTop: 22 }}>
          {[
            ["calls", "--"],
            ["hit TP1", "--"],
            ["avg R", "--"],
          ].map(([k, v]) => (
            <div key={k}>
              <div style={{ fontSize: 54, color: C.dim, lineHeight: 1 }}>{v}</div>
              <div style={{ fontSize: 12, letterSpacing: "0.14em", color: C.dim, marginTop: 10, textTransform: "uppercase" }}>{k}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 34, fontSize: 19, color: C.muted, lineHeight: 1.5 }}>
          The post tells you the entry.
          <br />
          Nothing tells you how their last calls went.
        </div>
      </div>
    </AbsoluteFill>
  );
};

const TitleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const letters = "CALLER ID".split("");
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 6 }}>
        {letters.map((ch, i) => {
          const p = interpolate(frame, [i * 2.2, i * 2.2 + 12], [0, 1], { ...clamp, easing: ease });
          return (
            <span
              key={i}
              style={{
                fontSize: 132,
                letterSpacing: "0.06em",
                fontWeight: 500,
                color: i > 6 ? C.lens : C.ink,
                opacity: p,
                transform: `translateY(${(1 - p) * 26}px)`,
                display: "inline-block",
              }}
            >
              {ch === " " ? "\u00A0" : ch}
            </span>
          );
        })}
      </div>
      <div style={{ marginTop: 22, fontSize: 22, color: C.muted, letterSpacing: "0.22em", ...useRise(14, 14, 26) }}>ON EVEN G2</div>
    </AbsoluteFill>
  );
};

const RingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = 0.5 + Math.sin(frame / 9) * 0.5;
  const slide = interpolate(frame, [0, 18], [70, 0], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ transform: `translateY(${slide}px)` }}>
        <LensCard lines={INCOMING} scale={3} glow={glow} />
      </div>
      <div style={{ position: "absolute", left: 96, bottom: 92, ...useRise(18, 14, 8) }}>
        <Label>a call lands in a channel you follow</Label>
        <div style={{ marginTop: 10, fontSize: 17, color: C.muted }}>read from the public preview. no bot, no login, no key.</div>
      </div>
    </AbsoluteFill>
  );
};

const CallerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 22], [1.0, 1.12], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 576 * 2.6, height: 288 * 2.6, overflow: "hidden", position: "relative" }}>
        <div style={{ transform: `scale(${2.6 * zoom})`, transformOrigin: "0 0", position: "absolute", left: 0, top: -14 }}>
          <LensCard lines={INCOMING} scale={1} highlight={[0, 1]} glow={0.5} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 96, bottom: 92, ...useRise(16, 12, 6) }}>
        <Label>who is calling, and what they said</Label>
      </div>
    </AbsoluteFill>
  );
};

const Counter: React.FC<{ to: number; decimals?: number; prefix?: string; suffix?: string; delay?: number }> = ({
  to,
  decimals = 0,
  prefix = "",
  suffix = "",
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame - delay, [0, 26], [0, 1], { ...clamp, easing: ease });
  const value = (to * p).toFixed(decimals);
  return (
    <span>
      {prefix}
      {value}
      {suffix}
    </span>
  );
};

const RecordScene: React.FC = () => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 18], [2.2, 1.8], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 70 }}>
      <LensCard lines={INCOMING} scale={scale} highlight={[3]} />
      <div style={{ width: 520 }}>
        <Label>their record</Label>
        <div style={{ display: "flex", gap: 44, marginTop: 24 }}>
          <div>
            <div style={{ fontSize: 64, color: C.ink, lineHeight: 1 }}>
              <Counter to={CALL.calls} />
            </div>
            <div style={{ fontSize: 12, letterSpacing: "0.14em", color: C.dim, marginTop: 10, textTransform: "uppercase" }}>calls graded</div>
          </div>
          <div>
            <div style={{ fontSize: 64, color: C.lens, lineHeight: 1 }}>
              <Counter to={73} suffix="%" />
            </div>
            <div style={{ fontSize: 12, letterSpacing: "0.14em", color: C.dim, marginTop: 10, textTransform: "uppercase" }}>hit TP1</div>
          </div>
          <div>
            <div style={{ fontSize: 64, color: C.lens, lineHeight: 1 }}>
              <Counter to={0.21} decimals={2} prefix="+" suffix="R" />
            </div>
            <div style={{ fontSize: 12, letterSpacing: "0.14em", color: C.dim, marginTop: 10, textTransform: "uppercase" }}>avg result</div>
          </div>
        </div>
        <div style={{ marginTop: 30, fontSize: 17, color: C.muted, lineHeight: 1.6 }}>Replayed on Hyperliquid candles, after fees.</div>
      </div>
    </AbsoluteFill>
  );
};

const EntryScene: React.FC = () => {
  const frame = useCurrentFrame();
  const sweep = interpolate(frame, [4, 22], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 34 }}>
      <LensCard lines={INCOMING} scale={2.6} highlight={[4]} />
      <div style={{ width: 576 * 2.6, height: 2, background: C.line, position: "relative", marginTop: -38 }}>
        <div style={{ position: "absolute", left: 0, top: 0, height: 2, width: `${sweep * 100}%`, background: C.lens }} />
      </div>
      <div style={{ display: "flex", gap: 90, fontSize: 17, color: C.muted, ...useRise(14, 12, 10) }}>
        <span>entry {CALL.entry}</span>
        <span style={{ color: C.lens }}>still takeable now</span>
      </div>
    </AbsoluteFill>
  );
};

const OrderScene: React.FC = () => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [10, 40], [0, 1], { ...clamp, easing: ease });
  const stopW = 6 + 8 * grow;
  const liqW = 6 + 62 * grow;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 80 }}>
      <LensCard lines={INCOMING} scale={2.2} highlight={[5]} />
      <div style={{ width: 560 }}>
        <Label>sized to your risk</Label>
        <div style={{ fontSize: 46, marginTop: 16, color: C.ink }}>
          {CALL.riskUsd} USD at risk
        </div>
        <div style={{ fontSize: 17, color: C.muted, marginTop: 8 }}>
          {CALL.size} ETH at {CALL.leverage}x isolated
        </div>
        <div style={{ marginTop: 34 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, letterSpacing: "0.12em", color: C.dim, textTransform: "uppercase" }}>
            <span>stop {CALL.stopGap}</span>
            <span>liquidation {CALL.liqGap}</span>
          </div>
          <div style={{ marginTop: 10, height: 96, borderLeft: `1px solid ${C.line}`, position: "relative" }}>
            <div style={{ position: "absolute", top: 14, left: 0, height: 20, width: `${stopW}%`, background: "#5a4a22" }} />
            <div style={{ position: "absolute", top: 54, left: 0, height: 20, width: `${liqW}%`, background: "#1b6b39" }} />
          </div>
          <div style={{ marginTop: 10, fontSize: 18, color: C.muted }}>
            liquidation sits <span style={{ color: C.lens }}>{CALL.multiple}x</span> further than the stop
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const TapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const ripple = interpolate(frame, [4, 20], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ opacity: 0.5 }}>
        <LensCard lines={INCOMING} scale={2.2} />
      </div>
      <div style={{ position: "absolute", left: "50%", top: "50%" }}>
        <div
          style={{
            width: 60 + ripple * 320,
            height: 60 + ripple * 320,
            border: `2px solid rgba(61,255,122,${0.9 - ripple * 0.85})`,
            borderRadius: "50%",
            transform: "translate(-50%, -50%)",
          }}
        />
      </div>
      <div style={{ position: "absolute", bottom: 120, fontSize: 26, letterSpacing: "0.3em", color: C.lens, opacity: ripple }}>
        TAP
      </div>
    </AbsoluteFill>
  );
};

const BracketScene: React.FC = () => {
  const rows = [
    { k: "ENTRY", v: `${CALL.entry}`, note: "IOC, 0.5% through the book" },
    { k: "STOP", v: `${CALL.stop}`, note: "reduce only, market trigger" },
    { k: "TP1", v: "1593", note: "reduce only, market trigger" },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 900 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Label>one bracket</Label>
          <div style={{ fontSize: 13, letterSpacing: "0.16em", color: C.lens, border: `1px solid #2a3a2c`, padding: "4px 10px", borderRadius: 3 }}>
            HYPERLIQUID TESTNET
          </div>
        </div>
        <div style={{ marginTop: 26, borderTop: `1px solid ${C.line}` }}>
          {rows.map((r, i) => (
            <div key={r.k} style={{ display: "grid", gridTemplateColumns: "140px 220px 1fr", alignItems: "center", gap: 20, padding: "22px 0", borderBottom: `1px solid ${C.line}`, ...useRise(18, 12, 8 + i * 8) }}>
              <div style={{ fontSize: 13, letterSpacing: "0.16em", color: C.dim }}>{r.k}</div>
              <div style={{ fontSize: 34, color: C.ink }}>{r.v}</div>
              <div style={{ fontSize: 15, color: C.muted }}>{r.note}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 26, fontSize: 17, color: C.muted, ...useRise(14, 12, 34) }}>
          Placed together, from one tap on the lens. A fill whose stop the exchange rejects is closed at once and reported.
        </div>
      </div>
    </AbsoluteFill>
  );
};

const PlacedScene: React.FC = () => {
  const frame = useCurrentFrame();
  const collapse = interpolate(frame, [4, 30], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1040 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Label>entry, stop and target in one action</Label>
          <div style={{ fontSize: 13, letterSpacing: "0.16em", color: C.lens, border: `1px solid #2a3a2c`, padding: "4px 10px", borderRadius: 3 }}>
            HYPERLIQUID TESTNET
          </div>
        </div>
        <div style={{ marginTop: 30, display: "flex", alignItems: "center", gap: 26 }}>
          <div style={{ fontSize: 22, letterSpacing: "0.18em", color: C.lens, opacity: collapse }}>PLACED</div>
          <div style={{ flex: 1, height: 1, background: `rgba(61,255,122,${0.2 + collapse * 0.5})` }} />
          <div style={{ fontSize: 15, color: C.dim, opacity: collapse }}>one tap</div>
        </div>
        <div style={{ marginTop: 34, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18 }}>
          {[
            ["ENTRY", CALL.entry, "fills or expires, never rests half"],
            ["STOP", CALL.stop, "reduce only, market trigger"],
            ["TP1", "1593", "reduce only, market trigger"],
          ].map(([k, v, note], i) => (
            <div key={k} style={{ border: `1px solid ${C.line}`, padding: "20px 22px", opacity: interpolate(frame - 10 - i * 6, [0, 12], [0, 1], clamp) }}>
              <div style={{ fontSize: 12, letterSpacing: "0.16em", color: C.dim }}>{k}</div>
              <div style={{ fontSize: 40, marginTop: 8, color: C.ink }}>{v}</div>
              <div style={{ fontSize: 13, color: C.muted, marginTop: 8, lineHeight: 1.5 }}>{note}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 30, fontSize: 18, color: C.muted, ...useRise(14, 12, 36) }}>
          A fill whose stop the exchange rejects is closed at once and reported. Never shown as a protected position.
        </div>
      </div>
    </AbsoluteFill>
  );
};

const FillScene: React.FC = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <LensCard
      lines={["FILLED", "SHORT ETH  @valuealphacrypto", "fill 1622.06  oid 4211883", "stop 1661.08  TP1 1593  3x", "dismiss"]}
      scale={2}
      highlight={[0]}
      glow={0.8}
    />
  </AbsoluteFill>
);

const VoicemailScene: React.FC = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <LensCard lines={VOICEMAIL} scale={2} highlight={[0]} />
  </AbsoluteFill>
);

const ReasonsScene: React.FC = () => {
  const rows = [
    { k: "missed", d: "the move is already past the halfway point to TP1" },
    { k: "chasing", d: "price has run past the entry, so taking it here is chasing" },
    { k: "unproven", d: "too few closed calls to prove a record" },
    { k: "risk cap", d: "no safe order fits, so nothing is sent" },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1000 }}>
        <Label>everything else goes to voicemail</Label>
        <div style={{ marginTop: 24 }}>
          {rows.map((r, i) => (
            <div key={r.k} style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 30, alignItems: "center", padding: "24px 0", borderBottom: `1px solid ${C.line}`, ...useRise(16, 12, 6 + i * 7) }}>
              <div style={{ fontSize: 13, letterSpacing: "0.1em", color: i === 0 ? "#ff8f8f" : i === 1 ? C.warn : C.dim, border: `1px solid ${i === 0 ? "#3a1f22" : i === 1 ? "#4a3a1c" : C.line}`, padding: "4px 9px", borderRadius: 3, justifySelf: "start" }}>
                {r.k}
              </div>
              <div style={{ fontSize: 26, color: C.muted }}>{r.d}</div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ChannelScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 980 }}>
        <div style={{ ...useRise(18, 12, 2) }}>
          <Label>one channel, its own leverage</Label>
          <div style={{ fontSize: 30, marginTop: 14, color: C.ink }}>@{CHANNEL.handle}</div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 30 }}>
          {Array.from({ length: CHANNEL.closed }).map((_, i) => {
            const on = interpolate(frame - 10 - i * 1.6, [0, 8], [0, 1], clamp);
            const dead = i < CHANNEL.liquidated;
            return (
              <div
                key={i}
                style={{
                  width: 40,
                  height: 74,
                  background: dead ? `rgba(255,82,82,${0.25 + on * 0.55})` : `rgba(61,255,122,${0.18 + on * 0.32})`,
                  border: `1px solid ${dead ? "#5a2020" : "#1d3d27"}`,
                }}
              />
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 80, marginTop: 36 }}>
          <div>
            <div style={{ fontSize: 74, lineHeight: 1, color: C.danger }}>
              <Counter to={CHANNEL.liquidated} delay={8} />
              <span style={{ fontSize: 34, color: C.muted }}> / {CHANNEL.closed}</span>
            </div>
            <div style={{ fontSize: 12, letterSpacing: "0.14em", color: C.dim, marginTop: 10, textTransform: "uppercase" }}>liquidated at the stated leverage</div>
          </div>
          <div>
            <div style={{ fontSize: 74, lineHeight: 1, color: C.lens }}>
              <Counter to={CHANNEL.tp1} delay={14} />
            </div>
            <div style={{ fontSize: 12, letterSpacing: "0.14em", color: C.dim, marginTop: 10, textTransform: "uppercase" }}>reached TP1</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ScaleScene: React.FC = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <div style={{ display: "flex", gap: 100 }}>
      {[
        { n: SCALE.channels, l: "public channels" },
        { n: SCALE.calls, l: "calls read" },
        { n: SCALE.graded, l: "graded on candles" },
      ].map((s, i) => (
        <div key={s.l} style={useRise(20, 14, i * 8)}>
          <div style={{ fontSize: 124, lineHeight: 1, color: i === 2 ? C.lens : C.ink }}>
            <Counter to={s.n} delay={i * 6} />
          </div>
          <div style={{ fontSize: 12, letterSpacing: "0.16em", color: C.dim, marginTop: 12, textTransform: "uppercase" }}>{s.l}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

const MethodScene: React.FC = () => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [6, 46], [0, 1], { ...clamp, easing: ease });
  const bars = Array.from({ length: 46 }).map((_, i) => {
    const seed = Math.sin(i * 12.9898) * 43758.5453;
    const r = seed - Math.floor(seed);
    return { h: 40 + r * 150, up: r > 0.45 };
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1180 }}>
        <Label>checked against the market</Label>
        <div style={{ position: "relative", height: 260, marginTop: 26, borderBottom: `1px solid ${C.line}` }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: "100%" }}>
            {bars.map((b, i) => {
              const on = i / bars.length < draw;
              return (
                <div
                  key={i}
                  style={{
                    width: 18,
                    height: on ? b.h : 0,
                    background: b.up ? "rgba(61,255,122,0.55)" : "rgba(255,82,82,0.35)",
                    borderTop: `1px solid ${b.up ? C.lens : "#5a2020"}`,
                  }}
                />
              );
            })}
          </div>
          <div style={{ position: "absolute", left: `${(30 / 46) * 100}%`, top: 0, bottom: 0, width: 2, background: `rgba(255,82,82,${0.15 + draw * 0.6})` }} />
          <div style={{ position: "absolute", left: `${(30 / 46) * 100 - 2}%`, bottom: -26, fontSize: 13, letterSpacing: "0.12em", color: "#ff8f8f", opacity: draw }}>STOP</div>
          <div style={{ position: "absolute", left: `${(34 / 46) * 100}%`, top: 0, bottom: 0, width: 2, background: `rgba(61,255,122,${0.2 + draw * 0.7})` }} />
          <div style={{ position: "absolute", left: `${(34 / 46) * 100 - 2}%`, top: -26, fontSize: 13, letterSpacing: "0.12em", color: C.lens, opacity: draw }}>TP1</div>
        </div>
        <div style={{ marginTop: 24, fontSize: 19, color: C.muted, ...useRise(14, 12, 30) }}>
          Each call is stored the moment it is seen and replayed on Hyperliquid candles. Not on the caller recap.
        </div>
      </div>
    </AbsoluteFill>
  );
};

const DiffScene: React.FC = () => {
  const frame = useCurrentFrame();
  const split = interpolate(frame, [8, 30], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56, width: 1440, alignItems: "center" }}>
        <div style={{ opacity: 1 - split * 0.55, ...useRise(18, 14, 2) }}>
          <Label>a price feed</Label>
          <div style={{ marginTop: 18, height: 190, border: `1px solid ${C.line}`, display: "flex", alignItems: "flex-end", gap: 4, padding: 12 }}>
            {Array.from({ length: 40 }).map((_, i) => {
              const r = Math.abs(Math.sin(i * 3.7));
              return <div key={i} style={{ flex: 1, height: `${20 + r * 140}px`, background: i % 3 === 0 ? "rgba(255,82,82,0.3)" : "rgba(61,255,122,0.22)" }} />;
            })}
          </div>
          <div style={{ marginTop: 16, fontSize: 20, color: C.dim }}>what the market did</div>
        </div>
        <div style={{ ...useRise(18, 14, 14) }}>
          <Label>caller id</Label>
          <div style={{ marginTop: 18, border: `1px solid ${C.lens}33`, padding: "18px 20px", background: "#050805" }}>
            <div style={{ fontSize: 24, color: C.lens }}>@valuealphacrypto</div>
            <div style={{ fontSize: 18, color: C.muted, marginTop: 10 }}>65 calls graded · 73% hit TP1 · +0.21R</div>
            <div style={{ fontSize: 18, color: C.muted, marginTop: 6 }}>entry still takeable · stop 1661.08</div>
            <div style={{ fontSize: 18, color: C.ink, marginTop: 14 }}>answer or decline</div>
          </div>
          <div style={{ marginTop: 16, fontSize: 20, color: C.muted }}>whether to answer</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const RiskScene: React.FC = () => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [10, 42], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1180 }}>
        <Label>your risk, not the caller's</Label>
        <div style={{ display: "flex", gap: 56, alignItems: "flex-end", marginTop: 30 }}>
          <div>
            <div style={{ fontSize: 92, lineHeight: 1, color: C.ink }}>1<span style={{ fontSize: 44 }}>%</span></div>
            <div style={{ fontSize: 12, letterSpacing: "0.14em", color: C.dim, marginTop: 10, textTransform: "uppercase" }}>of the account</div>
          </div>
          <div style={{ fontSize: 30, color: C.dim, paddingBottom: 26 }}>not</div>
          <div style={{ opacity: 0.45 }}>
            <div style={{ fontSize: 92, lineHeight: 1, color: C.dim }}>20<span style={{ fontSize: 44 }}>x</span></div>
            <div style={{ fontSize: 12, letterSpacing: "0.14em", color: C.dim, marginTop: 10, textTransform: "uppercase" }}>the caller's leverage</div>
          </div>
        </div>
        <div style={{ marginTop: 44 }}>
          <div style={{ height: 14, background: "#5a4a22", width: `${8 + grow * 8}%` }} />
          <div style={{ height: 14, background: "#1b6b39", width: `${8 + grow * 62}%`, marginTop: 14 }} />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontSize: 14, color: C.muted }}>
            <span>stop {CALL.stopGap}</span>
            <span style={{ color: C.lens }}>liquidation {CALL.liqGap} away, {CALL.multiple}x the stop</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const EndScene: React.FC = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <div style={{ ...useRise(18, 16, 0), textAlign: "center" }}>
      <div style={{ fontSize: 88, letterSpacing: "0.06em", color: C.ink }}>
        CALLER <span style={{ color: C.lens }}>ID</span>
      </div>
      <div style={{ marginTop: 20, fontSize: 24, color: C.muted }}>Screen the call before you take the trade.</div>
      <div style={{ marginTop: 40, display: "flex", gap: 26, justifyContent: "center", fontSize: 15, color: C.dim }}>
        <span>github.com/kamalbuilds/caller-id</span>
        <span style={{ color: C.lens }}>/try</span>
        <span>Hyperliquid testnet</span>
      </div>
      <div style={{ marginTop: 46, display: "flex", justifyContent: "center", opacity: 0.55 }}>
        <Img src={staticFile("try-top.png")} style={{ width: 760, border: `1px solid ${C.line}` }} />
      </div>
    </div>
  </AbsoluteFill>
);

const Chrome: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = frame / durationInFrames;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 44, left: 64, fontSize: 15, letterSpacing: "0.34em", color: "rgba(233,233,236,0.5)" }}>
        CALLER<span style={{ color: C.lens }}>ID</span>
      </div>
      <div style={{ position: "absolute", top: 46, right: 64, fontSize: 12, letterSpacing: "0.22em", color: "rgba(139,139,147,0.55)" }}>
        EVEN G2 · HYPERLIQUID TESTNET
      </div>
      <div style={{ position: "absolute", left: 0, bottom: 0, height: 2, width: `${p * 100}%`, background: "rgba(61,255,122,0.35)" }} />
    </AbsoluteFill>
  );
};

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)",
    }}
  />
);

export const Film: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <Audio src={staticFile("narration.wav")} />
      <Beat from={T.l01[0]} to={T.l02[0]}>
        <OpenScene />
      </Beat>
      <Beat from={T.l02[0]} to={T.l03[0]}>
        <RecordGapScene />
      </Beat>
      <Beat from={T.l03[0]} to={T.l04[0]}>
        <TitleScene />
      </Beat>
      <Beat from={T.l04[0]} to={T.l05[0]}>
        <RingScene />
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
      <Beat from={T.l11[0]} to={T.l12[0]} fade={4}>
        {HAS_FILL ? <FillScene /> : <PlacedScene />}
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
