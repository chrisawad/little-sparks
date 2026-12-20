import { createCastReceiver } from '@chrisawad/cast/receiver'
import { namespace } from './display.ts'
import { television } from './screen.ts'

const display = television()
const started = createCastReceiver({
  namespace,
  onMessage(message) {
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
    return { littleSparks: shown ? {
      roundId: shown.roundId, revision: shown.revision, kind: shown.view.kind,
    } : null }
  },
  onDisconnect: display.clear,
})
if (!started) document.querySelector('#screen p')!.textContent = 'Open Little Sparks on your phone to connect.'
