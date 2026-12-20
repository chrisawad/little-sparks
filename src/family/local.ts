import { startRoom } from '@chrisawad/multiplayer/group-room'
import { guestToken, hostFor, validResponse } from '@chrisawad/multiplayer/group-state'
import { integer, object } from '../display.ts'
import type { Connection, Family, Join, Receive, Response, Rules } from './protocol.ts'

// The home network already has a socket to the computer. Expose each ordered
// channel to the package's host, including on browsers without HTTP WebRTC.
function participant(send: (value:string|null)=>void) {
  type Handler = (data?: string) => void
  const events = new Map<string, Handler[]>()
  const link = {
    open: true,
    send,
    on(name:string, fn:Handler) {
      events.set(name,[...events.get(name) ?? [],fn])
    },
    close() {
      if (link.open) {
        send(null)
        link.finish()
      }
    },
    finish() {
      if (!link.open) return
      link.open = false
      events.get('close')?.forEach(fn=>fn())
    },
    data(text:string) { events.get('data')?.forEach(fn=>fn(text)) },
  }
  return link
}

export function openLocal(rules:Rules, request:Join, receive:Receive, lost:()=>void): Connection {
  const host = hostFor<Family>(rules,request)
  const code = host?.code ?? ('code' in request ? request.code : '')
  const url = new URL('./family/' + (host ? 'host/' : 'child/') + code,location.href)
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  const socket = new WebSocket(url)
  let room: ReturnType<typeof startRoom<Family>> | undefined
  const clients = new Map<number,ReturnType<typeof participant>>()
  let closed = false
  let seat:number|'tv' = 0
  let ready = false
  let probe = 0
  let waiting: number | undefined
  const opening = window.setTimeout(disconnect,8500)
  function send(value:object) {
    if (!closed && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(value))
  }
  function close() {
    if (closed) return
    closed = true
    clearTimeout(opening)
    clearTimeout(waiting)
    room?.close(false)
    clients.forEach(client => client.finish())
    clients.clear()
    socket.close()
  }
  function disconnect() {
    if (closed) return
    close()
    lost()
  }
  function fail(message:string) {
    if (closed) return
    close()
    receive({type:'error',message,fatal:true})
  }
  socket.onclose = event => {
    if (event.code === 4003) return fail('This room is full.')
    if (event.code === 4004 && request.type !== 'resume') return fail('Room not found. Check the code and try again.')
    disconnect()
  }
  socket.onopen = () => { if (!host) send(request) }
  socket.onmessage = event => {
    if (closed) return
    try {
      const value:unknown = JSON.parse(event.data)
      if (!object(value)) return
      if (host) {
        if (value.ready && !room) {
          ready = true
          clearTimeout(opening)
          room = startRoom<Family>(rules,host,receive,()=>{})
          room.start()
          return
        }
        const id = value.id
        if (!room || !integer(id,1)) return
        if (value.open && !clients.has(id)) {
          const client = participant(packet => send({id,packet}))
          clients.set(id,client)
          // startRoom uses open/send/close/on, the data-channel subset above.
          room.accept(client as unknown as Parameters<typeof room.accept>[0])
        } else if (value.packet === null) {
          clients.get(id)?.finish()
          clients.delete(id)
        } else if (typeof value.packet === 'string') clients.get(id)?.data(value.packet)
        return
      }
      const data = value as Response
      if (!seat && data.type === 'welcome' && data.code === code && request.type === 'watch' &&
          data.role === 'tv' && data.token === '') {
        seat = 'tv'
      } else if (!seat && data.type === 'welcome' && data.code === code && request.type !== 'watch' &&
          integer(data.role,1,7) && guestToken(data.token) && (request.type !== 'resume' || request.token === data.token)) {
        seat = data.role
      } else if ((!seat && data.type !== 'error') || !validResponse<Family>(rules,data,seat)) {
        return fail('The room sent an unreadable card.')
      }
      if (data.type === 'state') {
        if (data.probe !== undefined && data.probe !== probe) return
        ready = true
        clearTimeout(opening)
        clearTimeout(waiting)
        waiting = undefined
        seat = data.seat ?? seat
      }
      receive(data)
    } catch { fail('This room could not connect. Please try again.') }
  }
  return {
    close,
    refresh() {
      if (!ready || closed || socket.readyState !== WebSocket.OPEN) return false
      if (!room && waiting === undefined) {
        send({type:'sync',probe:++probe})
        waiting = window.setTimeout(disconnect,3500)
      }
      return true
    },
    send(message) {
      if (closed || !ready) return
      if (room) room.play(message)
      else send(message)
    },
  }
}
