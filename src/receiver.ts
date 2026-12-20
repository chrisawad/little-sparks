import { createCastReceiver } from '@chrisawad/cast/receiver'
import { gameAudio, tvMusicTimeout } from './audio.ts'
import { integer, namespace } from './display.ts'
import { television } from './screen.ts'

const display = television()
const audio = gameAudio()
let expiry: number | undefined
const started = createCastReceiver({
  namespace,
  onMessage(message) {
    if (message.type === 'sound') {
      const {volume,music,chime} = message
      if (integer(volume,0,100) && typeof music === 'boolean' && typeof chime === 'boolean') {
        clearTimeout(expiry)
        audio.apply({type:'sound', volume, music, chime})
        if (message.renew === true && volume && music) expiry = window.setTimeout(audio.stop,tvMusicTimeout)
      }
      return
    }
    // Keep Cast's outer message fields separate from the strictly validated
    // game data. Older phones sent a view without the outer envelope.
    if (message.type === 'board') display.receive(message.snapshot)
    if (message.type === 'view') {
      const { type, version, roundId, revision, view } = message
      display.receive({ type, version, roundId, revision, view })
    }
  },
  getStatus() {
    const shown = display.current()
    return { littleSparksAudio: audio.status(), littleSparks: shown ? {
      roundId: shown.roundId, revision: shown.revision, kind: shown.view.kind,
    } : null }
  },
  onDisconnect() {
    clearTimeout(expiry)
    audio.stop()
    display.clear()
  },
})
if (!started) document.querySelector('#screen p')!.textContent = 'Open Little Sparks on your phone to connect.'
