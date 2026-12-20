import { WebSocket, WebSocketServer } from 'ws'

// A local substitute for the network link only. The shared multiplayer
// package on the parent's device still handles seats, tokens, and moves.
// The server forwards each packet to one socket. No game or seats are saved.
export function keepAlive(connection) {
  connection.on('error', () => connection.terminate())
  // A phone can lose Wi-Fi without closing TCP. Browsers answer automatically
  // even while nobody is touching the screen. This never times a child's turn.
  let pending = false
  const ping = setInterval(() => {
    if (connection.readyState !== WebSocket.OPEN) return
    if (pending) return connection.terminate()
    pending = true
    connection.ping()
  }, 12_000)
  connection.on('pong', () => { pending = false })
  connection.once('close', () => clearInterval(ping))
}

export function familyBridge() {
  const hub = new WebSocketServer({ noServer:true, maxPayload:16_384, perMessageDeflate:false })
  const hosts = new Map()
  const send = (client,message) => {
    if (client?.readyState === WebSocket.OPEN) client.send(JSON.stringify(message))
  }
  function connect(socket,role,code) {
    keepAlive(socket)
    if (role === 'host') {
      if (hosts.has(code)) return socket.close(4002)
      const room = { host:socket, children:new Map(), id:0 }
      hosts.set(code,room)
      socket.on('message', (data,binary) => {
        if (binary) return
        try {
          const {id,packet} = JSON.parse(data.toString())
          const child = room.children.get(id)
          if (!child || child.readyState !== WebSocket.OPEN) return
          if (packet === null) child.close()
          else if (typeof packet === 'string') child.send(packet)
        } catch { /* Discard malformed packets. */ }
      })
      socket.once('close', () => {
        hosts.delete(code)
        for (const child of room.children.values()) child.close(1012)
      })
      return send(socket,{ready:true})
    }
    const room = hosts.get(code)
    if (!room || room.host.readyState !== WebSocket.OPEN) return socket.close(4004)
    if (room.children.size >= 12) return socket.close(4003)
    const id = ++room.id
    room.children.set(id,socket)
    send(room.host,{id,open:true})
    socket.on('message',(packet,binary) => {
      if (!binary && packet.length <= 2048) send(room.host,{id,packet:packet.toString()})
    })
    socket.once('close', () => {
      room.children.delete(id)
      send(room.host,{id,packet:null})
    })
  }
  return (request,socket,head,path,allowHost) => {
    const match = /^family\/(host|child)\/([A-HJ-NP-Z2-9]{6})$/.exec(path)
    if (!match || (!allowHost && match[1] === 'host')) return false
    hub.handleUpgrade(request,socket,head,client => connect(client,match[1],match[2]))
    return true
  }
}

export function attachPreviewRooms(server) {
  const route = familyBridge()
  server.on('upgrade', (request,socket,head) => {
    if (!request.url?.startsWith('/family/')) return
    const host = request.headers.host
    if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
        request.headers.origin !== 'http://' + host ||
        !route(request,socket,head,request.url.slice(1),true)) socket.destroy()
  })
}
