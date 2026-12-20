import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import {
  ArrowRight, BookOpen, Cast, Check, ChevronDown, ChevronRight, CircleHelp, ExternalLink, Hand,
  LayoutGrid, RefreshCw, RotateCcw, Smartphone, Sparkles, Tv, Volume2, VolumeX, X,
} from 'lucide-react'
import { activities, levels, type Activity } from './deck.ts'
import { advance, current, home, review, start, type Game, type Run } from './game.ts'
import {
  chooseTV, getState, loadCast, localTV, previewMode, previewURL, resetCast, stopCast, subscribe, toggleSound, update,
} from './controller.ts'
import { TurnPanel } from './TurnPanel.tsx'
import { DisplayRoom, linkBrowser, RoomButton, RoomPanel, TurnPicker, useTVLinked } from './family/Room.tsx'

type Modal = Activity | 'help' | 'tv' | 'pair' | 'family'
const games: Activity[] = ['name', 'read', 'make', 'add']

function Brand() {
  return <div className="brand">
    <img src="./spark.svg" alt="" width="110" height="110" />
    <h1 id="heading" tabIndex={-1}><span>Little</span> <span>Sparks</span></h1>
    <svg className="twinkles" viewBox="0 0 65 94" aria-hidden="true">
      <path d="M24 6Q27 27 45 29Q27 31 24 52Q20 31 3 29Q21 27 24 6Z" />
      <path d="M47 45Q49 58 60 59Q49 62 47 74Q44 62 34 59Q45 58 47 45Z" />
    </svg>
  </div>
}

function Landing({ open }: { open: (modal: Modal) => void }) {
  return <div className="landing">
    <Brand />
    <p className="invitation">What shall we play?</p>
    <ul className="menu" role="list">
      {games.map(mode => <li key={mode} data-game={mode}>
        <button className="game-tile" onClick={() => open(mode)} aria-haspopup="dialog">
          <img src={'./art/' + mode + '.webp'} width="145" height="145" alt="" />
          <span className="tile-copy">
            <strong>{activities[mode].title}</strong>
            <span>{activities[mode].label}</span>
          </span>
          <span className="go"><ChevronRight strokeWidth={3.4} aria-hidden="true" /></span>
        </button>
      </li>)}
    </ul>
    <button className="how" onClick={() => open('help')} aria-haspopup="dialog">
      <CircleHelp aria-hidden="true" /> How to play
    </button>
  </div>
}

function Sheet({ title, close, children, mode }: {
  title: string, close: () => void, children: ReactNode, mode?: Activity
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const modal = ref.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" onClose={close} data-game={mode}>
    <div className="sheet-title">
      <h1 id="dialog-title">{title}</h1>
      <form method="dialog">
        <button className="icon close" aria-label="Close" autoFocus><X aria-hidden="true" /></button>
      </form>
    </div>
    {children}
  </dialog>
}

function ChooseLevel({ mode, game, close }: { mode: Activity, game: Game, close: () => void }) {
  function begin(level: number, first?: string) {
    close()
    update(start(game, mode, level, first))
  }
  const options = levels[mode]
  const unique = [...new Set(options.flatMap(level => level.items))]
  return <Sheet title={activities[mode].title} mode={mode} close={close}>
    <p>{activities[mode].prompt}</p>
    <h2>Pick a set of 3</h2>
    <div className="levels">
      {options.map(({ label, hint }, index) =>
        <button key={label} onClick={() => begin(index)}>
          <span><strong>{label}</strong><small>{hint}</small></span><ChevronRight aria-hidden="true" />
        </button>)}
    </div>
    <details>
      <summary>Choose the first card</summary>
      <div className="pick-card">
        {unique.map(key => {
          const label = key.replace('+', ' + ')
          return <button key={key} onClick={() => begin(options.findIndex(l => l.items.includes(key)), key)}>{label}</button>
        })}
      </div>
    </details>
  </Sheet>
}

function Help({ close }: { close: () => void }) {
  return <Sheet title="How to play" close={close}>
    <div className="explain">
      <Smartphone aria-hidden="true" /><div><h2>Choose a game</h2>
        <p>Play three cards at your own pace. Skip, repeat or switch games whenever you like.</p></div>
      <Cast aria-hidden="true" /><div><h2>Play on your phone</h2>
        <p>{localTV ? 'Keep the TV tab open on the computer. Look for “TV linked” on your phone.' :
          previewMode ? 'Open TV preview to check the puzzle on a second screen.' :
          'Every game works on this phone. To share just the puzzle, tap Cast and choose your TV. Your prompts stay here.'}</p></div>
      <Smartphone aria-hidden="true" /><div><h2>Play on more devices</h2>
        <p>Open Family and create a private room. Invite children with the code, then tap a symbol to give one child a turn.</p></div>
      <BookOpen aria-hidden="true" /><div><h2>Take turns</h2>
        <p>Give a little one time to point or make a sound. Let a reader try the word first. You choose when to reveal the answer.</p></div>
      <Hand aria-hidden="true" /><div><h2>Count together</h2>
        <p>Hand over the phone to place dots. For addition, guess aloud or tap a number before building with diamonds.</p></div>
    </div>
    <button className="primary" onClick={close}>Got it <Check aria-hidden="true" /></button>
  </Sheet>
}

function TVOptions({ close }: { close: () => void }) {
  const { status, notice, link } = useSyncExternalStore(subscribe, getState)
  const linked = useTVLinked()
  const [watch,setWatch] = useState(linked && status !== 'connected')
  if (localTV) return <Sheet title="Wi-Fi preview" close={close}>
    <p role="status">{link === 'linked' ? 'This phone controls the computer’s TV view. Your prompts stay here.' :
      link === 'busy' ? 'Another phone is playing. Disconnect it before choosing this phone.' :
      link === 'connecting' ? 'Connecting to the computer. Check that both devices are on the same Wi-Fi.' :
      'The TV view is disconnected. You can keep playing on this phone.'}</p>
    {link === 'linked' || link === 'connecting' ?
      <button className="secondary" onClick={localTV.stop}>Disconnect TV</button> :
      <button className="primary" onClick={localTV.connect}>Connect to preview</button>}
    <button className="text-button" onClick={close}>Back to game</button>
  </Sheet>
  if (previewMode) return <Sheet title="TV preview" close={close}>
    {previewURL ? <>
      <p>Check the puzzle in a second tab. Keep this tab open to play.</p>
      <a className="primary" href={previewURL} target="_blank"
        rel="noopener noreferrer" onClick={close}><ExternalLink aria-hidden="true" /> Open TV preview</a>
    </> : <p>This browser can’t link the two tabs. You can still play here.</p>}
    <button className="text-button" onClick={close}>Play on this screen</button>
  </Sheet>
  if (watch) return <Sheet title="TV browser" close={close}>
    <DisplayRoom close={close} />
  </Sheet>
  const fallback = status === 'unsupported' || status === 'local' || (status === 'ready' && !!notice)
  function back() {
    if (getState().status === 'picking') stopCast()
    close()
  }
  return <Sheet title="Cast to your TV" close={back}>
    <div className="cast-options">
      <div role="status">
        {status === 'local' && <p>Casting isn’t set up yet. You can play every game on this phone.</p>}
        {status === 'connected' && <p>Your TV shows the puzzle. The controls and grown-up prompts stay on your phone.</p>}
        {status === 'loading' && <p>Getting Cast ready…</p>}
        {status === 'unsupported' && <p>Cast isn’t available here. You can still show the puzzle in a TV or tablet browser.</p>}
        {status === 'picking' && <p>Choose your TV on this phone.</p>}
        {notice && <p>{notice}</p>}
      </div>
      {status === 'ready' && <button className="primary" onClick={chooseTV}>
        <Cast aria-hidden="true" /> {notice ? 'Try again' : 'Choose TV'}
      </button>}
      {fallback && <button className={status === 'ready' ? 'secondary' : 'primary'}
        onClick={() => { linkBrowser(); setWatch(true) }}>
        <Tv aria-hidden="true" /> Use TV browser
      </button>}
      {status === 'unsupported' && 'PresentationRequest' in window &&
        <button className="secondary" onClick={() => void loadCast()}>Try again</button>}
      {status === 'connected' &&
        <button className="secondary" onClick={() => { stopCast(); close() }}>Stop casting</button>}
      {(notice || status === 'picking' || status === 'connected') &&
        <button className="text-button" onClick={resetCast}><RefreshCw aria-hidden="true" /> Reset Cast</button>}
    </div>
    <button className="text-button" onClick={back}>{status === 'connected' ? 'Back to game' :
      status === 'picking' ? 'Cancel' : 'Play on this screen'}</button>
  </Sheet>
}

function Finished({ game, run }: { game: Game, run: Run }) {
  return <div className="complete panel">
    <img src="./spark.svg" width="110" height="110" alt="" />
    <h1 id="heading" tabIndex={-1}>We did it together!</h1>
    <p>Ready for another turn?</p>
    {run.revisit.length > 0 && <button className="primary" onClick={() => update(review(game))}>
      <RotateCcw aria-hidden="true" /> Revisit {run.revisit.length} {run.revisit.length === 1 ? 'card' : 'cards'}
    </button>}
    <button className={run.revisit.length ? 'secondary' : 'primary'}
      onClick={() => update(start(game, run.turn.mode, run.level, undefined, 1))}>
      <Sparkles aria-hidden="true" /> One more
    </button>
    <button className="secondary" onClick={() => update(start(game, run.turn.mode, run.level))}>
      <RotateCcw aria-hidden="true" /> Play another set
    </button>
    <button className="text-button" onClick={() => update(home(game))}>Choose a game <ArrowRight aria-hidden="true" /></button>
  </div>
}

function Round({ game, run, open }: { game: Game, run: Run, open: (modal: Modal) => void }) {
  const mode = run.turn.mode
  return <div className="round">
    <div className="round-head">
      <div className="round-title">
        <h1 id="heading" tabIndex={-1}>{activities[mode].title}</h1>
        <button className="level-link" aria-haspopup="dialog" onClick={() => open(mode)}>
          {mode === 'add' && run.level === 2 ? 'Change set' : levels[mode][run.level].label}
          <ChevronDown aria-hidden="true" />
        </button>
      </div>
      <div className="progress">
        <span>Card {run.index + 1} of {run.deck.length}</span>
        <span className="pips" aria-hidden="true">{run.deck.map((item,i) =>
          <i key={item} className={i <= run.index ? 'visited' : ''} />)}</span>
      </div>
    </div>
    <TurnPanel key={game.roundId} game={game} run={run} item={current(run)} />
    <div className="turn-links">
      <button className="text-button" onClick={() => update(advance(game,'repeat'))}>
        <RotateCcw aria-hidden="true" /> Repeat
      </button>
      <button className="text-button" onClick={() => update(advance(game,'finish'))}>Finish</button>
    </div>
  </div>
}

export function App() {
  const { game, sound, status, unsaved, link } = useSyncExternalStore(subscribe, getState)
  const watching = useTVLinked() && status !== 'connected'
  const [modal, setModal] = useState<Modal | null>(null)
  const close = () => setModal(null)
  const { run } = game
  const mode = run?.turn.mode
  const heading = useRef(game.roundId)
  function cast() {
    setModal(status === 'connected' ? 'tv' : 'pair')
    // Keep the native device picker in the same user gesture as the Cast tap.
    if (status === 'ready' && !watching) chooseTV()
  }
  useLayoutEffect(() => {
    if (modal === 'pair' && status === 'connected') setModal(null)
  }, [modal, status])
  useLayoutEffect(() => {
    document.title = mode ? (run?.done ? 'Set complete' : activities[mode].title) + ' · Little Sparks' : 'Little Sparks'
    if (heading.current !== game.roundId) {
      heading.current = game.roundId
      document.getElementById('heading')?.focus({ preventScroll: true })
      window.scrollTo(0,0)
    }
  }, [game.roundId, mode, run?.done])
  return <div className={'app' + (run ? ' playing' : '')} data-game={mode}>
    <a className="skip" href="#heading">Skip to game</a>
    <header className="bar">
      {run && <button className="bubble" onClick={() => update(home(game))}>
        <LayoutGrid aria-hidden="true" /> Games
      </button>}
      <button className="bubble icon" onClick={toggleSound} aria-pressed={sound} aria-label="Sound"
        title={sound ? 'Mute sounds' : 'Turn on sounds'}>
        {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
      </button>
      <RoomButton open={()=>setModal('family')} />
      <button className="bubble tv-link" onClick={cast} aria-haspopup="dialog">
        {localTV || previewMode || watching ? <Tv aria-hidden="true" /> : <Cast aria-hidden="true" />}
        {localTV ? link === 'linked' ? 'TV linked' : link === 'busy' ? 'TV in use' : 'Wi-Fi preview' :
          status === 'connected' ? 'Connected' : watching ? 'TV linked' : previewMode ? 'TV preview' : 'Cast'}
      </button>
    </header>
    <TurnPicker open={()=>setModal('family')} />
    {unsaved && <p className="warning" role="status">This tab can’t save. Keep it open to finish your game.</p>}
    <main>
      {!run ? <Landing open={setModal} /> : run.done ?
        <Finished game={game} run={run} /> : <Round game={game} run={run} open={setModal} />}
    </main>
    {modal === 'family' ? <Sheet title="Family room" close={close}><RoomPanel close={close}/></Sheet> :
      modal === 'tv' || modal === 'pair' ? <TVOptions close={close} /> : modal === 'help' ? <Help close={close} /> :
      modal && <ChooseLevel mode={modal} game={game} close={close} />}
  </div>
}
