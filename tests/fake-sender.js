// In-memory SDK boundary only. The production sender still performs its
// normal pairing, probing, session recovery, serialization and queueing.
(() => {
  const channel = new BroadcastChannel('test-cast')
  const listeners = new Set()
  const changes = new Set()
  const discovery = new Set()
  const saved = sessionStorage.getItem('test.session')
  const fake = window.fake = {
    picker: 'success', sent: [], gestures: [], lookups: [], endings: [],
    available: 'NOT_CONNECTED',
    devices(found, notify = true) {
      fake.available = found ? 'NOT_CONNECTED' : 'NO_DEVICES_AVAILABLE'
      if (notify) discovery.forEach(listener => listener({castState:fake.available}))
    },
    options: null, id: saved, failNext: false, skipBoards: 0, pending: null,
    wake() { document.dispatchEvent(new Event('visibilitychange')) },
    rediscover(id) {
      fake.id = id
      changes.forEach(listener => listener({sessionState:'SESSION_RESUMED'}))
    },
    lose() {
      fake.id = null
      changes.forEach(listener => listener({sessionState:'SESSION_ENDED'}))
    },
  }
  const send = (namespace,data) => channel.postMessage({senderId:'phone',namespace,data})
  const session = {
    getSessionId: () => fake.id,
    addMessageListener: (_,callback) => listeners.add(callback),
    removeMessageListener: (_,callback) => listeners.delete(callback),
    async sendMessage(namespace, data) {
      fake.sent.push({namespace,data})
      if (fake.failNext) { fake.failNext = false; throw new Error('dropped') }
      if (data.type==='board'|| data.type==='view') {
        if(fake.skipBoards>0) { fake.skipBoards--; return }
        // The Cast message can include extra transport fields outside the actual view.
        data = {...data, requestId: 8001}
      }
      send(namespace,data)
    },
  }
  channel.onmessage = ({data: msg}) => {
    if (msg.to === 'phone') listeners.forEach(fn => fn(msg.namespace, JSON.stringify(msg.data)))
  }
  const context = {
    setOptions(options) { fake.options = options },
    getCurrentSession() { return fake.id ? session : null },
    getCastState() { return fake.available },
    addEventListener(name,callback) { (name === 'devices' ? discovery : changes).add(callback) },
    async requestSession() {
      fake.gestures.push(navigator.userActivation.isActive)
      if (fake.picker === 'wait') await new Promise(resolve => { fake.pending = resolve })
      else if (fake.picker !== 'success') throw { code: fake.picker }
      fake.id = 'session-one'
      sessionStorage.setItem('test.session', fake.id)
    },
    endCurrentSession(stop) {
      fake.endings.push(stop)
      channel.postMessage({disconnect:'phone'})
      fake.id = null
      sessionStorage.removeItem('test.session')
    },
  }
  window.chrome ??= {}
  window.chrome.cast = {
    media: {},
    requestSessionById(id) { fake.lookups.push(id) },
    AutoJoinPolicy: { TAB_AND_ORIGIN_SCOPED:'tab', PAGE_SCOPED:'page' },
  }
  window.cast = { framework: {
    CastContext: { getInstance: () => context },
    CastContextEventType: { SESSION_STATE_CHANGED: 'change', CAST_STATE_CHANGED: 'devices' },
    CastState: { NOT_CONNECTED: 'NOT_CONNECTED', NO_DEVICES_AVAILABLE: 'NO_DEVICES_AVAILABLE' },
  }}
  window.__onGCastApiAvailable(true)
})()
