// Pure state machine for the glasses app. No SDK, no IO: reduce maps
// (state, event) to the next state plus at most one side effect to run.
import type { CallCard } from '../../server/src/types.ts'
import type { AnswerResult } from './view.ts'

export type Screen = 'waiting' | 'incoming' | 'answering' | 'answered'

export type Effect =
  | { type: 'answer'; callId: string; riskPct: number }
  | { type: 'decline'; callId: string }
  | { type: 'exit' }
  | null

export type Event =
  | { type: 'feed'; ringing: CallCard | null; voicemail: CallCard[]; channels?: number; lastCallAgo?: string }
  | { type: 'tap' }
  | { type: 'double' }
  | { type: 'swipe'; dir: 'up' | 'down' }
  | { type: 'answered'; result: AnswerResult }

export interface State {
  screen: Screen
  riskPct: number
  card: CallCard | null
  voicemail: CallCard[]
  result: AnswerResult | null
  effect: Effect
  declined: string[]
  answered: string[]
  channels: number
  lastCallAgo: string
  showVoicemail: boolean
}

export const RISK_STEPS = [0.5, 1, 2]

export const initial: State = {
  screen: 'waiting',
  riskPct: 1,
  card: null,
  voicemail: [],
  result: null,
  effect: null,
  declined: [],
  answered: [],
  channels: 0,
  lastCallAgo: '',
  showVoicemail: false,
}

const stepRisk = (riskPct: number, dir: 'up' | 'down'): number => {
  const i = RISK_STEPS.indexOf(riskPct)
  const next = Math.min(RISK_STEPS.length - 1, Math.max(0, i + (dir === 'up' ? 1 : -1)))
  return RISK_STEPS[next]
}

export const reduce = (state: State, event: Event): State => {
  const s: State = { ...state, effect: null }
  switch (event.type) {
    case 'feed': {
      s.voicemail = event.voicemail
      if (event.channels != null) s.channels = event.channels
      if (event.lastCallAgo != null) s.lastCallAgo = event.lastCallAgo
      const known = new Set([...s.declined, ...s.answered])
      const ringing = event.ringing != null && !known.has(event.ringing.id) ? event.ringing : null
      if (s.screen === 'answering') return s // never interrupt an order in flight
      if (s.screen === 'answered') {
        if (ringing != null && ringing.id !== s.card?.id) {
          s.screen = 'incoming'
          s.card = ringing
          s.result = null
          s.showVoicemail = false
        }
        return s
      }
      if (ringing != null) {
        s.screen = 'incoming'
        s.card = ringing
        s.showVoicemail = false
      } else if (s.screen === 'incoming') {
        s.screen = 'waiting'
        s.card = null
      }
      return s
    }
    case 'tap': {
      if (s.screen === 'incoming' && s.card != null && !('reject' in s.card.order)) {
        s.screen = 'answering'
        s.effect = { type: 'answer', callId: s.card.id, riskPct: s.riskPct }
      } else if (s.screen === 'answered') {
        s.screen = 'waiting'
        s.card = null
        s.result = null
      }
      return s
    }
    case 'double': {
      if (s.screen === 'incoming' && s.card != null) {
        s.declined = [...s.declined, s.card.id]
        s.effect = { type: 'decline', callId: s.card.id }
        s.screen = 'waiting'
        s.card = null
      } else if (s.screen === 'waiting') {
        s.effect = { type: 'exit' }
      } else if (s.screen === 'answered') {
        s.screen = 'waiting'
        s.card = null
        s.result = null
      }
      return s
    }
    case 'swipe': {
      if (s.screen === 'incoming') s.riskPct = stepRisk(s.riskPct, event.dir)
      else if (s.screen === 'waiting') s.showVoicemail = event.dir === 'up'
      return s
    }
    case 'answered': {
      if (s.screen === 'answering' && s.card != null) {
        s.answered = [...s.answered, s.card.id]
        s.screen = 'answered'
        s.result = event.result
      }
      return s
    }
  }
}