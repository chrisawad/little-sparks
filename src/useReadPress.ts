import { useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from 'react'

type Press = { id: number, x: number, y: number, timer?: number }
type BoardPointer = PointerEvent<HTMLDivElement>
const holdMs = 500
const moveTolerance = 12

// Only the main board has a Picture / Next action. Keep ordinary taps as
// native clicks so the individual letters and sound buttons still work.
export function useReadPress(reading: boolean, action?: () => void) {
  const press = useRef<Press | null>(null)
  const ignoreClick = useRef(false)
  const reveal = useRef(action)
  const enabled = !!action

  function end() {
    window.clearTimeout(press.current?.timer)
    press.current = null
  }
  function cancel() {
    if (press.current) ignoreClick.current = true
    end()
  }

  // A family member can highlight another sound while the host is holding.
  useLayoutEffect(() => { reveal.current = reading ? action : undefined }, [reading, action])
  useLayoutEffect(() => {
    if (!enabled) return
    // Another finger, even outside the board, interrupts this gesture.
    window.addEventListener('pointerdown', cancel, true)
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      end()
      window.removeEventListener('pointerdown', cancel, true)
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [enabled])

  if (!action) return
  return {
    onPointerDown(e: BoardPointer) {
      if (!e.isPrimary || e.button !== 0 || e.ctrlKey) return
      ignoreClick.current = false
      const current: Press = { id: e.pointerId, x: e.clientX, y: e.clientY }
      press.current = current
      if (reading) current.timer = window.setTimeout(() => {
        // The browser may send a click to the newly revealed card on release.
        ignoreClick.current = true
        reveal.current?.()
      }, holdMs)
    },
    onPointerMove(e: BoardPointer) {
      const p = press.current
      if (p?.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > moveTolerance) cancel()
    },
    onPointerUp(e: BoardPointer) {
      if (press.current?.id === e.pointerId) end()
    },
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onLostPointerCapture: cancel,
    onContextMenu(e: MouseEvent) {
      if (press.current) e.preventDefault()
    },
    onClickCapture(e: MouseEvent) {
      if (ignoreClick.current && e.detail) e.stopPropagation()
    },
    onClick(e: MouseEvent) {
      if (!reading && e.target instanceof Element && !e.target.closest('button')) action()
    },
  }
}
