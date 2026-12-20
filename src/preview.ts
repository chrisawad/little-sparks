import { previewPrefix } from './display.ts'
import { television } from './screen.ts'
import { homeLink, homeMode } from './home-link.ts'

const display = television()
const id = location.hash.slice(1)
if (homeMode) {
  const link = homeLink(status => {
    display.clear()
    document.querySelector('#screen p')!.textContent = status === 'off' ?
      'The connection is blocked. Open the preview in another browser.' : 'Connecting to the local preview…'
  }, data => {
    if (data !== null) return display.receive(data)
    display.clear()
    const stage = document.querySelector('#screen .waiting')!
    stage.classList.add('join')
    stage.querySelector('p')!.textContent = 'Scan with a phone on the same Wi-Fi.'
    const code = document.createElement('a')
    code.href = './controller'
    code.target = '_blank'
    code.rel = 'noopener noreferrer'
    const qr = new Image()
    qr.src = './join.svg'
    qr.alt = 'Open the phone controller'
    code.append(qr)
    stage.append(code)
  })
  link.connect()
} else if (import.meta.env.MODE !== 'pages' && /^[a-f0-9]{24}$/.test(id) && 'BroadcastChannel' in window) {
  const channel = new BroadcastChannel(previewPrefix + id)
  channel.onmessage = ({ data }) => {
    if (data === 'close') display.clear()
    else display.receive(data)
  }
  const refresh = () => channel.postMessage('ready')
  window.addEventListener('pageshow', refresh)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
  refresh()
} else {
  void import('./family/tv.ts').then(({watchRoom})=>watchRoom(display)).catch(()=>{
    document.querySelector('#screen p')!.textContent = 'Please check the connection and reopen this page.'
  })
}
