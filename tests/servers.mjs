import { build, preview } from 'vite'
import { execFileSync } from 'node:child_process'
import { homePreview } from '../scripts/home.mjs'
import { WebSocketServer } from 'ws'

// Introduce two real PeerJS endpoints over loopback. Only connection offers,
// answers, and ICE candidates pass through here. The browser data channel
// carries the actual family-room traffic.
const peers = new Map()
const signaling = new WebSocketServer({host:'127.0.0.1',port:4219})
signaling.on('connection',(socket,request)=>{
  const id = new URL(request.url,'http://127.0.0.1').searchParams.get('id')
  if (!id?.startsWith('little-sparks-family-v1-') || peers.has(id)) {
    socket.send(JSON.stringify({type:'ID-TAKEN'}))
    return socket.close()
  }
  peers.set(id,socket)
  socket.once('close',()=>peers.delete(id))
  socket.on('message',raw=>{
    const msg = JSON.parse(raw.toString())
    if (!['OFFER','ANSWER','CANDIDATE'].includes(msg.type)) return
    const other = peers.get(msg.dst)
    if (other) other.send(JSON.stringify({...msg,src:id}))
    else if (msg.type === 'OFFER') socket.send(JSON.stringify({type:'EXPIRE',src:msg.dst}))
  })
  socket.send(JSON.stringify({type:'OPEN'}))
})

// Build isolated production copies. The fake registration never enters dist.
for (const [name, port, appId] of [['local', 4216, ''], ['pages', 4220, ''], ['cast', 4217, 'DEADBEEF']]) {
  const outDir = '.browser-build/' + name
  await build({
    mode: name === 'local' ? 'production' : 'pages',
    define: {
      'import.meta.env.VITE_CAST_APP_ID': JSON.stringify(appId),
      'import.meta.env.VITE_ROOM_TEST_PORT': JSON.stringify(appId ? '4219' : ''),
    },
    build: { outDir },
  })
  execFileSync(process.execPath, ['scripts/offline.mjs', outDir])
  if (name === 'local') await homePreview('127.0.0.1',4218,outDir)
  await preview({ build: { outDir }, preview: { host: '127.0.0.1', strictPort: true, port } })
}
