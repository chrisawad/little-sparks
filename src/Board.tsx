import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Delete } from 'lucide-react'
import { has, type View } from './display.ts'
import { renderScreen } from './screen.ts'

export function LiveCard({ view }: { view: View }) {
  const root = useRef<HTMLDivElement>(null)
  const signature = JSON.stringify(view)
  useLayoutEffect(() => { renderScreen(root.current!, view) }, [signature])
  return <div className="live-card" ref={root} />
}

// The keypad works independently of the counters. Draft numbers stay on
// the device entering them until the child explicitly sends a guess.
export function NumberKeys({value,onDigit,children}:{
  value:string, onDigit:(digit:string)=>void, children:ReactNode
}) {
  return <>
    <div className="keypad" role="group" aria-label="Enter a number">
      {[1,2,3,4,5,6,7,8,9,0].map(d=><button key={d} onClick={()=>onDigit(String(d))}>{d}</button>)}
    </div>
    <div className="entry">
      <button aria-label="Erase digit" className="secondary" disabled={!value} onClick={()=>onDigit('erase')}>
        <Delete aria-hidden="true" />
      </button>
      {children}
    </div>
  </>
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
