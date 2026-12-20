import { useLayoutEffect, useRef } from 'react'
import { has, type View } from './display.ts'
import { renderScreen } from './screen.ts'

export function LiveCard({ view }: { view: View }) {
  const root = useRef<HTMLDivElement>(null)
  const signature = JSON.stringify(view)
  useLayoutEffect(() => { renderScreen(root.current!, view) }, [signature])
  return <div className="live-card" ref={root} />
}

export function HandFrame({ blue, added = 0, offset = 0, onToggle, allowed }: {
  blue: number, added?: number, offset?: number, onToggle?: (index: number) => void, allowed?: (index: number) => boolean
}) {
  return <div className="ten-frame" role="group" aria-label={offset ? 'Second ten-frame' : 'Ten-frame'}>
    {Array.from({ length: 10 }, (_, pos) => {
      const index = pos + offset
      const dot = has(blue, index)
      const diamond = has(added, index)
      const disabled = !onToggle || (allowed && !allowed(index))
      const label = (offset ? 'Second frame, ' : '') + 'Row ' + (pos < 5 ? 1 : 2) + ', column ' + (pos % 5 + 1)
      const status = dot ? (allowed ? 'fixed dot' : 'dot') : diamond ? 'diamond' : 'empty'
      return <button key={index} className="cell" aria-label={label + ', ' + status}
        disabled={disabled} aria-pressed={dot || diamond} onClick={() => onToggle?.(index)}>
        {(dot || diamond) && <span className={dot ? 'dot' : 'diamond'} />}
      </button>
    })}
  </div>
}
