import { useSyncExternalStore } from 'react'
import { homeMode } from './home-link.ts'

type InstallEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
type AppNavigator = Navigator & {
  standalone?: boolean
  getInstalledRelatedApps?: () => Promise<{ platform: string }[]>
}

const device = navigator as AppNavigator
const standalone = matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)')
const canInstall = window.isSecureContext && !homeMode
let prompt: InstallEvent | undefined
let worker: ServiceWorker | undefined
let activated = false
const listeners = new Set<() => void>()
let state = {
  showInstall: canInstall && !standalone.matches && !device.standalone,
  nativePrompt: false,
  installing: false,
  update: 'none' as 'none' | 'ready' | 'later' | 'applying' | 'failed',
}

function change(patch: Partial<typeof state>) {
  state = { ...state, ...patch }
  listeners.forEach(listener => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function usePwa() {
  return useSyncExternalStore(subscribe, () => state)
}

function installed() {
  prompt = undefined
  change({ showInstall: false, nativePrompt: false, installing: false })
}

function listenForInstall() {
  if (!state.showInstall) return
  window.addEventListener('appinstalled', installed)
  standalone.addEventListener?.('change', () => { if (standalone.matches) installed() })
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    prompt = event as InstallEvent
    change({ showInstall: true, nativePrompt: true })
  })
  // The manifest lists only this PWA, under its own scope.
  void device.getInstalledRelatedApps?.().then(apps => {
    if (apps.some(app => app.platform === 'webapp')) installed()
  }).catch(() => { /* The browser may disable installed-app detection. */ })
}

// The browser requires prompt() to run synchronously in the tap handler.
// A prompt can only be used once, even if the user cancels installation.
export async function installApp(showInstructions: () => void) {
  if (!state.showInstall || state.installing) return
  if (!prompt) return showInstructions()
  const event = prompt
  prompt = undefined
  change({ nativePrompt: false, installing: true })
  try {
    await event.prompt()
    if ((await event.userChoice).outcome === 'accepted') installed()
  } catch {
    showInstructions()
  } finally {
    change({ installing: false })
  }
}

export function deferUpdate() {
  change({ update: 'later' })
}

export function applyUpdate(saveRound: () => boolean) {
  if (state.update === 'applying' || !saveRound()) return
  if (activated) return location.reload()
  if (!worker) return
  change({ update: 'applying' })
  try {
    worker.postMessage({ type: 'LITTLE_SPARKS_ACTIVATE' })
    window.setTimeout(() => {
      if (state.update === 'applying') change({ update: 'failed' })
    }, 12000)
  } catch {
    change({ update: 'failed' })
  }
}

function watchUpdates() {
  const sw = navigator.serviceWorker
  const scope = new URL('./', location.href).href
  let controller = sw.controller
  let registration: ServiceWorkerRegistration | undefined
  let installing: ServiceWorker | null = null
  let checking = false

  // Mobile browsers can suspend the page through an entire install. Read the
  // current state on every wake, even if the device has since gone offline.
  function inspect() {
    const previous = controller
    controller = sw.controller
    if (controller && controller !== previous) {
      // Only reload the tab that chose the update. A first install is silent.
      if (state.update === 'applying') return location.reload()
      if (previous) {
        const deferred = worker === controller && state.update === 'later'
        worker = controller
        activated = true
        if (!deferred) change({ update: 'ready' })
      }
    }
    if (!registration) return
    if (registration.installing !== installing) {
      installing?.removeEventListener('statechange', inspect)
      installing = registration.installing
      installing?.addEventListener('statechange', inspect)
    }
    const waiting = registration.waiting
    if (!registration.active || !waiting || waiting === worker || waiting.state !== 'installed') return
    worker = waiting
    activated = false
    change({ update: 'ready' })
  }

  async function check() {
    inspect()
    if (checking || document.hidden || state.update === 'applying') return
    checking = true
    try {
      if (!registration) {
        // Look for an already downloaded release before contacting the server.
        const saved = await sw.getRegistration(scope)
        const existing = saved?.scope === scope && saved.updateViaCache === 'none'
        registration = existing ? saved : await sw.register('./sw.js', { scope, updateViaCache: 'none' })
        registration.addEventListener('updatefound', inspect)
        inspect()
        if (!existing) return
      }
      if (navigator.onLine && !registration.installing) await registration.update()
    } catch {
      // Play the cached game and retry on the next wake or network connection.
      if (registration && !registration.active && !registration.installing) {
        registration.removeEventListener('updatefound', inspect)
        registration = undefined
      }
    } finally {
      checking = false
      inspect()
    }
  }
  sw.addEventListener('controllerchange', inspect)
  checkOnReturn(check)
}

function checkOnReturn(check: () => Promise<void>) {
  window.addEventListener('online', check)
  window.addEventListener('focus', check)
  window.addEventListener('pageshow', event => { if (event.persisted) void check() })
  document.addEventListener('visibilitychange', check)
  window.setInterval(check, 2 * 60 * 1000)
  void check()
}

// An invitation can be the only page on a child's device. Check a tiny
// version file without installing the parent's offline deck or reading room data.
export function startChildUpdates() {
  const current = document.documentElement.dataset.playerBuild
  if (!current || homeMode) return
  let offered = current
  let checking = false
  checkOnReturn(async () => {
    if (checking || document.hidden || !navigator.onLine) return
    checking = true
    try {
      const response = await fetch('./player-version.txt', {cache:'no-store', referrerPolicy:'no-referrer'})
      if (!response.ok) return
      const version = (await response.text()).trim()
      if (!/^[a-f0-9]{16}$/.test(version) || version === current || version === offered) return
      offered = version
      change({update:'ready'})
    } catch { /* The room can still play through a temporary network interruption. */ }
    finally { checking = false }
  })
  return () => {
    const url = new URL('./join.html', location.href)
    url.searchParams.set('v', offered)
    const code = document.querySelector<HTMLInputElement>('#family-code')?.value
    if (code) url.hash = new URLSearchParams({room:code}).toString()
    location.replace(url)
  }
}

export function startPwa() {
  listenForInstall()
  if (canInstall && import.meta.env.PROD && 'serviceWorker' in navigator) {
    try { watchUpdates() } catch { /* This browser may restrict service workers. */ }
  }
}
