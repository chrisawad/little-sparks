import { useRef, type MouseEvent, type PointerEvent } from 'react'
import { has } from './display.ts'

export type FillCells = (indices: number[]) => void
type FrameEvent = PointerEvent<HTMLDivElement>
type Stroke = {
  id: number, cell: HTMLButtonElement, x: number, y: number, moved: boolean, added: number
}

// Keep taps as native button clicks. A swipe only adds marks, even when it
// starts on a dot, doubles back, or crosses into another ten-frame.
export function useFrameDrag(marks: number, fill?: FillCells, allowed?: (mask: number) => boolean) {
  const stroke = useRef<Stroke | null>(null)
  const skipClick = useRef(false)

  function start(e: FrameEvent) {
    if (!e.isPrimary || e.button !== 0) return
    skipClick.current = false
    const cell = e.target instanceof Element && e.target.closest<HTMLButtonElement>('button.cell')
    if (!fill || !cell) return
    cell.setPointerCapture(e.pointerId)
    stroke.current = { id:e.pointerId, cell, x:e.clientX, y:e.clientY, moved:false, added:0 }
  }

  function move(e: FrameEvent) {
    const drag = stroke.current
    if (!drag || drag.id !== e.pointerId || !fill) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    const distance = Math.hypot(dx,dy)
    if (!distance || (!drag.moved && distance < 7)) return
    drag.moved = skipClick.current = true
    const indices: number[] = []
    // Sample along the path so even a single fast move covers intermediate
    // cells. Hit testing also skips the gap between frames and the controls.
    const steps = Math.ceil(distance / 8)
    for (let i = 0; i <= steps; i++) {
      const el = document.elementFromPoint(drag.x + dx*i/steps,drag.y + dy*i/steps)?.closest<HTMLElement>('[data-cell]')
      if (!el || !e.currentTarget.contains(el)) continue
      const index = Number(el.dataset.cell)
      const current = marks | drag.added
      if (has(current,index) || (allowed && !allowed(current | (1 << index)))) continue
      drag.added |= 1 << index
      indices.push(index)
    }
    drag.x = e.clientX
    drag.y = e.clientY
    if (indices.length) fill(indices)
  }

  function end(e: FrameEvent) {
    if (stroke.current?.id === e.pointerId) stroke.current = null
  }

  return {
    onPointerDown: start,
    onPointerMove: move,
    onPointerUp(e: FrameEvent) {
      const drag = stroke.current
      if (!drag || drag.id !== e.pointerId) return
      move(e)
      end(e)
      // Chrome can suppress a tap immediately after a fast swipe. Activate
      // the button on touch release and ignore a later synthesized click.
      if (!drag.moved && e.pointerType === 'touch') {
        skipClick.current = true
        drag.cell.click()
      }
    },
    onPointerCancel: end,
    onLostPointerCapture: end,
    onClickCapture(e: MouseEvent<HTMLDivElement>) {
      if (!skipClick.current || !e.detail) return
      skipClick.current = false
      e.stopPropagation()
    },
  }
}
