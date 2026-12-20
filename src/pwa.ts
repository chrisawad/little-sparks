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

async function watchUpdates() {
  const sw = navigator.serviceWorker
  let controller = sw.controller
  sw.addEventListener('controllerchange', () => {
    const previous = controller
    controller = sw.controller
    // A first install takes control silently. Another tab can also accept an
    // update, in which case this tab keeps playing until its own player agrees.
    if (!previous || !controller || controller === previous) return
    activated = true
    if (state.update === 'applying') location.reload()
    else if (state.update !== 'later') change({ update: 'ready' })
  })
  const registration = await sw.register('./sw.js', { scope: './', updateViaCache: 'none' })
  function inspect() {
    const waiting = registration.waiting
    if (!waiting || !registration.active || worker === waiting) return
    worker = waiting
    activated = false
    change({ update: 'ready' })
  }
  function watchInstall() {
    const incoming = registration.installing
    incoming?.addEventListener('statechange', inspect)
    inspect()
  }
  registration.addEventListener('updatefound', watchInstall)
  watchInstall()
  function check() {
    if (!document.hidden && !registration.installing && navigator.onLine) {
      void registration.update().catch(() => { /* The cached release still works offline. */ })
    }
  }
  window.addEventListener('online', check)
  document.addEventListener('visibilitychange', check)
  window.setInterval(check, 30 * 60 * 1000)
}

export function startPwa() {
  listenForInstall()
  if (canInstall && import.meta.env.PROD && 'serviceWorker' in navigator) {
    void watchUpdates().catch(() => { /* Play still works when caches are blocked. */ })
  }
}
