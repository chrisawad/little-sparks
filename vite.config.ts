import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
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

// The pinned Cast v1.0.0 has no options for these two sleep policies.
// Scope them to this game's bundles and fail on an unexpected upstream edit.
function castPolicy(source: string, before: string, after: string) {
  if (source.split(before).length !== 2) throw new Error('Review the Little Sparks Cast sleep policy: ' + before)
  return source.replace(before, after)
}
const senderPolicy: Plugin = {
  name: 'little-sparks-cast-resume',
  enforce: 'pre',
  transform(source, id) {
    if (!id.endsWith('/@chrisawad/cast/sender.ts')) return
    // A failed wake probe should signal disconnection so the controller
    // can retry without ending the TV session.
    return castPolicy(source, 'if (!alive) return endSession()', 'if (!alive) return update(false)')
  },
}

// CAF must run first. Keep both the transport and the screen in one classic
// deferred script, with no dependencies on React or the phone's private deck.
async function receiverBundle() {
  const result = await build({
    entryPoints: ['src/receiver.ts'], format: 'iife', target: 'es2018',
    bundle: true, minify: true, write: false,
    plugins: [{
      name: 'little-sparks-cast-grace-period',
      setup(bundle) {
        bundle.onLoad({ filter: /[\\/]@chrisawad[\\/]cast[\\/]receiver\.ts$/ }, async ({path}) => ({
          // Disconnect still clears the board and silences the TV immediately.
          contents: castPolicy(await readFile(path,'utf8'), '}, 60_000)', '}, 10 * 60_000)'),
          loader:'ts', watchFiles:[path],
        }))
      },
    }],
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

export default defineConfig({
  base: './',
  plugins: [react(), senderPolicy, receiver, rooms],
  optimizeDeps: { exclude: ['@chrisawad/cast/sender'] },
  // Browser TVs join a read-only room. Direct Cast always uses receiver.html.
  build: { rollupOptions: { input: ['index.html', 'play.html', 'tv.html'] } },
  server: { port: 5186 },
  preview: { port: 4186 },
})
