import { Fragment, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { ArrowRight, Check, Delete, Image as Picture, Pointer, Shuffle } from 'lucide-react'
import { count, equation, filled, has, pairedRows, problem, readingParts, validMarkers, type View } from './display.ts'
import { renderScreen } from './screen.ts'
import type { NumberPad } from './history.ts'
import { useFrameDrag, type FillCells } from './useFrameDrag.ts'

type SoundTap = (letter?: number) => void

const icons = { check: Check, next: ArrowRight, compare: Shuffle, picture: Picture }
type Action = keyof typeof icons

export function BoardIcon({ kind }: { kind: Action }) {
  const Icon = icons[kind]
  return <span className={'board-icon ' + kind} aria-hidden="true"><Icon aria-hidden="true" /></span>
}

export function BoardAction({ kind, label, onClick }: { kind: Action, label: string, onClick: () => void }) {
  return <button className={'board-action ' + kind} aria-label={label} title={label} onClick={onClick}>
    <BoardIcon kind={kind} />
  </button>
}

export function ReadingBoard({ view, onSound, showParts, children }: {
  view: View, onSound: SoundTap, showParts?: boolean, children?: ReactNode
}) {
  const reading = view.kind === 'word'
  return <div className={reading ? 'read-board reading-card' : 'read-board'}>
    {reading ? <WordCard view={view} onSound={onSound}>
      {showParts && <div className="sounds" role="group" aria-label={'Sounds in ' + view.word}>
        {readingParts(view.word).map((part, i, parts) => {
          const start = parts.slice(0,i).join('').length
          const active = !!view.highlight && start >= view.highlight[0] && start < view.highlight[1]
          return <Fragment key={start}>
            {i > 0 && <span aria-hidden="true"> · </span>}
            <button className={active ? 'current' : ''} aria-pressed={active} aria-label={part + ', sound ' + (i + 1)}
              onClick={() => onSound(start)}>{part}</button>
          </Fragment>
        })}
      </div>}
    </WordCard> : <LiveCard view={view} />}
    {children}
  </div>
}

function WordCard({ view: { word, highlight }, onSound, children }: {
  view: Extract<View, { kind: 'word' }>, onSound: SoundTap, children?: ReactNode
}) {
  const blending = highlight?.[0] === 0 && highlight[1] === word.length
  return <>
    <button className="sound-step tap-cue" onClick={() => onSound()}
      aria-label={blending ? 'Say it all together. Tap to repeat sounds' : undefined}>
      <Pointer aria-hidden="true" /><span>{blending ? 'Say it all together' : 'Tap to highlight sounds'}</span>
    </button>
    <div className="live-card" role="group" aria-label={'Read ' + word}>
      <div className="screen word"><div className="print">
        {[...word].map((letter, index) => {
          const active = !!highlight && index >= highlight[0] && index < highlight[1]
          return <button key={index} className={'letter' + (active ? ' sound' : '')}
            aria-label={letter + ', letter ' + (index + 1)} aria-pressed={active}
            onClick={() => onSound(index)}>{letter}</button>
        })}
      </div>{children}</div>
    </div>
  </>
}

export function LiveCard({ view }: { view: View }) {
  const root = useRef<HTMLSpanElement>(null)
  const signature = JSON.stringify(view)
  useLayoutEffect(() => { renderScreen(root.current!, view) }, [signature])
  return <span className="live-card" ref={root} />
}

// A partial number stays on the device entering it.
export function NumberKeys({value,open,onDigit,children,disabled = false}:{
  value:string, open?:boolean, onDigit:(digit:string)=>void, children:ReactNode, disabled?:boolean
}) {
  const keys = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (open) keys.current?.scrollIntoView({block:'nearest'})
  }, [open])
  if (open === false) return <div className="number-choice">
    {!value && <span className="tap-cue"><Pointer aria-hidden="true" /> Tap ? to enter a number</span>}
    {children}
  </div>
  return <>
    <div className="keypad" id="number-pad" role="group" aria-label="Enter a number" ref={keys}>
      {[1,2,3,4,5,6,7,8,9,0].map(d=><button key={d} disabled={disabled} onClick={()=>onDigit(String(d))}>{d}</button>)}
    </div>
    <div className="entry">
      <button aria-label="Erase digit" className="secondary" disabled={disabled || !value} onClick={()=>onDigit('erase')}>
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
    'button, a, input, label, summary, dialog, header, footer, .room-status, .update-notice, .warning'
  )) return
  event.currentTarget.querySelector<HTMLButtonElement>('.make-board .board-action:is(.check, .compare)')?.click()
}

export function MakeBoard({ target, dots, checked, onToggle, onFill, onAction, children, kids }: {
  target: number, dots: number, checked: boolean, onToggle?: (index: number) => void, onAction?: () => void
  children?: ReactNode, kids?: boolean, onFill?: FillCells
}) {
  const correct = checked && count(dots) === target
  const drag = useFrameDrag(dots,correct ? undefined : onFill)
  const active = onAction && (!correct || pairedRows(dots) !== null)
  const cue = correct ? 'Tap anywhere for another way' : 'Tap outside the boxes to check'
  const feedback = !correct ? (count(dots) < target ? 'Try adding a dot.' : 'Try taking a dot away.') :
    active ? 'You made ' + target + '! Tap for equal rows.' :
    target > 0 && target % 2 === 0 ? target / 2 + ' + ' + target / 2 + ' = ' + target : 'You made ' + target + '!'
  return <div className={'math make-board' + (correct ? ' correct' : '')} {...drag}>
    <div className="math-head">
      <div className="goal">{target}</div>
      {active && <BoardAction kind={correct ? 'compare' : 'check'}
        label={(correct ? 'Show another way to make ' : 'Check ') + target} onClick={onAction} />}
    </div>
    <HandFrame blue={dots} onToggle={correct ? undefined : onToggle} />
    {kids && checked ?
      <p className="kid-feedback" role="status">{feedback}</p> :
      active && <span className="tap-cue" aria-hidden="true"><Pointer />{cue}</span>}
    {children}
  </div>
}

// Both interactive devices draw the same problem. A negative change marks
// blue dots as taken away. A positive change fills empty spaces with diamonds.
export function CalculationBoard({start, change, markers, total, guess, toggle, onFill, pad, children}: {
  start: number, change: number, markers: number, total?: number, guess: string, toggle?: (index: number) => void
  pad?: NumberPad, children?: ReactNode, onFill?: FillCells
}) {
  const drag = useFrameDrag(markers,toggle ? onFill : undefined,mask => validMarkers(start,change,mask))
  const double = Math.max(start, start + change) > 10
  const text = equation(start, change, total)
  const entry = useRef<HTMLButtonElement>(null)
  const open = pad?.open
  useLayoutEffect(() => {
    const trigger = entry.current
    // In landscape the number keys can precede the question in tab order.
    if (!open || !trigger?.matches(':focus-visible')) return
    document.getElementById('number-pad')?.querySelector('button')?.focus({preventScroll:true})
    return () => { if (trigger.isConnected) trigger.focus({preventScroll:true}) }
  }, [open])
  const allowed = (index: number) => validMarkers(start, change, markers ^ (1 << index))
  const frame = (offset: number) => <HandFrame offset={offset} blue={filled(start)}
    added={change > 0 ? markers : 0} removed={change < 0 ? markers : undefined}
    allowed={allowed} onToggle={toggle} />
  return <div className={'math addition' + (double ? ' double' : '')} {...drag}>
    <div className="math-head">
      <div className={'expression' + (text.length > 13 ? ' split' : '')}>
        {toggle ? <>{problem(start,change)} = {pad ?
          <button ref={entry} className="guess" aria-label={guess ? 'Your answer, ' + guess : 'Enter answer'}
            aria-expanded={pad.open} aria-controls={pad.open ? 'number-pad' : undefined}
            title={pad.open ? 'Hide number pad' : 'Enter answer'} onClick={pad.toggle}>{guess || '?'}</button> :
          <output className="guess" aria-label="Your answer">{guess || '?'}</output>}</> : text}
      </div>
      {total === undefined && children}
    </div>
    {frame(0)}
    {double && frame(10)}
    {total !== undefined && children}
  </div>
}

// Keep a fast swipe from turning into a browser fling that consumes the
// next tap on Check or a number key. React's touchmove listener is passive.
function frameTouch(frame: HTMLDivElement | null) {
  if (!frame) return
  const paint = (event: TouchEvent) => { if (event.cancelable) event.preventDefault() }
  frame.addEventListener('touchmove',paint,{passive:false})
  return () => frame.removeEventListener('touchmove',paint)
}

function HandFrame({ blue, added = 0, removed, offset = 0, onToggle, allowed }: {
  blue: number, added?: number, removed?: number, offset?: number, onToggle?: (index: number) => void, allowed?: (index: number) => boolean
}) {
  return <div className="ten-frame" role="group" aria-label={offset ? 'Second ten-frame' : 'Ten-frame'}
    ref={onToggle ? frameTouch : undefined} style={onToggle ? {touchAction:'none'} : undefined}>
    {Array.from({ length: 10 }, (_, pos) => {
      const index = pos + offset
      const crossed = removed !== undefined && has(removed, index)
      const dot = has(blue, index) && !crossed
      const diamond = has(added, index)
      const disabled = !onToggle || (allowed && !allowed(index))
      const label = (offset ? 'Second frame, ' : '') + 'Row ' + (pos < 5 ? 1 : 2) + ', column ' + (pos % 5 + 1)
      const status = crossed ? 'crossed-out dot' : dot ? (allowed && removed === undefined ? 'fixed dot' : 'dot') :
        diamond ? 'diamond' : 'empty'
      return <button key={index} className="cell" data-cell={index} aria-label={label + ', ' + status}
        disabled={disabled} aria-pressed={removed === undefined ? dot || diamond : crossed} onClick={() => onToggle?.(index)}>
        {(dot || diamond || crossed) && <span className={crossed ? 'crossed' : dot ? 'dot' : 'diamond'} />}
      </button>
    })}
  </div>
}
