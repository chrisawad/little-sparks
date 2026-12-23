import { useCallback, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode, type Ref } from 'react'
import { Check, Settings, X } from 'lucide-react'
import './settings.css'

// The controller and child view share layout preferences, never a room's private data.
const sideKey = 'little-sparks.board-side.v1'
type Side = 'left' | 'right'
function initialSide(): Side {
  try { return localStorage.getItem(sideKey) === 'left' ? 'left' : 'right' }
  catch { return 'right' }
}
let side = initialSide()
const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
function chooseSide(next: Side) {
  side = next
  try { localStorage.setItem(sideKey, side) } catch { /* Keep it for this page. */ }
  listeners.forEach(listener => listener())
}
const useSide = () => useSyncExternalStore(subscribe, () => side)
const landscape = matchMedia('(orientation: landscape) and (min-width: 550px)')
function onRotate(listener: () => void) {
  landscape.addEventListener('change', listener)
  return () => landscape.removeEventListener('change', listener)
}

// Only the device submitting an answer gets feedback. A redraw, another
// player's turn or a restored card must never retrigger it.
export function useRetryFeedback() {
  const boardRef = useRef<HTMLDivElement>(null)
  const retry = useCallback(() => {
    const board = boardRef.current
    if (!board || document.hidden) return
    try { navigator.vibrate?.(60) } catch { /* Haptics are optional. */ }
    if (!board.animate) return
    for (const animation of board.getAnimations()) {
      if (animation.id === 'retry') animation.cancel()
    }
    board.animate({
      outline: ['4px solid #cf680e', '4px solid #cf680e', '4px solid transparent'],
      outlineOffset: ['-4px', '-4px'],
    }, { id: 'retry', duration: 650 })
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      board.animate({ transform: [0,-5,5,-3,3,0].map(x => 'translateX(' + x + 'px)') },
        { id: 'retry', duration: 280, easing: 'ease-out' })
    }
  }, [])
  return { boardRef, retry }
}

// Key both panels so rotation keeps the current board, inputs and focus in place.
// Reading and tab order follow the visible left-to-right layout.
export function PlayArea({ board, boardRef, children, child = false }: {
  board: ReactNode, boardRef?: Ref<HTMLDivElement>, children: ReactNode, child?: boolean
}) {
  const wide = useSyncExternalStore(onRotate, () => landscape.matches)
  const side = useSide()
  const right = side === 'right' && wide && !!children
  const puzzle = <div key="board" ref={boardRef} className="board panel">{board}</div>
  const controls = children && <div key="controls" className="controls panel">{children}</div>
  return <div className={child ? 'child-body' : 'play-area'} data-board={side}>
    {right ? [controls, puzzle] : [puzzle, controls]}
  </div>
}

export function Wordmark() {
  return <span className="wordmark">
    <img src="./spark.svg" width="36" height="36" alt="" />
    <span>Little <b>Sparks</b></span>
  </span>
}

export function Sheet({ title, close, children, mode }: {
  title: string, close: () => void, children: ReactNode, mode?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const modal = ref.current!
    // Let showModal focus Close. Earlier focus would lose the opener in WebKit.
    modal.showModal()
    const previous = document.title
    document.title = title + ' · Little Sparks'
    return () => {
      document.title = previous
      modal.close()
    }
  }, [title])
  return <dialog ref={ref} aria-labelledby="dialog-title" onClose={close} data-game={mode}>
    <div className="sheet-title">
      <div><Wordmark /><h1 id="dialog-title">{title}</h1></div>
      <form method="dialog">
        <button className="icon close" aria-label="Close"><X aria-hidden="true" /></button>
      </form>
    </div>
    {children}
  </dialog>
}

export function SettingsButton({ open, showLabel }: { open: () => void, showLabel?: boolean }) {
  return <button className="bubble icon settings-button" onClick={open} aria-label="Settings" aria-haspopup="dialog">
    <Settings aria-hidden="true" />{showLabel && <span>Settings</span>}
  </button>
}

function SidePreview({ position }: { position: Side }) {
  return <svg viewBox="0 0 66 38" aria-hidden="true" className="side-preview">
    <rect x="1" y="1" width="64" height="36" rx="7" fill="white" stroke="currentColor" strokeWidth="2" />
    <g transform={position === 'right' ? 'translate(27 0)' : 'translate(5 0)'}>
      <rect y="5" width="34" height="28" rx="4" fill="currentColor" />
      {[0,1,2,3,4,5].map(i => <circle key={i} cx={8 + 9 * (i % 3)} cy={14 + 10 * Math.floor(i / 3)}
        r="3.1" fill="white" />)}
    </g>
    <path transform={position === 'right' ? 'translate(7 0)' : 'translate(45 0)'}
      d="M0 12h14M0 19h14M0 26h9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
}

export function SettingsSheet({ close, children }: { close: () => void, children?: ReactNode }) {
  const selected = useSide()
  return <Sheet title="Settings" close={close} mode="settings">
    {children}
    <fieldset className="board-settings">
      <legend>Board in landscape</legend>
      <div className="side-choices">
        {(['left','right'] as const).map(position => <label key={position}>
          <input type="radio" name="board-side" value={position} checked={selected === position}
            onChange={() => chooseSide(position)} />
          <span className="side-choice">
            <SidePreview position={position} />
            <span>{position === 'left' ? 'Left' : 'Right'}</span>
            {selected === position && <Check aria-hidden="true" />}
          </span>
        </label>)}
      </div>
    </fieldset>
  </Sheet>
}
