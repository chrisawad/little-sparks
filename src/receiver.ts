import { createCastReceiver } from '@chrisawad/cast/receiver'
import { namespace } from './display.ts'
import { television } from './screen.ts'

const display = television()
const started = createCastReceiver({
  namespace,
  onMessage: display.receive,
  onDisconnect: display.clear,
})
if (!started) document.querySelector('#screen p')!.textContent = 'Open Little Sparks on your phone to connect.'
