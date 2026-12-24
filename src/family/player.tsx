import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Hand, LogOut, Undo2 } from 'lucide-react'
import { CalculationBoard, LiveCard, MakeBoard, NumberKeys, ReadingBoard, tapAroundFrame } from '../Board.tsx'
import { PlayArea, SettingsButton, SettingsSheet, Sheet, Wordmark, useRetryFeedback } from '../Settings.tsx'
import { screenHistory } from '../history.ts'
import { startChildUpdates } from '../pwa.ts'
import { UpdateNotice } from '../UpdateNotice.tsx'
import { count, has, needsDigit, type View } from '../display.ts'
import { codePattern, type ChildView, type Input } from './protocol.ts'
import { roomRules } from './rules.ts'
import { familySession } from './session.ts'
import { JoinForm, SymbolBadge } from './shared.tsx'
import '../styles.css'
import '../play.css'
import './style.css'

// This entry imports neither the private deck nor the parent controller.
const family = familySession('child', roomRules())
const install = startChildUpdates()
const fragment = new URLSearchParams(location.hash.slice(1))
const invite = fragment.get('room')?.toUpperCase() ?? ''
const initial = codePattern.test(invite) ? invite : ''
if (location.hash) history.replaceState(null,'',location.pathname)
const pages = screenHistory('child', ['room', 'leave', 'settings'] as const)
function join(code: string) {
  if (!pages.get().length) pages.push('room')
  family.join(code)
}
family.subscribe(() => {
  if (['off','ended','error'].includes(family.get().phase)) pages.back(pages.get().length)
})
pages.subscribe(() => {
  if (pages.get().length) return
  const { phase, screen } = family.get()
  if (screen) {
    // Give the confirmation its own Back step when a system gesture opens
    // it. Back again dismisses it just like pressing Stay.
    pages.push('room')
    pages.push('leave')
  } else if (['connecting','reconnecting','paused'].includes(phase)) family.leave()
})
family.recover(initial)
if (family.get().phase !== 'off' && !pages.get().length) pages.push('room')
if (initial && fragment.get('join') === '1' && family.get().phase === 'off') join(initial)

type Send = (action:Input)=>void

function Puzzle({view,pad,send,draft,feedback}:{
  view:View, pad:ChildView['pad'], send:Send, draft:string, feedback:ReactNode
}) {
  const marks = view.kind === 'make' ? view.dots : view.kind === 'sum' ? view.added : 0
  const toggle = (index:number) => send({kind:'cell',index,marked:!has(marks,index)})
  const fill = (indices:number[]) => {
    for (const index of indices) send({kind:'cell',index,marked:true})
  }
  if (view.kind === 'make') {
    const solved = view.checked && count(view.dots) === view.target
    return <MakeBoard target={view.target} dots={view.dots} checked={view.checked}
      onToggle={pad === 'make' ? toggle : undefined} onFill={pad === 'make' ? fill : undefined}
      onAction={pad === 'make' ? () => send({kind:solved ? 'compare' : 'check'}) : undefined}>
      {feedback}
    </MakeBoard>
  }
  if (view.kind === 'sum') {
    const {start,plus,added,total} = view
    const playing = pad !== 'watch' && total === undefined
    return <CalculationBoard start={start} change={plus} markers={added} total={total} guess={draft}
      toggle={playing ? toggle : undefined} onFill={fill} />
  }
  if (view.kind === 'welcome' || view.kind === 'finish') return <div className="child-wait">
    <img src="./spark.svg" width="124" height="124" alt="" />
    <h2>{view.kind === 'welcome' ? 'You’re in!' : 'We did it together!'}</h2>
    <p>{view.kind === 'welcome' ? 'Your grown-up picks a game.' : 'Let’s play again soon.'}</p>
  </div>
  if (pad === 'talk' && view.kind === 'word') return <ReadingBoard view={view} showParts
    onSound={index => send(index === undefined ? {kind:'nextSound'} : {kind:'letter',index})} />
  return <LiveCard view={view} />
}

function tip({puzzle:{view},pad,reply,guess}:ChildView) {
  if (view.kind === 'sum' && view.total !== undefined) return guess === view.total ? 'That’s right!' : ''
  if (reply === 'help') return 'Let’s try together.'
  if (view.kind === 'make' && view.checked) {
    if (count(view.dots) === view.target) return 'You made ' + view.target + '!'
    return count(view.dots)<view.target ? 'Try adding a dot.' : 'Try taking a dot away.'
  }
  if (view.kind === 'sum' && view.total === undefined) {
    if (reply === 'guess' && pad !== 'retry') return 'That’s right!'
    if (pad === 'retry') return 'Count together or try another number.'
    if (count(view.added) === Math.abs(view.plus)) return view.plus < 0 ? 'How many are left?' : 'How many now?'
    return view.plus < 0 ? 'Tap or drag to cross out dots.' : 'Tap or drag to add diamonds.'
  }
  return ''
}

function heading(view:View, pad:ChildView['pad']) {
  switch (view.kind) {
    case 'abc': return {game:'abc', title:'ABC'}
    case 'blocks': return {game:'blocks', title:view.dice ? 'Dice Faces' : 'Number Blocks'}
    case 'make': return {game:'make', title:'Make the Number'}
    case 'sum': return {game:'add', title:view.plus < 0 ? 'Take Away' : 'Add It Up'}
    case 'word': return {game:'read', title:'Read It'}
    case 'picture': return {game:'name', title:'Name It'}
    case 'pair': return pad === 'talk' ? {game:'name', title:'Name It'} : {game:'read', title:'We did it!'}
    default: return {game:'read', title:'Let’s play'}
  }
}

function Play({screen,seat}:{screen:ChildView,seat:number}) {
  const {puzzle,pad,reply,members,epoch,seq} = screen
  const who = members[seat-1]
  const comparing = puzzle.view.kind === 'make' && puzzle.view.checked && count(puzzle.view.dots) === puzzle.view.target
  const canMove = pad !== 'watch'
  const guess = canMove && puzzle.view.kind === 'sum'
  const frame = pad === 'make' || guess
  const [draft,setDraft] = useState(String(screen.guess ?? ''))
  const view = puzzle.view
  function digit(key: string) {
    if (view.kind !== 'sum') return
    if (key === 'erase') {
      if (draft) send({kind:'clearGuess'})
      return setDraft(draft.slice(0,-1))
    }
    const next = needsDigit(draft, view.start, view.plus) ? draft + key : key
    setDraft(next)
    if (!needsDigit(next, view.start, view.plus)) send({kind:'guess',number:Number(next)})
    else if (draft) send({kind:'clearGuess'})
  }
  const {game,title} = heading(view,pad)
  const pending = useRef(0)
  const submitted = useRef(0)
  const { boardRef, retry } = useRetryFeedback()
  // Wait for the host to check the child's actual frame, including rapid taps.
  useEffect(() => {
    if (!submitted.current || seq < submitted.current) return
    const ownAnswer = seq === submitted.current
    submitted.current = 0
    if (ownAnswer && ((view.kind === 'make' && view.checked && count(view.dots) !== view.target) ||
      (view.kind === 'sum' && pad === 'retry' && reply === 'guess'))) retry()
  }, [seq,view,pad,reply,retry])
  const note = tip(screen)
  const feedback = !guess && note && <p className="child-note" role="status">{note}</p>
  const help = canMove && !comparing && pad !== 'predict'
  const undo = frame && !comparing
  function send(input:Input) {
    if (!canMove) return
    pending.current = Math.max(pending.current,seq)+1
    if (input.kind === 'guess' || input.kind === 'check') submitted.current = pending.current
    family.send({kind:'input',round:puzzle.roundId,epoch,seq:pending.current,input})
  }
  return <section className="child-game" data-game={game}>
    <header className="child-head">
      <div className="child-tools">
        <span className="player-tag"><SymbolBadge name={who} /> {who}</span>
        {undo && <button className="bubble" aria-label="Undo" title="Undo" onClick={()=>send({kind:'undo'})}>
          <Undo2 aria-hidden="true" /> <span>Undo</span>
        </button>}
        {help && <button className="bubble" aria-label="Help" title="Help" disabled={reply === 'help'} onClick={()=>send({kind:'help'})}>
          <Hand aria-hidden="true" /> <span>Help</span>
        </button>}
      </div>
      <div className="game-heading"><Wordmark />
        <h1 aria-live="polite">{title}</h1>
      </div>
      <div className="child-tools">
        <button className="bubble" aria-label="Leave room" title="Leave room" onClick={()=>pages.push('leave')}>
          <LogOut aria-hidden="true" /><span>Leave room</span>
        </button>
        <SettingsButton open={() => pages.push('settings')} />
      </div>
    </header>
    <PlayArea child boardRef={boardRef} board={<>
      <Puzzle view={view} pad={pad} send={send} draft={draft} feedback={feedback} />
      {view.kind !== 'make' && feedback}
    </>}>
      {guess && view.kind === 'sum' &&
        <NumberKeys value={draft} onDigit={digit}>
          <p className="number-hint" role="status">
            {needsDigit(draft,view.start,view.plus) ? 'Type the next digit.' :
              note || (draft ? 'Guess sent' : 'Type your answer.')}
          </p>
        </NumberKeys>}
    </PlayArea>
  </section>
}

function ChildApp() {
  const {phase,message,screen,seat,code} = useSyncExternalStore(family.subscribe,family.get)
  const path = useSyncExternalStore(pages.subscribe, pages.get)
  const card = screen && screen.puzzle.roundId + '-' + screen.epoch
  const top = path.at(-1)
  const entering = phase === 'connecting' || phase === 'reconnecting' || phase === 'paused'
  const settings = top === 'settings'
  // A child's Back from the board asks first, just like Leave room. Staying
  // keeps the live connection and any unfinished number.
  const leaving = screen && top === 'leave'
  const stay = () => pages.back()
  return <div className="app child-app" onClick={!leaving && !settings ? tapAroundFrame : undefined}>
    {install && <UpdateNotice modalOpen={!!leaving || settings || entering} install={install} />}
    <main>
      {screen ? <Play key={card} screen={screen} seat={seat} /> :
        <section className="panel child-join">
          <Wordmark />
          <h1>{entering ? 'Connecting…' : phase === 'ended' ? 'All done!' : 'Play together'}</h1>
          <p role="status">{message || (entering ? 'Finding your room…' : 'Use the code on your grown-up’s phone.')}</p>
          {entering ? <>
            {phase === 'paused' && <button className="primary" onClick={family.retry}>Try again</button>}
            <button className="text-button" onClick={family.leave}>Cancel</button>
          </> : <JoinForm initial={code || (phase === 'off' ? initial : '')} join={join} />}
        </section>}
    </main>
    {settings && <SettingsSheet close={() => pages.back()} />}
    {leaving && <Sheet title="Leave room?" close={stay}>
      <button className="primary" onClick={stay}>Stay</button>
      <button className="secondary" onClick={family.leave}>Yes, leave</button>
    </Sheet>}
  </div>
}
createRoot(document.getElementById('root')!).render(<ChildApp />)
