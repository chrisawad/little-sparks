import { useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { Check, Delete, Hand, LogOut, MessageCircle, Undo2 } from 'lucide-react'
import { HandFrame, LiveCard } from '../Board.tsx'
import { count, equation, filled, validAdded, type View } from '../display.ts'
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
family.recover(initial)
if (initial && fragment.get('join') === '1' && family.get().phase === 'off') family.join(initial)
if (location.hash) history.replaceState(null,'',location.pathname)

type Send = (action:Input)=>void

function Puzzle({view,pad,send}:{view:View,pad:ChildView['pad'],send:Send}) {
  const toggle = (index:number) => send({kind:'cell',index})
  if (view.kind === 'make') return <div className="math">
    <div className="goal">{view.target}</div>
    <HandFrame blue={view.dots} onToggle={pad === 'make' ? toggle : undefined} />
  </div>
  if (view.kind === 'sum') {
    const {start,plus,added,total,building} = view
    const double = building && start+plus>10
    const allowed = (index:number) => validAdded(start,plus,added ^ (1<<index))
    const change = pad === 'build' ? toggle : undefined
    const text = equation(start,plus,total)
    return <div className={'math addition' + (double ? ' double' : '')}>
      <div className={'expression' + (text.length>13 ? ' split' : '')}>{text}</div>
      <HandFrame blue={filled(start)} added={added} allowed={allowed} onToggle={change} />
      {double && <HandFrame offset={10} blue={0} added={added} allowed={allowed} onToggle={change} />}
    </div>
  }
  if (view.kind === 'welcome' || view.kind === 'finish') return <div className="child-wait">
    <img src="./spark.svg" width="124" height="124" alt="" />
    <h2>{view.kind === 'welcome' ? 'You’re in!' : 'We did it together!'}</h2>
    <p>{view.kind === 'welcome' ? 'Your grown-up picks a game.' : 'Ready for another turn?'}</p>
  </div>
  return <LiveCard view={view} />
}

function Guess({send}:{send:Send}) {
  const [guess,set] = useState('')
  return <>
    <div className="child-guess">
      <output aria-label="Your prediction">{guess || '?'}</output>
      <button className="secondary" disabled={!guess} aria-label="Erase digit" onClick={()=>set(guess.slice(0,-1))}>
        <Delete aria-hidden="true" />
      </button>
    </div>
    <div className="keypad" role="group" aria-label="Choose a number">
      {[1,2,3,4,5,6,7,8,9,0].map(n=><button key={n} onClick={()=>set(
        guess.length === 2 || guess === '0' ? String(n) : guess+n)}>{n}</button>)}
    </div>
    <button className="primary" disabled={!guess} onClick={()=>{
      if (guess) send({kind:'guess',number:Number(guess)})
      set('')
    }}>Send my guess <Check aria-hidden="true" /></button>
  </>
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
  if (pad === 'talk') return view.kind === 'picture' ? 'What do you see?' : 'Try reading the word.'
  if (pad === 'make') return 'Tap a space to add or take away a dot.'
  if (view.kind === 'sum') {
    if (pad === 'predict') return 'How many altogether?'
    if (pad === 'retry') return 'Count together or try another number.'
    if (pad === 'build') {
      const added = count(view.added)
      if (added === view.plus) return 'How many now?'
      if (view.start + added >= 10) return 'Use the second frame.'
      return view.start+view.plus > 10 ? 'Fill the first frame.' :
        'Add ' + view.plus + (view.plus === 1 ? ' diamond.' : ' diamonds.')
    }
  }
  return 'Talk to your grown-up.'
}

function Play({screen,seat}:{screen:ChildView,seat:number}) {
  const {puzzle,pad,reply,members,turn,epoch,seq} = screen
  const who = members[seat-1]
  const active = who === turn
  const canMove = pad !== 'watch'
  const frame = pad === 'make' || pad === 'build'
  const guess = pad === 'predict' || pad === 'retry'
  const view = puzzle.view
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
    </header>
    <div className="child-body">
      <div className="board panel"><Puzzle view={view} pad={pad} send={send} /></div>
      {note && <div className="controls panel">
        <h2 role="status">{note}</h2>
        {guess && <Guess send={send} />}
        {canMove && pad !== 'predict' && <div className="actions">
          {frame && <button className="secondary" onClick={()=>send({kind:'undo'})}>
            <Undo2 aria-hidden="true" /> Undo</button>}
          <button className="secondary" disabled={reply === 'help'} onClick={()=>send({kind:'help'})}>
            <Hand aria-hidden="true" /> Help
          </button>
        </div>}
        {canMove && <button className={guess ? 'text-button' : 'primary'} disabled={reply === 'ready'}
          onClick={()=>send({kind:'ready'})}><MessageCircle aria-hidden="true" />
          {guess ? 'I said it aloud' : 'I’m ready'}
        </button>}
      </div>}
    </div>
  </section>
}

function ChildApp() {
  const {phase,message,screen,seat,code} = useSyncExternalStore(family.subscribe,family.get)
  const [leaving,setLeaving] = useState(false)
  const entering = phase === 'connecting' || phase === 'reconnecting' || phase === 'paused'
  return <div className="app child-app">
    <main>
      {screen ? <Play key={screen.puzzle.roundId+'-'+screen.epoch} screen={screen} seat={seat} /> :
        <section className="panel child-join">
          <img width="85" height="85" src="./spark.svg" alt="" />
          <h1>{entering ? 'Connecting…' : phase === 'ended' ? 'All done!' : 'Play together'}</h1>
          <p role="status">{message || (entering ? 'Finding your room…' : 'Use the code on your grown-up’s phone.')}</p>
          {entering ? <>
            {phase === 'paused' && <button className="primary" onClick={family.retry}>Try again</button>}
            <button className="text-button" onClick={family.leave}>Cancel</button>
          </> : <JoinForm initial={code || (phase === 'off' ? initial : '')} join={family.join} />}
        </section>}
    </main>
    {screen && <footer className="exit-room">
      {leaving ? <>
        <button className="text-button" onClick={()=>setLeaving(false)}>Stay</button>
        <button className="text-button" onClick={()=>{setLeaving(false);family.leave()}}>Yes, leave</button>
      </> :
        <button className="text-button" onClick={()=>setLeaving(true)}><LogOut aria-hidden="true" />Leave room</button>}
    </footer>}
  </div>
}
createRoot(document.getElementById('root')!).render(<ChildApp />)
