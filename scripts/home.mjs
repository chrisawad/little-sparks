// Optional local playtest. The installed game and Google Cast never require
// this process. The TV and its join code are available on loopback only.
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { networkInterfaces } from 'node:os'
import { readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { once } from 'node:events'
import QRCode from 'qrcode'
import { WebSocketServer, WebSocket } from 'ws'
import { isNewer, validSnapshot } from '../src/display.ts'
import { familyBridge, keepAlive } from './rooms.mjs'

const loopback = '127.0.0.1'
const types = {
  js: 'application/javascript', html: 'text/html', css: 'text/css',
  woff2: 'font/woff2', webp: 'image/webp', svg: 'image/svg+xml', png:'image/png',
}

export async function homePreview(address, port = 4188, dir = 'dist') {
  const local = Object.values(networkInterfaces()).flat().find(v => v.address === address && v.family === 'IPv4')
  if (!local || !(address === loopback || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address))) {
    throw new Error('Supply this computer’s private Wi-Fi IPv4 address. Example: npm run home -- 192.168.1.12')
  }
  const prefix = '/' + randomBytes(16).toString('hex') + '/'
  const phone = 'http://' + address + ':' + port + prefix
  const tv = 'http://' + loopback + ':' + port + '/'
  const files = new Map()
  // Only the static build is served. No file paths come from the request.
  for (const entry of await readdir(dir, {recursive:true, withFileTypes:true})) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    const name = relative(dir, path).replaceAll('\\', '/')
    if (!/^(assets\/[^/]+\.(css|js)|art\/\w+\.webp|fonts\/\w+\.woff2|display\.css|spark\.svg)$/.test(name)) continue
    files.set(name, await readFile(path))
  }
  const html = async name => (await readFile(join(dir,name),'utf8'))
    .replace('<html lang="en">','<html lang="en" data-home>')
    .replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g,'')
  const controller = await html('index.html')
  const screen = await html('tv.html')
  const player = await html('play.html')
  const family = familyBridge()
  // The playtest gallery is separate from both the production build and the
  // child page. Never serve arbitrary project files.
  const gallery = new Map()
  for (const file of await readdir('screenshots',{withFileTypes:true}).catch(()=>[])) {
    if (file.isFile() && /^(index\.html|gallery\.css|[a-z-]+\.png)$/.test(file.name))
      gallery.set('gallery/'+(file.name === 'index.html' ? '' : file.name),file.name)
  }
  const qr = await QRCode.toString(phone, {type:'svg',margin:3,color:{dark:'#223c60',light:'#ffffff'}})
  const hub = new WebSocketServer({ noServer:true, maxPayload:2048, perMessageDeflate:false })
  const viewers = new Set()
  let sender, latest
  const broadcast = msg => {
    for (const connection of viewers) {
      if (connection.readyState === WebSocket.OPEN) connection.send(msg)
    }
  }

  function attach(connection, watch) {
    keepAlive(connection)
    if (watch) {
      viewers.add(connection)
      connection.once('close', () => viewers.delete(connection))
      connection.send(latest ? JSON.stringify(latest) : 'waiting')
      return
    }
    if (sender && sender.readyState === WebSocket.OPEN) {
      connection.close(4001, 'TV in use')
      return
    }
    // A reload may arrive while the previous socket is still closing. Clear
    // its sequence before accepting a new controller's first round.
    if (sender) {
      latest = undefined
      broadcast('waiting')
    }
    sender = connection
    connection.once('close', () => {
      if (sender !== connection) return
      sender = latest = undefined
      broadcast('waiting')
    })
    connection.on('message', (data,binary) => {
      if (sender !== connection || binary) return
      try {
        const value = JSON.parse(data.toString())
        if (!validSnapshot(value) || !isNewer(value, latest)) return
        latest = value
        broadcast(JSON.stringify(value))
      } catch { /* Ignore malformed messages. */ }
    })
    connection.send('paired')
  }

  async function listen(host) {
    const authority = host + ':' + port
    const desktop = host === loopback
    const server = createServer((req,res) => {
      const send = (body = '', type = 'html', status = 200) => {
        res.writeHead(status, { 'Content-Type': types[type], 'Cache-Control':'no-store',
          'Referrer-Policy':'no-referrer', 'X-Content-Type-Options':'nosniff',
          'Content-Security-Policy': "default-src 'self'; connect-src 'self' ws://" + authority + "; frame-ancestors 'none'; object-src 'none'; base-uri 'none'" })
        res.end(body)
      }
      if (req.headers.host !== authority || req.method !== 'GET') return send('', 'html', 404)
      const url = req.url
      if (desktop && url === '/') return send(screen)
      if (desktop && url === '/join.svg') return send(qr,'svg')
      if (desktop && url === '/controller') {
        res.writeHead(302, { Location:phone, 'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer' })
        return res.end()
      }
      if (url === prefix) return send(controller)
      if (url === '/play/') return send(player)
      const path = url.startsWith('/play/') ? url.slice(6) :
        url.startsWith(prefix) ? url.slice(prefix.length) : desktop ? url.slice(1) : ''
      if (gallery.has(path) && (url.startsWith(prefix) || (desktop && url.startsWith('/gallery/')))) {
        const file = gallery.get(path)
        return readFile(join('screenshots',file))
          .then(contents=>send(contents,file.split('.').at(-1))).catch(()=>send('','html',404))
      }
      if (!files.has(path) || (url.startsWith('/play/') && /^assets\/index-.*\.js$/.test(path)))
        return send('', 'html', 404)
      send(files.get(path),path.split('.').at(-1))
    })
    server.on('upgrade',(req,socket,head) => {
      const watch = desktop && req.url === '/link'
      if (req.headers.host !== authority || req.headers.origin !== 'http://' + authority) return socket.destroy()
      if (req.url.startsWith(prefix) && family(req,socket,head,req.url.slice(prefix.length),true)) return
      if (req.url.startsWith('/play/') && family(req,socket,head,req.url.slice(6),false)) return
      if (!watch && req.url !== prefix + 'link') return socket.destroy()
      hub.handleUpgrade(req,socket,head,connection => attach(connection,watch))
    })
    server.listen(port, host)
    await once(server,'listening')
    return server
  }
  const screenServer = await listen(loopback)
  if (address !== loopback) {
    try { await listen(address) }
    catch (error) { screenServer.close(); throw error }
  }
  return { tv, phone }
}

if (import.meta.main) {
  const { tv, phone } = await homePreview(process.argv[2])
  console.log('TV and join code  ' + tv)
  console.log('Phone on Wi-Fi    ' + phone)
  console.log('Stop this process to end the preview. Each start creates a new link.')
}
