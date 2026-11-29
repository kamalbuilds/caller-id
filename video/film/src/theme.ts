export const C = {
  bg: "#000000",
  ink: "#e9e9ec",
  muted: "#8b8b93",
  dim: "#55555d",
  lens: "#3dff7a",
  lensSoft: "rgba(61,255,122,0.14)",
  danger: "#ff5252",
  warn: "#ffb454",
  line: "#1b1b20",
  panel: "#0b0b0d",
};

export const MONO = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace';

export const full: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  backgroundColor: C.bg,
  color: C.ink,
  fontFamily: MONO,
  overflow: "hidden",
};
