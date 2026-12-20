(() => {
  const channel = new BroadcastChannel('test-cast')
  const receiver = window.receiver = {
    data: [], replies: [], stopped: false,
    inject(senderId, data) { receiver.onMessage({senderId, data}) },
  }
  const context = {
    addCustomMessageListener(namespace, callback) {
      receiver.namespace = namespace
      receiver.onMessage = callback
    },
    sendCustomMessage(namespace, to, data) {
      receiver.replies.push({ to, data })
      channel.postMessage({namespace,to,data})
    },
    addEventListener(_,callback) { receiver.disconnect = callback },
    start(options) { receiver.options = options },
    getSenders() { return [] },
    stop() { receiver.stopped = true },
  }
  channel.onmessage = ({data: message}) => {
    if (message.disconnect) receiver.disconnect({senderId:message.disconnect})
    if (message.namespace === receiver.namespace && message.senderId) {
      receiver.data.push(message.data)
      receiver.onMessage(message)
    }
  }
  window.cast = { framework: {
    CastReceiverContext: { getInstance: () => context },
    system: { EventType: { SENDER_DISCONNECTED: 'disconnect' }, MessageType: { JSON: 'json' } },
  }}
})()
