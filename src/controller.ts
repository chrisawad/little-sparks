import { createCastSender } from '@chrisawad/cast/sender'
import { namespace, object, previewPrefix, type Snapshot } from './display.ts'
import { checkGuess, current, initial, operands, snapshot, validSave, type Game } from './game.ts'
import { homeLink, homeMode, type LinkState } from './home-link.ts'

const key = 'little-sparks.tab.v1'
const soundPreference = 'little-sparks.sound.v1'
function soundEnabled(savedSound = true) {
  try { return localStorage.getItem(soundPreference) !== 'off' }
  catch { return savedSound }
}
type Save = { game: Game, sound: boolean, channel: string, session?: string, fresh: boolean }
function restore(): Save {
  try {
    const data: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    // Keep unfinished cards from before counters and number entry shared a step.
    const run = object(data) && object(data.game) && data.game.run
    const turn = object(run) && object(run.turn) ? run.turn : null
    const building = turn?.mode === 'add' && turn.phase === 'build'
    if (building) {
      turn.phase = turn.guess ? 'predict' : 'spoken'
      turn.checked = false
    }
    if (object(data) && validSave(data.game) && typeof data.sound === 'boolean' &&
        typeof data.channel === 'string' && /^[a-f0-9]{24}$/.test(data.channel) &&
        (data.session === undefined || (typeof data.session === 'string' && data.session.length <= 256)) &&
        typeof data.fresh === 'boolean') {
      const round = data.game.run
      if (building && round?.turn.mode === 'add' && round.turn.guess) {
        const [a, b] = operands(current(round))
        round.turn = checkGuess(round.turn, a, b)
      }
      data.sound = soundEnabled(data.sound)
      return data as Save
    }
  } catch { /* Private browsing may block tab storage. Keep the game in memory. */ }
  const channel = Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2, '0')).join('')
  return { game: initial, channel, fresh: false, sound: soundEnabled() }
}
const saved = restore()
const appId = homeMode ? undefined : import.meta.env.VITE_CAST_APP_ID?.trim()
const sender = appId && window.isSecureContext ? createCastSender<Snapshot>({ appId, namespace }) : undefined
let preview: BroadcastChannel | undefined
export const previewMode = import.meta.env.MODE !== 'pages' && !homeMode && !appId &&
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
if (previewMode) {
  try { preview = new BroadcastChannel(previewPrefix + saved.channel) } catch { /* Phone-only play */ }
}
export const previewURL = preview ? './tv.html#' + saved.channel : undefined

type Status = 'local' | 'loading' | 'unsupported' | 'ready' | 'picking' | 'connected'
type State = { game: Game, sound: boolean, status: Status, notice: string, unsaved: boolean, link: LinkState }
let state: State = {
  game: saved.game, sound: saved.sound, unsaved: false, link: 'off',
  status: sender ? 'loading' : appId ? 'unsupported' : 'local', notice: '',
}
const subscriptions = new Set<() => void>()
export const getState = () => state
export function subscribe(listener: () => void) {
  subscriptions.add(listener)
  return () => { subscriptions.delete(listener) }
}
function emit(patch: Partial<State>) {
  state = { ...state, ...patch }
  subscriptions.forEach(listener => listener())
}

let session = saved.session
function save(fresh = false) {
  const record: Save = { game: state.game, sound: state.sound, channel: saved.channel,
    session: fresh ? undefined : session, fresh }
  try {
    sessionStorage.setItem(key, JSON.stringify(record))
    if (state.unsaved) emit({ unsaved: false })
    return true
  } catch {
    if (!state.unsaved) emit({ unsaved: true })
    return false
  }
}

export function saveForUpdate() {
  return !state.game.run || save()
}

let audio: AudioContext | undefined
function chime() {
  if (!state.sound) return
  try {
    const ctx = audio ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    for (const [index, frequency] of [523.25, 659.25, 783.99].entries()) {
      const start = ctx.currentTime + index * .105
      const note = ctx.createOscillator()
      const gain = ctx.createGain()
      note.frequency.value = frequency
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(.042, start + .015)
      gain.gain.exponentialRampToValueAtTime(.0001, start + .45)
      note.connect(gain).connect(ctx.destination)
      note.start(start)
      note.stop(start + .5)
    }
  } catch { /* A blocked audio device never blocks play. */ }
}
export function toggleSound() {
  emit({ sound: !state.sound })
  try { localStorage.setItem(soundPreference, state.sound ? 'on' : 'off') } catch { /* Tab save still works. */ }
  save()
  if (state.sound) chime()
  else if (audio) {
    void audio.close().catch(() => {})
    audio = undefined
  }
}
let latest = snapshot(state.game)
export const localTV = homeMode ? homeLink(link => {
  emit({ link })
  if (link === 'linked') localTV?.send(latest)
}) : undefined

export function update(game: Game, celebrate = false) {
  if (game === state.game) return
  const next = snapshot(game)
  const changed = latest.roundId !== next.roundId || JSON.stringify(latest.view) !== JSON.stringify(next.view)
  latest = next
  emit({ game })
  save()
  if (changed) {
    preview?.postMessage(latest)
    if (state.link === 'linked') localTV?.send(latest)
    if (sender?.isConnected()) sender.send(latest)
    if (celebrate) chime()
  }
}

let pending: AbortController | undefined
let resetting = false
sender?.subscribe(() => {
  if (resetting || !sender) return
  const wasActive = !!session
  session = sender.sessionId()
  if (sender.isConnected()) {
    emit({ status: 'connected', notice: '' })
    sender.send(latest)
  } else {
    emit({ status: 'ready', notice: wasActive ? 'TV disconnected. Your game is still here.' : '' })
  }
  save()
})

export async function loadCast(fresh = false) {
  if (!sender) return
  emit({ status: 'loading', notice: '' })
  const available = await sender.load(fresh).catch(() => false)
  if (!available) {
    emit({ status: 'unsupported' })
    return
  }
  if (!sender.isConnected()) emit({ status: 'ready' })
  if (!fresh && session) await sender.resume(session)
}

// Invoke directly in the button gesture, after load() has settled.
export function chooseTV() {
  if (!sender || state.status !== 'ready') return
  const pick = new AbortController()
  pending = pick
  emit({ status: 'picking', notice: '' })
  void sender.connect({ signal: pick.signal }).catch(error => {
    if (!pick.signal.aborted) emit({ status: 'ready',
      notice: error instanceof Error ? error.message : 'Choose your TV again.' })
  }).finally(() => { if (pending === pick) pending = undefined })
}
export function stopCast() {
  pending?.abort()
  pending = undefined
  sender?.stop()
  emit({ notice: '' })
}
export function resetCast() {
  if (!sender) return
  if (!save(true)) {
    emit({ notice: 'This tab can’t save the round. Keep playing here and try again later.' })
    return
  }
  resetting = true
  pending?.abort()
  sender.detach()
  location.reload()
}

export function connectDisplays() {
  save()
  if (preview) {
    preview.onmessage = ({ data }) => {
      if (data === 'ready') preview.postMessage(latest)
    }
    // A preview that outlived a controller reload already sent its greeting.
    preview.postMessage(latest)
  }
  void loadCast(saved.fresh)
  localTV?.connect()
  const wake = () => {
    if (document.hidden || resetting) return
    preview?.postMessage(latest)
    if (state.link === 'linked') localTV?.send(latest)
    if (session && state.status !== 'picking') void sender?.resume(session)
  }
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('pageshow', event => { if (event.persisted) wake() })
  window.addEventListener('pagehide', () => preview?.postMessage('close'))
}
