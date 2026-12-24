import { createCastSender } from '@chrisawad/cast/sender'
import { gameAudio, tvMusicTimeout, type SoundMessage } from './audio.ts'
import { castBoard, type CastMessage, type Delivery, type DisplaySession } from './castBoard.ts'
import { namespace, needsDigit, object, pairedRows, previewPrefix } from './display.ts'
import { checkGuess, current, initial, operands, snapshot, validSave, withAbcWords, withBlockNumbers, withNameWords, type Game } from './game.ts'
import { homeLink, homeMode, type LinkState } from './home-link.ts'

const key = 'little-sparks.tab.v1'
const soundPreference = 'little-sparks.sound.v1'
const volumePreference = 'little-sparks.volume.v1'
const musicPreference = 'little-sparks.music.v1'
const effectsPreference = 'little-sparks.effects.v1'
const nameWordPreference = 'little-sparks.show-word-with-picture.v1'
const abcWordPreference = 'little-sparks.abc-show-word-with-picture.v1'
const blockNumberPreference = 'little-sparks.blocks-show-number.v1'
function soundLevel(fallback = 100) {
  let value = fallback
  try { value = Number(localStorage.getItem(volumePreference) ?? fallback) } catch { /* Use the tab value. */ }
  return Number.isInteger(value) && value > 0 && value <= 100 ? value : 100
}
function enabled(preference: string, fallback = true, defaultOn = true) {
  try {
    const value = localStorage.getItem(preference)
    return value === null ? defaultOn : value !== 'off'
  }
  catch { return fallback }
}
type Save = { game: Game, sound: boolean, music?: boolean, effects?: boolean, volume?: number, channel: string, session?: string, fresh: boolean }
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
      if (round?.turn.mode === 'add' && round.turn.phase !== 'answer' && round.turn.guess) {
        const [a, b] = operands(current(round))
        // Older releases kept a correct number waiting for more markers.
        if (!needsDigit(round.turn.guess, a, b)) {
          round.turn = checkGuess(round.turn, a, b)
          if (round.turn.phase === 'answer') data.game.revision++
        }
      }
      data.sound = enabled(soundPreference,data.sound)
      return data as Save
    }
  } catch { /* Private browsing may block tab storage. Keep the game in memory. */ }
  const channel = Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2, '0')).join('')
  return { game: initial, channel, fresh: false, sound: enabled(soundPreference) }
}
const saved = restore()
saved.game = withNameWords(saved.game, enabled(nameWordPreference, saved.game.showWordWithPicture !== false))
saved.game = withAbcWords(saved.game, enabled(abcWordPreference, saved.game.showAbcWordWithPicture === true, false))
saved.game = withBlockNumbers(saved.game, enabled(blockNumberPreference, saved.game.showBlockNumber === true, false))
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
type CastSession = DisplaySession & { getSessionId():string }
type CastFramework = {
  CastContext: { getInstance(): {
    getCastState?(): string
    getCurrentSession(): CastSession | null
    addEventListener(event: string, listener: () => void): void
  } }
  CastState: { NO_DEVICES_AVAILABLE: string, NOT_CONNECTED: string }
  CastContextEventType: { CAST_STATE_CHANGED: string }
}
let refreshDiscovery = () => {}
let currentDisplay: () => CastSession | undefined = () => undefined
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
type State = { game: Game, sound: boolean, music: boolean, effects: boolean, tvSound: boolean, recovering:boolean, needsTV:boolean, volume: number, discovery: Discovery,
  status: Status, delivery: Delivery, notice: string, unsaved: boolean, link: LinkState }
let state: State = {
  music: enabled(musicPreference, saved.music !== false), tvSound: false,
  effects: enabled(effectsPreference, saved.effects !== false), recovering:false, needsTV:false,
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

let session = sender ? saved.session : undefined
function save(fresh = false) {
  const record: Save = { game: state.game, sound: state.sound, music: state.music, effects:state.effects, volume: state.volume, channel: saved.channel,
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

const phone = gameAudio()
let renew: number | undefined

// The shared Cast receiver has its own clock. Send the mix on a handoff or
// preference change. A one-shot chime is never part of a replayable board.
function syncSound(celebrate = false) {
  clearTimeout(renew)
  const cue: SoundMessage = { type:'sound', volume:state.sound ? state.volume : 0,
    music:state.sound && state.music, chime:state.sound && state.effects && celebrate }
  // Pairing transfers the speaker immediately. A delayed acknowledgement,
  // an old receiver or a dropped board must never turn the phone back on.
  if (sender?.isConnected()) {
    phone.stop()
    void sender.sendNow({...cue,renew:true})
    if (cue.music && !document.hidden) renew = window.setTimeout(() => syncSound(),tvMusicTimeout / 3)
  } else if (document.hidden || session) phone.stop()
  else phone.apply(cue)
}
export function chime() { if (state.sound && state.effects) syncSound(true) }

export function setNameWords(show: boolean) {
  try { localStorage.setItem(nameWordPreference, show ? 'on' : 'off') } catch { /* Keep the tab setting. */ }
  update(withNameWords(state.game, show))
}

export function setAbcWords(show: boolean) {
  try { localStorage.setItem(abcWordPreference, show ? 'on' : 'off') } catch { /* Keep the tab setting. */ }
  update(withAbcWords(state.game, show))
}

export function setBlockNumbers(show: boolean) {
  try { localStorage.setItem(blockNumberPreference, show ? 'on' : 'off') } catch { /* Keep the tab setting. */ }
  update(withBlockNumbers(state.game, show))
}

export function setEffects(effects:boolean) {
  emit({effects})
  try { localStorage.setItem(effectsPreference, effects ? 'on' : 'off') } catch { /* Keep the tab setting. */ }
  save()
  syncSound(effects)
}

export function setMusic(music:boolean) {
  emit({music})
  try { localStorage.setItem(musicPreference, music ? 'on' : 'off') } catch { /* Keep the tab setting. */ }
  save()
  syncSound()
}

// Zero mutes both sounds without forgetting the last audible level.
export function setVolume(value: number) {
  if (!Number.isInteger(value) || value < 0 || value > 100) return
  emit({ sound: value > 0, volume: value || state.volume })
  try {
    localStorage.setItem(soundPreference, state.sound ? 'on' : 'off')
    localStorage.setItem(volumePreference, String(state.volume))
  } catch { /* Tab save still works. */ }
  save()
  syncSound()
}
export function toggleSound() {
  setVolume(state.sound ? 0 : state.volume)
  if (state.sound) chime()
}
let latest = snapshot(state.game)
const board = sender && castBoard(sender,(delivery,supportsSound) => {
  const tvSound = delivery === 'waiting' ? state.tvSound : !!supportsSound
  const confirmed = !state.tvSound && tvSound
  if (state.delivery !== delivery || state.tvSound !== tvSound) emit({delivery,tvSound})
  // Repeat the current mix once after the first confirmed board. Never
  // replay a one-shot chime during delivery recovery.
  if (confirmed) syncSound()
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
  }
  if (celebrate) chime()
}

let pending: AbortController | undefined
let resetting = false
let retryTimer: number | undefined
let recoveryDeadline: number | undefined
let retryDelay = 0

function cancelRetries() {
  clearTimeout(retryTimer)
  clearTimeout(recoveryDeadline)
  retryTimer = recoveryDeadline = undefined
  retryDelay = 0
}

// Release a stale SDK route without stopping the TV or detaching another tab's session.
function releaseRoute(expected: string) {
  if (!sender || sender.isConnected()) return
  try {
    if (currentDisplay()?.getSessionId() === expected) {
      sender.detach()
      return true
    }
  } catch { /* Chrome may already have discarded the route. */ }
}

function recoveryExpired() {
  cancelRetries()
  if (!sender || !session || sender.isConnected() || document.hidden || pending) return
  const expired = session
  session = undefined
  // Clear the saved ID before detaching so the disconnect notification
  // cannot start another retry. The receiver's music has expired by now.
  if (state.status === 'ready') {
    if (!releaseRoute(expired)) sender.stop()
  } else {
    save()
    syncSound()
  }
  emit({recovering:false, needsTV:true})
}

// Chrome can briefly lose the route on a backgrounded phone, even though
// the receiver is still playing. Hold on to this tab's last session ID.
function waitForTV() {
  if (!session || !sender || sender.isConnected() || resetting || state.status === 'picking') return
  phone.stop()
  if (!state.recovering) emit({recovering:true, needsTV:false})
  if (document.hidden || retryTimer !== undefined) return
  // A stalled probe or more focus events must not postpone the deadline.
  recoveryDeadline ??= window.setTimeout(recoveryExpired, tvMusicTimeout + 3000)
  retryDelay = Math.min(retryDelay ? retryDelay * 2 : 1000, 5000)
  retryTimer = window.setTimeout(() => {
    retryTimer = undefined
    if (document.hidden || !session || sender.isConnected() || state.status === 'picking') return
    if (state.status === 'unsupported') void loadCast()
    else if (state.status === 'ready') resumeTV()
  }, retryDelay)
}

function resumeTV() {
  if (!sender || !session || resetting || document.hidden || state.status === 'picking') return
  const expected = session
  clearTimeout(retryTimer)
  retryTimer = undefined
  phone.stop()
  void sender.resume(expected).finally(() => {
    if (session === expected && !sender.isConnected()) waitForTV()
  })
}

sender?.subscribe(() => {
  if (resetting || !sender) return
  if (sender.isConnected()) {
    session = sender.sessionId()
    cancelRetries()
    board?.attach(currentDisplay())
    emit({ status: 'connected', delivery:'sending', tvSound:false, recovering:false, needsTV:false, notice: '' })
    syncSound()
    board?.show(latest)
  } else {
    clearTimeout(renew)
    board?.attach()
    emit({ status: 'ready', tvSound:false, recovering:!!session, notice: '' })
    if (session) waitForTV()
    else syncSound()
  }
  save()
})

export function resendBoard() {
  if (!session || !sender?.isConnected()) return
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
    if (session) waitForTV()
    return
  }
  try { observeDiscovery() } catch { /* The shared sender also supports older frameworks. */ }
  if (!sender.isConnected()) emit({ status: 'ready' })
  if (!fresh && session) resumeTV()
}

// Invoke directly in the button gesture, after load() has settled.
export function chooseTV() {
  if (!sender || state.status !== 'ready') return
  if (session) releaseRoute(session)
  cancelRetries()
  const pick = new AbortController()
  pending = pick
  emit({ status: 'picking', notice: '' })
  void sender.connect({ signal: pick.signal }).catch(error => {
    if (!pick.signal.aborted) emit({ status: 'ready',
      notice: error instanceof Error ? error.message : 'Choose your TV again.' })
  }).finally(() => {
    if (pending === pick) pending = undefined
    if (session && !sender.isConnected()) waitForTV()
  })
}
export function stopCast() {
  cancelRetries()
  session = undefined
  pending?.abort()
  pending = undefined
  if (state.status !== 'unsupported' && state.status !== 'loading') sender?.stop()
  emit({ notice: '', recovering:false, needsTV:false })
}
export function resetCast() {
  if (!sender) return
  if (!save(true)) {
    emit({ notice: 'This tab can’t save the round. Keep playing here and try again later.' })
    return
  }
  resetting = true
  cancelRetries()
  clearTimeout(renew)
  pending?.abort()
  board?.attach()
  sender.detach()
  location.reload()
}

export function connectDisplays() {
  save()
  // An installed game can reopen on a saved card before a user gesture.
  // Resume its music on the next interaction if the browser blocked it.
  document.addEventListener('click', () => {
    if (!session && !sender?.isConnected() && state.sound && state.music &&
        phone.status().state !== 'running') syncSound()
  }, true)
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
  else if (!document.hidden) syncSound()
  localTV?.connect()
  const wake = () => {
    if (document.hidden || resetting) {
      clearTimeout(renew)
      cancelRetries()
      return phone.stop()
    }
    if (!session) syncSound()
    preview?.postMessage(latest)
    if (state.link === 'linked') localTV?.send(latest)
    refreshDiscovery()
    if (session && state.status !== 'loading') {
      if (state.status === 'unsupported') void loadCast()
      else resumeTV()
    }
  }
  document.addEventListener('visibilitychange', wake)
  document.addEventListener('resume', wake)
  window.addEventListener('online', wake)
  window.addEventListener('focus', () => { if (state.recovering) wake() })
  window.addEventListener('pageshow', event => { if (event.persisted) wake() })
  window.addEventListener('pagehide', () => {
    cancelRetries()
    clearTimeout(renew)
    phone.stop()
    preview?.postMessage('close')
  })
}
