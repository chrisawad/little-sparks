import type { Connection, Join, Receive, Rules } from './protocol.ts'

export const home = document.documentElement.hasAttribute('data-home')
export const loopback = ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
const testPort = loopback && Number(import.meta.env.VITE_ROOM_TEST_PORT)
export const local = home || (loopback && !testPort)
export const joinURL = (code = '') => {
  // Older installed games cached play.html without checking for updates.
  // A new entry path reaches the current child screen even on those devices.
  const url = new URL(home ? '/play/' : import.meta.env.PROD ? './join.html' : './play.html',location.href)
  if (code) url.hash = 'room=' + code
  return url.href
}

// Load the networking code only after an intentional join or room creation.
export async function transport(rules:Rules): Promise<(request:Join, receive:Receive, lost:()=>void)=>Connection> {
  if (local) {
    const { openLocal } = await import('./local.ts')
    return (request,receive,lost) => openLocal(rules, request, receive, lost)
  }
  const { createGroupMultiplayer } = await import('@chrisawad/multiplayer/group')
  if (testPort) {
    // The local WebRTC integration test uses only loopback signaling.
    const options = {host:'127.0.0.1', port:testPort, secure:false, path:'/',config:{iceServers:[]}}
    rules.peerOptions = options
  }
  return createGroupMultiplayer(rules)
}
