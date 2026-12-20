import type { television } from '../screen.ts'
import { cleanCode, codePattern } from './protocol.ts'
import { roomRules } from './rules.ts'
import { familySession, read, store } from './session.ts'
import { screenHistory } from '../history.ts'

// A browser on a TV or tablet can watch without becoming a player. This
// entry never imports the controller, the private deck, or the sender SDK.
export function watchRoom(display: ReturnType<typeof television>) {
  const room = familySession('tv', roomRules())
  const invite = new URLSearchParams(location.hash.slice(1)).get('room')?.toUpperCase()
  const root = document.getElementById('screen')!
  // Strip the invitation before recording any history. Keep the current
  // room in tab storage just long enough to recover a display on reload.
  if (location.hash) history.replaceState(null, '', location.pathname)
  const pages = screenHistory('tv', ['watch'] as const)
  const key = 'little-sparks.family.v1.tv.room'
  const saved = pages.get().length ? read(key) : null
  let previous = ''
  pages.subscribe(() => {
    if (pages.get().length) {
      if (previous) connect(previous)
      else pages.back()
    } else if (!['off','ended','error'].includes(room.get().phase)) room.leave()
  })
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
    store(key,null)
    if (phase === 'ended' || phase === 'error') previous = ''
    if (pages.get().length) pages.back()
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
    previous = code
    if (!pages.get().length) {
      pages.push('watch')
      return
    }
    store(key,code)
    room.join(code)
  }
  room.subscribe(paint)
  if (invite && codePattern.test(invite)) connect(invite)
  else if (typeof saved === 'string' && codePattern.test(saved)) connect(saved)
  else paint()
}
