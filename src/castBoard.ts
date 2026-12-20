import { namespace, object, type Snapshot } from './display.ts'
import type { SoundMessage } from './audio.ts'

export type CastMessage = Snapshot | SoundMessage | { type:'board', snapshot:Snapshot } |
  { type:'getDisplayStatus', requestId:number }
export type Delivery = 'sending' | 'shown' | 'waiting' | 'legacy'
type Listener = (name:string, message:unknown) => void
export type DisplaySession = {
  addMessageListener(name:string, fn:Listener):void
  removeMessageListener(name:string, fn:Listener):void
}
type Sender = {
  send(message:CastMessage):void
  sendNow(message:CastMessage):Promise<void>
  isConnected():boolean
}

// The shared sender pairs the phone. Only the receiver can confirm which
// board it actually rendered. Keep one outstanding check for the latest view.
export function castBoard(sender:Sender, notify:(state:Delivery, supportsSound?:boolean)=>void) {
  let session: DisplaySession | undefined
  let target: Snapshot | undefined
  let timer: number | undefined
  let modern = false
  let legacy = false
  let requestId = 1_000_000

  function cancel() {
    clearTimeout(timer)
    target = undefined
  }
  const receive:Listener = (name,message) => {
    if (name !== namespace || !target) return
    let reply = message
    if (typeof reply === 'string') {
      try { reply = JSON.parse(reply) } catch { return }
    }
    if (!object(reply) || reply.type !== 'displayStatus' || reply.requestId !== requestId) return
    if (!('littleSparks' in reply)) {
      // A TV that was already running at update time knows the old format.
      legacy = true
      cancel()
      notify('legacy')
      return
    }
    modern = true
    const shown = reply.littleSparks
    if (!object(shown) || shown.roundId !== target.roundId ||
      shown.revision !== target.revision || shown.kind !== target.view.kind) return
    cancel()
    const audio = reply.littleSparksAudio
    notify('shown', object(audio) && audio.state !== 'unavailable')
  }

  function attach(next?: DisplaySession) {
    cancel()
    try { session?.removeMessageListener(namespace,receive) } catch { /* Session has closed. */ }
    session = next
    modern = legacy = false
    if (!session) return
    try { session.addMessageListener(namespace,receive) } catch { session = undefined }
  }

  function show(frame:Snapshot) {
    cancel()
    // A running, older receiver can still consume the original wire format.
    sender.send(modern ? {type:'board',snapshot:frame} : {...frame})
    if (legacy || !session) return notify('legacy')
    target = frame
    let retries = 0
    function check() {
      const id = ++requestId
      const query = {type:'getDisplayStatus' as const,requestId:id}
      if (!retries) sender.send(query)
      else {
        // A stalled send can block the ordered queue. A redundant copy is
        // safe because the TV rejects duplicates and stale revisions.
        void sender.sendNow({type:'board',snapshot:frame}).then(() => {
          if (target === frame && id === requestId) void sender.sendNow(query)
        })
      }
      timer = window.setTimeout(() => {
        if (!target || id !== requestId || !sender.isConnected() || document.hidden) return
        if (++retries > 2) {
          notify('waiting')
          return
        }
        check()
      }, 900 * (1 + retries))
    }
    check()
  }
  return { attach, show }
}
