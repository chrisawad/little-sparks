// Only screen names go in browser history. No private room codes, player
// tickets, puzzle answers or invite URLs need to travel with a Back step.
export function screenHistory<T extends string>(name: string, screens: readonly T[]) {
  const read = (state: unknown): T[] | null => {
    if (!state || typeof state !== 'object' || !('sparks' in state) || state.sparks !== name ||
      !('path' in state) || !Array.isArray(state.path) || !state.path.every(item => screens.includes(item))) return null
    return state.path
  }
  const listeners = new Set<() => void>()
  let path = read(history.state) ?? []
  let moving = false
  function publish(next: T[]) {
    moving = false
    path = next
    listeners.forEach(listener => listener())
  }
  function replace(next: T[]) {
    try { history.replaceState({ sparks: name, path: next }, '') } catch { /* Restricted browser. */ }
    publish(next)
  }
  if (!read(history.state)) replace([])
  window.addEventListener('popstate', event => publish(read(event.state) ?? []))

  function push(screen: T) {
    const next = [...path, screen]
    try { history.pushState({ sparks: name, path: next }, '') } catch { /* Keep the visible controls usable. */ }
    publish(next)
  }
  function back(steps = 1) {
    if (moving || !path.length || steps < 1) return
    const distance = Math.min(steps, path.length)
    // Never send a close button back past the app's own first screen.
    if (distance < history.length && read(history.state)?.length === path.length) {
      try {
        moving = true
        history.go(-distance)
        return
      } catch { /* Fall through to local dismissal. */ }
    }
    replace(path.slice(0, -distance))
  }
  return {
    get: () => path,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    push, replace, back,
  }
}
