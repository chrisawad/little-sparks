import type { television } from '../screen.ts'
import { cleanCode, codePattern } from './protocol.ts'
import { roomRules } from './rules.ts'
import { familySession } from './session.ts'

// A browser on a TV or tablet can watch without becoming a player. This
// entry never imports the controller, the private deck, or the sender SDK.
export function watchRoom(display: ReturnType<typeof television>) {
  const room = familySession('tv', roomRules())
  const invite = new URLSearchParams(location.hash.slice(1)).get('room')?.toUpperCase()
  const root = document.getElementById('screen')!
  function paint() {
    const {phase,screen,message,code} = room.get()
    if (screen) {
      display.receive(screen.puzzle)
      return
    }
    display.clear()
    const panel = root.querySelector('.waiting')!
    panel.classList.add('tv-entry')
    const text = panel.querySelector('p')!
    if (phase === 'connecting' || phase === 'reconnecting') {
      text.textContent = 'Connecting to the family room…'
      return
    }
    history.replaceState(null,'',location.pathname)
    if (!('RTCPeerConnection' in window) && !['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
      text.textContent = 'This browser can’t link screens. Try the TV page on a tablet or another browser.'
      return
    }
    text.textContent = message || 'Enter the six characters shown on your phone.'
    const form = document.createElement('form')
    const input = document.createElement('input')
    input.setAttribute('aria-label','Room code')
    input.autocapitalize = 'characters'
    input.autocomplete = 'off'
    input.spellcheck = false
    input.placeholder = 'Room code'
    input.maxLength = 6
    input.value = code
    const button = document.createElement('button')
    button.type = 'submit'
    button.textContent = 'Watch on TV'
    const validate = () => {
      input.value = cleanCode(input.value)
      button.disabled = !codePattern.test(input.value)
    }
    validate()
    input.addEventListener('input',validate)
    form.append(input,button)
    panel.append(form)
    form.addEventListener('submit',event=>{
      event.preventDefault()
      if (codePattern.test(input.value)) connect(input.value)
    })
  }
  function connect(code:string) {
    history.replaceState(null,'',location.pathname+'#room='+code)
    room.join(code)
  }
  room.subscribe(paint)
  if (invite && codePattern.test(invite)) connect(invite)
  else paint()
}
