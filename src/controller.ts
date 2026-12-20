import { createCastSender } from '@chrisawad/cast/sender'
import { castBoard, type CastMessage, type Delivery, type DisplaySession } from './castBoard.ts'
import { namespace, needsDigit, object, pairedRows, previewPrefix } from './display.ts'
import { checkGuess, current, initial, operands, snapshot, validSave, type Game } from './game.ts'
import { homeLink, homeMode, type LinkState } from './home-link.ts'

const key = 'little-sparks.tab.v1'
const soundPreference = 'little-sparks.sound.v1'
const volumePreference = 'little-sparks.volume.v1'
function soundLevel(fallback = 100) {
  let value = fallback
  try { value = Number(localStorage.getItem(volumePreference) ?? fallback) } catch { /* Use the tab value. */ }
  return Number.isInteger(value) && value > 0 && value <= 100 ? value : 100
}
function soundEnabled(savedSound = true) {
  try { return localStorage.getItem(soundPreference) !== 'off' }
  catch { return savedSound }
}
type Save = { game: Game, sound: boolean, volume?: number, channel: string, session?: string, fresh: boolean }
function restore(): Save {
  try {
    const data: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    // Keep unfinished cards from before counters and number entry shared a step.
    const run = object(data) && object(data.game) && data.game.run
    const turn = object(run) && object(run.turn) ? run.turn : null
    // Earlier versions offered uneven row splits. Restore the child's own
    // work if an old example can no longer be displayed.
    if (turn?.mode === 'make' && typeof turn.dots === 'number' && typeof turn.example === 'number' &&
      turn.example !== pairedRows(turn.dots)) turn.example = null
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
      if (round?.turn.mode === 'add' && round.turn.phase === 'predict' && round.turn.guess && !round.turn.checked) {
        const [a, b] = operands(current(round))
        if (!needsDigit(round.turn.guess, a, b)) round.turn = checkGuess(round.turn, a, b)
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
const sender = appId && window.isSecureContext ? createCastSender<CastMessage>({ appId, namespace }) : undefined
let preview: BroadcastChannel | undefined
export const previewMode = import.meta.env.MODE !== 'pages' && !homeMode && !appId &&
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
if (previewMode) {
  try { preview = new BroadcastChannel(previewPrefix + saved.channel) } catch { /* Phone-only play */ }
}
export const previewURL = preview ? './tv.html#' + saved.channel : undefined

// The shared sender owns the Cast context. Only observe the public Web
// Sender API here. Loading the framework does not mean it can see a TV.
type Discovery = 'unknown' | 'none' | 'available'
type CastFramework = {
  CastContext: { getInstance(): {
    getCastState?(): string
    getCurrentSession(): DisplaySession | null
    addEventListener(event: string, listener: () => void): void
  } }
  CastState: { NO_DEVICES_AVAILABLE: string, NOT_CONNECTED: string }
  CastContextEventType: { CAST_STATE_CHANGED: string }
}
let refreshDiscovery = () => {}
let currentDisplay: () => DisplaySession | undefined = () => undefined
function observeDiscovery() {
  const framework = (window as Window & { cast?: { framework?: CastFramework } }).cast?.framework
  const event = framework?.CastContextEventType?.CAST_STATE_CHANGED
  if (!framework?.CastState || !event) return
  const context = framework.CastContext.getInstance()
  currentDisplay = () => context.getCurrentSession() ?? undefined
  refreshDiscovery = () => {
    let value: string | undefined
    try { value = context.getCastState?.() } catch { /* The native picker can still work. */ }
    const discovery = value === framework.CastState.NO_DEVICES_AVAILABLE ? 'none'
      : value === framework.CastState.NOT_CONNECTED ? 'available' : 'unknown'
    if (state.discovery !== discovery) {
      const found = state.discovery === 'none' && discovery === 'available'
      emit({ discovery, ...(found && state.status === 'ready' && { notice: '' }) })
    }
  }
  context.addEventListener(event, refreshDiscovery)
  refreshDiscovery()
}

type Status = 'local' | 'idle' | 'loading' | 'unsupported' | 'ready' | 'picking' | 'connected'
type State = { game: Game, sound: boolean, volume: number, discovery: Discovery, status: Status, delivery: Delivery, notice: string, unsaved: boolean, link: LinkState }
let state: State = {
  game: saved.game, sound: saved.sound, volume: soundLevel(saved.volume), unsaved: false, link: 'off',
  discovery: 'unknown', status: sender ? 'idle' : appId ? 'unsupported' : 'local', delivery:'sending', notice: '',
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
  const record: Save = { game: state.game, sound: state.sound, volume: state.volume, channel: saved.channel,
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
let output: GainNode | undefined
export function chime() {
  if (!state.sound) return
  try {
    const ctx = audio ??= new AudioContext()
    if (!output) {
      output = ctx.createGain()
      output.gain.value = state.volume / 100
      output.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    for (const [index, frequency] of [523.25, 659.25, 783.99].entries()) {
      const start = ctx.currentTime + index * .105
      const note = ctx.createOscillator()
      const gain = ctx.createGain()
      note.frequency.value = frequency
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(.042, start + .015)
      gain.gain.exponentialRampToValueAtTime(.0001, start + .45)
      note.connect(gain).connect(output)
      note.start(start)
      note.stop(start + .5)
    }
  } catch { /* A blocked audio device never blocks play. */ }
}
// Zero mutes without forgetting the last audible level. Only scale the
// game's own chimes. The device volume and every other app stay unchanged.
export function setVolume(value: number) {
  if (!Number.isInteger(value) || value < 0 || value > 100) return
  emit({ sound: value > 0, volume: value || state.volume })
  try {
    localStorage.setItem(soundPreference, state.sound ? 'on' : 'off')
    localStorage.setItem(volumePreference, String(state.volume))
  } catch { /* Tab save still works. */ }
  save()
  if (audio && !state.sound) {
    void audio.close().catch(() => {})
    output = undefined
    audio = undefined
  } else if (audio && output) {
    output.gain.setTargetAtTime(value / 100, audio.currentTime, .01)
  }
}
export function toggleSound() {
  setVolume(state.sound ? 0 : state.volume)
  if (state.sound) chime()
}
let latest = snapshot(state.game)
const board = sender && castBoard(sender,delivery => {
  if (state.delivery !== delivery) emit({delivery})
})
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
    if (sender?.isConnected()) board?.show(latest)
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
    board?.attach(currentDisplay())
    emit({ status: 'connected', delivery:'sending', notice: '' })
    board?.show(latest)
  } else {
    board?.attach()
    emit({ status: 'ready', notice: wasActive ? 'TV disconnected. Your game is still here.' : '' })
  }
  save()
})

export function resendBoard() {
  if (!sender?.isConnected() || !session) return
  emit({delivery:'sending'})
  void sender.resume(session)
}

export async function loadCast() {
  if (!sender || (state.status !== 'idle' && state.status !== 'unsupported')) return
  const fresh = saved.fresh
  emit({ status: 'loading', notice: '' })
  const available = await sender.load(fresh).catch(() => false)
  if (!available) {
    emit({ status: 'unsupported' })
    return
  }
  try { observeDiscovery() } catch { /* The shared sender also supports older frameworks. */ }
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
  board?.attach()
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
  // A saved session must reconnect on reload. For a new session, wait
  // until the player opens Cast before requesting Google's framework.
  if (session) void loadCast()
  localTV?.connect()
  const wake = () => {
    if (document.hidden || resetting) return
    preview?.postMessage(latest)
    if (state.link === 'linked') localTV?.send(latest)
    refreshDiscovery()
    if (session && state.status !== 'picking') void sender?.resume(session)
  }
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('pageshow', event => { if (event.persisted) wake() })
  window.addEventListener('pagehide', () => preview?.postMessage('close'))
}
