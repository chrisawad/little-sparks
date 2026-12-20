import { useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { Hand, LogOut, MessageCircle, Undo2 } from 'lucide-react'
import { CalculationBoard, LiveCard, MakeBoard, NumberKeys, ReadingBoard, tapAroundFrame } from '../Board.tsx'
import { PlayArea, SettingsButton, SettingsSheet, Sheet } from '../Settings.tsx'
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
  if (view.kind === 'welcome' || view.kind === 'finish') return ''
  if (reply === 'help') return 'Let’s try together.'
  if (reply === 'ready') return 'Your grown-up knows you’re ready.'
  if (view.kind === 'make' && view.checked) {
    if (count(view.dots) === view.target) return 'You made ' + view.target + '!'
    return count(view.dots)<view.target ? 'Try adding a dot.' : 'Try taking a dot away.'
  }
  if (view.kind === 'pair' || (view.kind === 'sum' && view.total !== undefined)) return 'We did it together!'
  if (!active) return 'Let’s watch together.'
  if (pad === 'talk') return view.kind === 'picture' ? 'What do you see?' : 'Tap a letter or tap beside the word for the next sound.'
  if (pad === 'make') return 'Tap a space to add or take away a dot.'
  if (view.kind === 'sum') {
    if (reply === 'guess' && pad !== 'retry') return 'That’s right! Your grown-up can show the answer.'
    if (pad === 'retry') return 'Count together or try another number.'
    if (pad !== 'watch') {
      const added = count(view.added)
      if (view.plus < 0) return added === -view.plus ? 'How many are left?' :
        'Tap dots to cross them out. Tap again to put them back.'
      if (added === view.plus) return 'How many now?'
      if (view.start + added >= 10) return 'Use the second frame.'
      return view.start+view.plus > 10 ? 'Fill the first frame.' :
        'Add ' + view.plus + (view.plus === 1 ? ' diamond.' : ' diamonds.')
    }
  }
  return 'Talk to your grown-up.'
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
  const note = tip(screen,active)
  function send(input:Input) {
    if (!canMove || !active) return
    pending.current = Math.max(pending.current,seq)+1
    family.send({kind:'input',round:puzzle.roundId,epoch,seq:pending.current,input})
  }
  return <section className="child-game" data-game={game}>
    <header className="child-head">
      <span className="player-tag"><SymbolBadge name={who} /> {who}</span>
      <h1 aria-live="polite">{active ? 'Your turn!' : turn ? turn + '’s turn' : 'Let’s play'}</h1>
      <SettingsButton open={() => pages.push('settings')} />
    </header>
    <PlayArea child board={<Puzzle view={view} pad={pad} send={send} draft={draft} keys={keys} />}>
      {note && <>
        <h2 role="status">{note}</h2>
        {guess && <NumberKeys value={draft} open={keys.open} onDigit={digit}>
          {draft && view.kind === 'sum' ? <p className="number-hint">
            {needsDigit(draft, view.start, view.plus) ? 'Type the next digit.' : 'Guess sent'}
          </p> :
          <button className="primary" disabled={reply === 'ready'} onClick={()=>send({kind:'ready'})}>
            <MessageCircle aria-hidden="true" /> I said it aloud
          </button>}
        </NumberKeys>}
        {canMove && !comparing && <div className="actions">
          {frame && <button className="secondary" onClick={()=>send({kind:'undo'})}>
            <Undo2 aria-hidden="true" /> Undo</button>}
          {pad !== 'predict' && <button className="secondary" disabled={reply === 'help'} onClick={()=>send({kind:'help'})}>
            <Hand aria-hidden="true" /> Help
          </button>}
        </div>}
        {canMove && !comparing && !guess && <button className="primary" disabled={reply === 'ready'}
          onClick={()=>send({kind:'ready'})}><MessageCircle aria-hidden="true" />
          I’m ready
        </button>}
      </>}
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
          <img width="85" height="85" src="./spark.svg" alt="" />
          <h1>{entering ? 'Connecting…' : phase === 'ended' ? 'All done!' : 'Play together'}</h1>
          <p role="status">{message || (entering ? 'Finding your room…' : 'Use the code on your grown-up’s phone.')}</p>
          {entering ? <>
            {phase === 'paused' && <button className="primary" onClick={family.retry}>Try again</button>}
            <button className="text-button" onClick={family.leave}>Cancel</button>
          </> : <JoinForm initial={code || (phase === 'off' ? initial : '')} join={join} />}
        </section>}
    </main>
    {screen && <footer className="exit-room">
      <button className="text-button" onClick={()=>pages.push('leave')}><LogOut aria-hidden="true" />Leave room</button>
    </footer>}
    {settings && <SettingsSheet close={() => pages.back()} />}
    {leaving && <Sheet title="Leave room?" close={stay}>
      <button className="primary" onClick={stay}>Stay</button>
      <button className="secondary" onClick={family.leave}>Yes, leave</button>
    </Sheet>}
  </div>
}
createRoot(document.getElementById('root')!).render(<ChildApp />)
