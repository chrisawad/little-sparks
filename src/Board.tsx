import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Delete } from 'lucide-react'
import { has, type View } from './display.ts'
import { renderScreen } from './screen.ts'

type SoundTap = (letter?: number) => void

export function LiveCard({ view, onSound }: { view: View, onSound?: SoundTap }) {
  if (view.kind !== 'word' || !onSound) return <DisplayCard view={view} />
  const {word, highlight} = view
  // The blank area and letters are siblings. A letter tap can never also
  // advance the sound, and the focused letter stays mounted across changes.
  return <div className="live-card">
    <div className="screen word reading-card" role="group" aria-label={'Read ' + word}>
      <button className="sound-step" aria-label="Advance sound" onClick={() => onSound()} />
      <div className="print">
        {[...word].map((letter, index) => {
          const active = !!highlight && index >= highlight[0] && index < highlight[1]
          return <button key={index} className={'letter' + (active ? ' sound' : '')}
            aria-label={letter + ', letter ' + (index + 1)} aria-pressed={active}
            onClick={() => onSound(index)}>{letter}</button>
        })}
      </div>
    </div>
  </div>
}

function DisplayCard({ view }: { view: View }) {
  const root = useRef<HTMLSpanElement>(null)
  const signature = JSON.stringify(view)
  useLayoutEffect(() => { renderScreen(root.current!, view) }, [signature])
  return <span className="live-card" ref={root} />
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
