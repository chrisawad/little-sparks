import type { Snapshot } from './display.ts'

// Set only by the optional local preview process. Static builds keep using
// the tab preview and the shared Google Cast transport without a server.
export const homeMode = document.documentElement.hasAttribute('data-home')
export type LinkState = 'connecting' | 'linked' | 'busy' | 'off'

export function homeLink(status: (state: LinkState) => void, receive?: (data: unknown) => void) {
  const endpoint = new URL('./link', location.href)
  endpoint.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  let connection: WebSocket | null = null
  let retry: number | undefined
  let enabled = false
  function connect() {
    if (connection) return
    clearTimeout(retry)
    enabled = true
    status('connecting')
    let socket: WebSocket
    try {
      socket = new WebSocket(endpoint)
    } catch {
      // Browser policy can disable WebSockets. Keep local play available.
      status('off')
      enabled = false
      return
    }
    connection = socket
    socket.onmessage = event => {
      if (connection !== socket) return
      if (event.data === 'paired') return status('linked')
      if (event.data === 'waiting') return receive?.(null)
      try { receive?.(JSON.parse(event.data)) } catch { /* Invalid message */ }
    }
    socket.onclose = event => {
      if (connection !== socket) return
      connection = null
      if (event.code === 4001) {
        enabled = false
        status('busy')
        return
      }
      status('connecting')
      retry = window.setTimeout(connect, 2000)
    }
  }
  function close() {
    clearTimeout(retry)
    connection?.close()
    connection = null
  }
  window.addEventListener('pagehide', close)
  window.addEventListener('pageshow', () => { if (enabled && !connection) connect() })
  return {
    connect,
    stop() {
      enabled = false
      close()
      status('off')
    },
    send(data: Snapshot) {
      if (connection?.readyState === WebSocket.OPEN) connection.send(JSON.stringify(data))
    },
  }
}
