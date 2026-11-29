// SDK glue only: bridge lifecycle, feed polling, gesture mapping, effects.
// All screen text comes from view.ts; all transitions come from state.ts.
import {
  waitForEvenAppBridge,
  TextContainerProperty,
  CreateStartUpPageContainer,
  TextContainerUpgrade,
  OsEventTypeList,
} from '@evenrealities/even_hub_sdk'
import { initial, reduce } from './state.ts'
import type { State, Event, Effect } from './state.ts'
import { renderIncoming, renderAnswered, renderVoicemail, renderWaiting, MAX_CHARS } from './view.ts'
import type { AnswerResult } from './view.ts'
import type { CallCard } from '../../server/src/types.ts'

const API = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8787'
const STORE_KEY = 'caller-id-state'
const POLL_MS = 3000
const SWIPE_GATE_MS = 700 // one long swipe can arrive as several scroll events

const bridge = await waitForEvenAppBridge()
let state: State = initial
let apiReachable = true
let lastContent = ''
let lastSwipeAt = 0

const clip = (lines: string[]): string => lines.map(l => l.slice(0, MAX_CHARS)).join('\n')

const firstRun = (): string =>
  clip([
    'CALLER ID',
    'server unreachable',
    API.replace(/^https?:\/\//, ''),
    'set VITE_API_URL, rebuild',
    `retrying every ${POLL_MS / 1000}s`,
  ])

const render = (s: State): string => {
  if (!apiReachable && s.screen === 'waiting') return firstRun()
  switch (s.screen) {
    case 'incoming':
      return s.card != null
        ? renderIncoming(s.card, s.riskPct)
        : renderWaiting({ channels: s.channels, lastCallAgo: s.lastCallAgo, voicemail: s.voicemail.length })
    case 'answering':
      return clip([
        'ANSWERING',
        s.card != null ? `@${s.card.handle}  ${s.card.side.toUpperCase()} ${s.card.coin}` : '',
        `risk ${s.riskPct}%  placing order...`,
      ])
    case 'answered':
      return s.card != null && s.result != null
        ? renderAnswered(s.card, s.result)
        : renderWaiting({ channels: s.channels, lastCallAgo: s.lastCallAgo, voicemail: s.voicemail.length })
    case 'waiting':
      return s.showVoicemail && s.voicemail.length > 0
        ? renderVoicemail(s.voicemail)
        : renderWaiting({ channels: s.channels, lastCallAgo: s.lastCallAgo, voicemail: s.voicemail.length })
  }
}

const draw = (): void => {
  const content = render(state)
  if (content === lastContent) return
  lastContent = content
  void bridge.textContainerUpgrade(new TextContainerUpgrade({ containerID: 1, containerName: 'card', content }))
}

// A cold start must never resume mid-order: the POST died with the WebView.
const settle = (s: State): State =>
  s.screen === 'answering' ? { ...s, screen: s.card != null ? 'incoming' : 'waiting', effect: null } : { ...s, effect: null }

const persist = async (): Promise<void> => {
  try {
    await bridge.setLocalStorage(STORE_KEY, JSON.stringify({ ...state, effect: null }))
  } catch {
    // storage is best-effort; the in-memory state still drives the lens
  }
}

const apply = (event: Event): void => {
  state = reduce(state, event)
  void runEffect(state.effect)
  draw()
  void persist()
}

const runEffect = async (effect: Effect): Promise<void> => {
  if (effect == null) return
  if (effect.type === 'exit') {
    await bridge.shutDownPageContainer(1)
    return
  }
  const url = `${API}/api/calls/${encodeURIComponent(effect.callId)}/${effect.type === 'answer' ? 'answer' : 'decline'}`
  if (effect.type === 'decline') {
    try {
      await fetch(url, { method: 'POST' })
    } catch {
      // offline decline: the id is already remembered locally, it will not ring again
    }
    return
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ riskPct: effect.riskPct }),
    })
    const body = (await res.json().catch(() => null)) as AnswerResult | { error?: string } | null
    if (!res.ok) {
      const msg = body != null && 'error' in body && typeof body.error === 'string' ? body.error : `HTTP ${res.status}`
      apply({ type: 'answered', result: { status: 'error', error: msg } })
    } else if (body != null && 'status' in body) {
      apply({ type: 'answered', result: body })
    } else {
      apply({ type: 'answered', result: { status: 'error', error: 'Bad server reply' } })
    }
  } catch {
    apply({ type: 'answered', result: { status: 'error', error: 'Server unreachable' } })
  }
}

interface FeedReply {
  ringing?: CallCard | null
  voicemail?: CallCard[]
  channels?: number
  lastCallAgo?: string
}

const poll = async (): Promise<void> => {
  try {
    const res = await fetch(`${API}/api/feed?riskPct=${state.riskPct}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const feed = (await res.json()) as FeedReply
    apiReachable = true
    apply({
      type: 'feed',
      ringing: feed.ringing ?? null,
      voicemail: feed.voicemail ?? [],
      channels: feed.channels,
      lastCallAgo: feed.lastCallAgo,
    })
  } catch {
    apiReachable = false
    draw()
  }
}

// Background state persistence. SDK 0.0.16 does not yet export
// setBackgroundState / onBackgroundRestore (even-realities/everything-evenhub#16);
// the host's headless-WebView migration snapshots via window.__getStateSnapshot()
// and replays via window.__restoreState(snapshot), so register that contract here.
const exporters = new Map<string, () => Record<string, unknown>>()
const restorers = new Map<string, (saved: Record<string, unknown>) => void>()
const setBackgroundState = (key: string, exporter: () => Record<string, unknown>): void => {
  exporters.set(key, exporter)
}
const onBackgroundRestore = (key: string, restorer: (saved: Record<string, unknown>) => void): void => {
  restorers.set(key, restorer)
}
const host = window as unknown as {
  __getStateSnapshot?: () => string
  __restoreState?: (snapshot: unknown) => void
}
host.__getStateSnapshot = () => {
  const snapshot: Record<string, unknown> = {}
  for (const [key, exporter] of exporters) snapshot[key] = exporter()
  return JSON.stringify(snapshot)
}
host.__restoreState = snapshot => {
  let parsed: unknown = snapshot
  if (typeof snapshot === 'string') {
    try {
      parsed = JSON.parse(snapshot)
    } catch {
      return
    }
  }
  if (parsed == null || typeof parsed !== 'object') return
  for (const [key, restorer] of restorers) {
    const saved = (parsed as Record<string, unknown>)[key]
    if (saved != null && typeof saved === 'object') restorer(saved as Record<string, unknown>)
  }
}

const restoreState = (saved: Partial<State>): void => {
  state = settle({
    ...state,
    screen: saved.screen ?? state.screen,
    riskPct: saved.riskPct ?? state.riskPct,
    card: saved.card ?? state.card,
    voicemail: saved.voicemail ?? state.voicemail,
    result: saved.result ?? state.result,
    declined: saved.declined ?? state.declined,
    answered: saved.answered ?? state.answered,
    channels: saved.channels ?? state.channels,
    lastCallAgo: saved.lastCallAgo ?? state.lastCallAgo,
    showVoicemail: saved.showVoicemail ?? state.showVoicemail,
  })
  lastContent = ''
  draw()
}

setBackgroundState('state', () => ({ ...state, effect: null }))
onBackgroundRestore('state', saved => restoreState(saved as Partial<State>))

// Cold start: recover the last persisted state (pocket/lock-screen restarts).
try {
  const saved = await bridge.getLocalStorage(STORE_KEY)
  if (saved.length > 0) restoreState(JSON.parse(saved) as Partial<State>)
} catch {
  // no saved state yet: start fresh
}

const card = new TextContainerProperty({
  xPosition: 0,
  yPosition: 0,
  width: 576,
  height: 288,
  borderWidth: 0,
  borderColor: 5,
  paddingLength: 8,
  containerID: 1,
  containerName: 'card',
  content: render(state),
  isEventCapture: 1,
})
await bridge.createStartUpPageContainer(new CreateStartUpPageContainer({ containerTotalNum: 1, textObject: [card] }))
lastContent = render(state)

bridge.onEvenHubEvent(event => {
  // CLICK_EVENT is 0, and the host drops a zero eventType from the JSON, so a tap arrives with no eventType at all
  const raw = event.sysEvent?.eventType ?? event.textEvent?.eventType
  const t = raw ?? (event.sysEvent != null || event.textEvent != null ? OsEventTypeList.CLICK_EVENT : undefined)
  if (t === OsEventTypeList.CLICK_EVENT) apply({ type: 'tap' })
  else if (t === OsEventTypeList.DOUBLE_CLICK_EVENT) apply({ type: 'double' })
  else if (t === OsEventTypeList.SCROLL_TOP_EVENT || t === OsEventTypeList.SCROLL_BOTTOM_EVENT) {
    const now = Date.now()
    if (now - lastSwipeAt < SWIPE_GATE_MS) return
    lastSwipeAt = now
    apply({ type: 'swipe', dir: t === OsEventTypeList.SCROLL_TOP_EVENT ? 'up' : 'down' })
  }
})

void poll()
setInterval(() => void poll(), POLL_MS)