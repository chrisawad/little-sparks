import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { Hand, LogOut, Undo2 } from 'lucide-react'
import { CalculationBoard, LiveCard, MakeBoard, NumberKeys, ReadingBoard, tapAroundFrame } from '../Board.tsx'
import { PlayArea, SettingsButton, SettingsSheet, Sheet, Wordmark, useRetryFeedback } from '../Settings.tsx'
import { screenHistory, useNumberPad, type NumberPad } from '../history.ts'
import { count, needsDigit, type View } from '../display.ts'
import { codePattern, type ChildView, type Input } from './protocol.ts'
import { roomRules } from './rules.ts'
import { familySession } from './session.ts'
import { JoinForm, SymbolBadge } from './shared.tsx'
import '../styles.css'
import '../play.css'
import './style.css'

// This entry imports neither the private deck nor the parent controller.
const family = familySession('child', roomRules())
const fragment = new URLSearchParams(location.hash.slice(1))
const invite = fragment.get('room')?.toUpperCase() ?? ''
const initial = codePattern.test(invite) ? invite : ''
if (location.hash) history.replaceState(null,'',location.pathname)
const pages = screenHistory('child', ['room', 'leave', 'settings', 'keypad'] as const)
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

function Puzzle({view,pad,send,draft,keys}:{view:View,pad:ChildView['pad'],send:Send,draft:string,keys:NumberPad}) {
  const toggle = (index:number) => send({kind:'cell',index})
  if (view.kind === 'make') {
    const solved = view.checked && count(view.dots) === view.target
    return <MakeBoard target={view.target} dots={view.dots} checked={view.checked}
      onToggle={pad === 'make' ? toggle : undefined}
      onAction={pad === 'make' ? () => send({kind:solved ? 'compare' : 'check'}) : undefined} />
  }
  if (view.kind === 'sum') {
    const {start,plus,added,total} = view
    const playing = pad !== 'watch' && total === undefined
    return <CalculationBoard start={start} change={plus} markers={added} total={total} guess={draft}
      pad={playing ? keys : undefined} toggle={playing ? toggle : undefined} />
  }
  if (view.kind === 'welcome' || view.kind === 'finish') return <div className="child-wait">
    <img src="./spark.svg" width="124" height="124" alt="" />
    <h2>{view.kind === 'welcome' ? 'You’re in!' : 'We did it together!'}</h2>
    <p>{view.kind === 'welcome' ? 'Your grown-up picks a game.' : 'Ready for another turn?'}</p>
  </div>
  if (pad === 'talk' && view.kind === 'word') return <ReadingBoard view={view}
    onSound={index => send(index === undefined ? {kind:'nextSound'} : {kind:'letter',index})} />
  return <LiveCard view={view} />
}

function tip({puzzle:{view},pad,reply}:ChildView, active:boolean) {
  if (reply === 'help') return 'Let’s try together.'
  if (view.kind === 'make' && view.checked) {
    if (count(view.dots) === view.target) return 'You made ' + view.target + '!'
    return count(view.dots)<view.target ? 'Try adding a dot.' : 'Try taking a dot away.'
  }
  if (active && view.kind === 'sum' && view.total === undefined) {
    if (reply === 'guess' && pad !== 'retry') return 'That’s right! Your grown-up can show the answer.'
    if (pad === 'retry') return 'Count together or try another number.'
    if (count(view.added) === Math.abs(view.plus)) return view.plus < 0 ? 'How many are left?' : 'How many now?'
  }
  return ''
}

function Play({screen,seat,keys}:{screen:ChildView,seat:number,keys:NumberPad}) {
  const {puzzle,pad,reply,members,turn,epoch,seq} = screen
  const who = members[seat-1]
  const active = who === turn
  const comparing = puzzle.view.kind === 'make' && puzzle.view.checked && count(puzzle.view.dots) === puzzle.view.target
  const canMove = pad !== 'watch'
  const guess = canMove && puzzle.view.kind === 'sum'
  const frame = pad === 'make' || guess
  const [draft,setDraft] = useState('')
  const view = puzzle.view
  function digit(key: string) {
    if (view.kind !== 'sum') return
    if (key === 'erase') return setDraft(draft.slice(0,-1))
    const next = needsDigit(draft, view.start, view.plus) ? draft + key : key
    setDraft(next)
    if (!needsDigit(next, view.start, view.plus)) send({kind:'guess',number:Number(next)})
  }
  const game = view.kind === 'make' ? 'make' : view.kind === 'sum' ? 'add' : view.kind === 'picture' ? 'name' : 'read'
  const pending = useRef(0)
  const submitted = useRef(0)
  const { boardRef, retry } = useRetryFeedback()
  // Wait for the host to check the child's actual frame, including rapid taps.
  useEffect(() => {
    if (!submitted.current || seq < submitted.current) return
    const ownAnswer = seq === submitted.current && active
    submitted.current = 0
    if (ownAnswer && ((view.kind === 'make' && view.checked && count(view.dots) !== view.target) ||
      (view.kind === 'sum' && pad === 'retry' && reply === 'guess'))) retry()
  }, [active,seq,view,pad,reply,retry])
  const note = tip(screen,active)
  const typing = guess && keys.open
  const help = canMove && !comparing && pad !== 'predict'
  const undo = frame && !comparing
  function send(input:Input) {
    if (!canMove || !active) return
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
        <h1 aria-live="polite">{active ? 'Your turn!' : turn ? turn + '’s turn' : 'Let’s play'}</h1>
      </div>
      <div className="child-tools">
        <button className="bubble" aria-label="Leave room" title="Leave room" onClick={()=>pages.push('leave')}>
          <LogOut aria-hidden="true" /><span>Leave room</span>
        </button>
        <SettingsButton open={() => pages.push('settings')} />
      </div>
    </header>
    <PlayArea child boardRef={boardRef} board={<>
      <Puzzle view={view} pad={pad} send={send} draft={draft} keys={keys} />
      {!typing && note && <p className="child-note" role="status">{note}</p>}
    </>}>
      {typing && view.kind === 'sum' &&
        <NumberKeys value={draft} open onDigit={digit}>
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
  const keys = useNumberPad(pages, screen?.puzzle.view.kind === 'sum' && screen.pad !== 'watch' ? card ?? undefined : undefined)
  const top = path.at(-1)
  const entering = phase === 'connecting' || phase === 'reconnecting' || phase === 'paused'
  const settings = top === 'settings'
  // A child's Back from the board asks first, just like Leave room. Staying
  // keeps the live connection, the child's turn and any unfinished number.
  const leaving = screen && top === 'leave'
  const stay = () => pages.back()
  return <div className="app child-app" onClick={!leaving && !settings ? tapAroundFrame : undefined}>
    <main>
      {screen ? <Play key={card} screen={screen} seat={seat} keys={keys} /> :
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
