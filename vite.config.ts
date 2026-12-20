import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { build } from 'esbuild'
import { attachPreviewRooms } from './scripts/rooms.mjs'

const rooms: Plugin = {
  name: 'little-sparks-local-rooms',
  configureServer(server) {
    if (server.httpServer) attachPreviewRooms(server.httpServer)
  },
  configurePreviewServer(server) {
    attachPreviewRooms(server.httpServer)
  },
}

// CAF must run first. Keep both the transport and the screen in one classic
// deferred script, with no dependencies on React or the phone's private deck.
async function receiverBundle() {
  const result = await build({
    entryPoints: ['src/receiver.ts'], format: 'iife', target: 'es2018',
    bundle: true, minify: true, write: false,
  })
  return result.outputFiles[0].text
}

const receiver: Plugin = {
  name: 'little-sparks-receiver',
  configureServer(server) {
    server.middlewares.use('/receiver.js', (_, response, next) => {
      receiverBundle().then(js => {
        response.setHeader('Content-Type', 'application/javascript')
        response.end(js)
      }).catch(next)
    })
  },
  async generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'receiver.js', source: await receiverBundle() })
  },
}

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), receiver, rooms],
  // The browser preview is for local development only. A Chromecast loads
  // public/receiver.html directly, with no join page or remote-control code.
  build: { rollupOptions: { input: mode === 'pages'
    ? ['index.html', 'play.html'] : ['index.html', 'tv.html', 'play.html'] } },
  server: { port: 5186 },
  preview: { port: 4186 },
}))
