import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { Delete, Pointer } from 'lucide-react'
import { count, equation, filled, has, problem, validMarkers, type View } from './display.ts'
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

// A partial number stays on the device entering it.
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

// Share one native action between touch, keyboard and assistive technology.
// A background tap must never also count as a cell or toolbar action.
export function tapAroundFrame(event: MouseEvent<HTMLDivElement>) {
  if (!(event.target instanceof Element) || event.target.closest(
    'button, a, input, label, summary, dialog, header, footer, .room-status, .update-notice'
  )) return
  event.currentTarget.querySelector<HTMLButtonElement>('.make-action')?.click()
}

export function MakeBoard({ target, dots, checked, onToggle, onAction }: {
  target: number, dots: number, checked: boolean, onToggle?: (index: number) => void, onAction?: () => void
}) {
  const correct = checked && count(dots) === target
  const active = onAction && (!correct || (target !== 0 && target !== 10))
  const cue = correct ? 'Tap anywhere for another way' : 'Tap outside the boxes to check'
  return <div className={'math make-board' + (correct ? ' correct' : '')}>
    {active ? <button className="make-action" aria-label={(correct ? 'Show another way to make ' : 'Check ') + target}
      onClick={onAction}>
      <span className="goal">{target}</span>
    </button> : <div className="goal">{target}</div>}
    <HandFrame blue={dots} onToggle={correct ? undefined : onToggle} />
    {active && <span className="tap-cue" aria-hidden="true"><Pointer />{cue}</span>}
  </div>
}

// Both interactive devices draw the same problem. A negative change marks
// blue dots as taken away. A positive change fills empty spaces with diamonds.
export function CalculationBoard({start, change, markers, total, guess, toggle}: {
  start: number, change: number, markers: number, total?: number, guess: string, toggle?: (index: number) => void
}) {
  const double = Math.max(start, start + change) > 10
  const text = equation(start, change, total)
  const allowed = (index: number) => validMarkers(start, change, markers ^ (1 << index))
  const frame = (offset: number) => <HandFrame offset={offset} blue={filled(start)}
    added={change > 0 ? markers : 0} removed={change < 0 ? markers : undefined}
    allowed={allowed} onToggle={toggle} />
  return <div className={'math addition' + (double ? ' double' : '')}>
    <div className={'expression' + (text.length > 13 ? ' split' : '')}>
      {toggle ? <>{problem(start,change)} = <output className="guess" aria-label="Your answer">{guess || '?'}</output></> : text}
    </div>
    {frame(0)}
    {double && frame(10)}
  </div>
}

function HandFrame({ blue, added = 0, removed, offset = 0, onToggle, allowed }: {
  blue: number, added?: number, removed?: number, offset?: number, onToggle?: (index: number) => void, allowed?: (index: number) => boolean
}) {
  return <div className="ten-frame" role="group" aria-label={offset ? 'Second ten-frame' : 'Ten-frame'}>
    {Array.from({ length: 10 }, (_, pos) => {
      const index = pos + offset
      const crossed = removed !== undefined && has(removed, index)
      const dot = has(blue, index) && !crossed
      const diamond = has(added, index)
      const disabled = !onToggle || (allowed && !allowed(index))
      const label = (offset ? 'Second frame, ' : '') + 'Row ' + (pos < 5 ? 1 : 2) + ', column ' + (pos % 5 + 1)
      const status = crossed ? 'crossed-out dot' : dot ? (allowed && removed === undefined ? 'fixed dot' : 'dot') :
        diamond ? 'diamond' : 'empty'
      return <button key={index} className="cell" aria-label={label + ', ' + status}
        disabled={disabled} aria-pressed={removed === undefined ? dot || diamond : crossed} onClick={() => onToggle?.(index)}>
        {(dot || diamond || crossed) && <span className={crossed ? 'crossed' : dot ? 'dot' : 'diamond'} />}
      </button>
    })}
  </div>
}
