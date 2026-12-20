import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import {
  ArrowRight, BookOpen, Cast, Check, ChevronDown, ChevronRight, CircleHelp, Download, ExternalLink, Hand,
  LayoutGrid, RefreshCw, RotateCcw, Smartphone, Sparkles, Tv, Volume2, VolumeX, X,
} from 'lucide-react'
import { activities, byWord, levels, type Activity } from './deck.ts'
import { advance, current, home, operands, cardNumber, review, start, type Game, type Run } from './game.ts'
import {
  chooseTV, getState, loadCast, localTV, previewMode, previewURL, resetCast, saveForUpdate, stopCast, subscribe, toggleSound, update,
} from './controller.ts'
import { applyUpdate, deferUpdate, installApp, usePwa } from './pwa.ts'
import { TurnPanel } from './TurnPanel.tsx'
import { DisplayRoom, linkBrowser, RoomButton, RoomPanel, TurnPicker, useTVLinked } from './family/Room.tsx'

type Modal = Activity | 'install' | 'help' | 'tv' | 'pair' | 'family'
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
  const { showInstall, installing, update: release } = usePwa()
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
    <div className="landing-actions">
      <button className="how" onClick={() => open('help')} aria-haspopup="dialog">
        <CircleHelp aria-hidden="true" /> How to play
      </button>
      {showInstall && <button className="how install" disabled={installing}
        onClick={() => void installApp(() => open('install'))}>
        <Download aria-hidden="true" /> Install
      </button>}
      {release === 'later' && <button className="how" onClick={() => applyUpdate(saveForUpdate)}>
        <RefreshCw aria-hidden="true" /> Update now
      </button>}
    </div>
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

function InstallHelp({ close }: { close: () => void }) {
  const { nativePrompt, showInstall } = usePwa()
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  useLayoutEffect(() => { if (!showInstall) close() }, [showInstall, close])
  return <Sheet title="Install Little Sparks" close={close}>
    <div className="install-intro">
      <img src="./icon-192.png" width="64" height="64" alt="" />
      <p>Open the game from your Home Screen and play offline on this device.</p>
    </div>
    {nativePrompt ? <button className="primary" onClick={() => {
      void installApp(() => {})
    }}><Download aria-hidden="true" /> Install app</button> : apple ? <>
      <h2>In Safari</h2>
      <ol className="steps">
        <li>Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</li>
        <li>Turn on <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.</li>
      </ol>
    </> : <>
      <h2>In Chrome or Edge</h2>
      <p>Open the browser menu and choose <strong>Install Little Sparks</strong> or <strong>Add to Home screen</strong>, then <strong>Install</strong>.</p>
      <p className="note">If you don’t see Install, try opening this page in a regular Chrome tab. You can also play right here.</p>
    </>}
    <button className="text-button" onClick={close}>Back to games</button>
  </Sheet>
}

function UpdateNotice({ modalOpen }: { modalOpen: boolean }) {
  const { update } = usePwa()
  const visible = !modalOpen && update !== 'none' && update !== 'later'
  const busy = update === 'applying'
  // Keep the live region mounted. A modal makes the page behind it inert.
  return <div className={visible ? 'update-notice' : undefined}>
    <span role="status">{visible && (busy ? 'Updating Little Sparks…' :
      update === 'failed' ? 'Update paused. Try again.' : 'A game update is ready.')}</span>
    {visible && !busy && <>
      <button className="update-now" onClick={() => applyUpdate(saveForUpdate)}>
        <RefreshCw aria-hidden="true" /> Update now
      </button>
      <button className="text-button" onClick={deferUpdate}>Later</button>
    </>}
  </div>
}

// Picture choices live on the phone. Reading sets use letters so children
// can choose the sounds without seeing the word's matching illustration.
function MiniFrame({ item }: { item: string }) {
  const [start, plus] = item.includes('+') ? operands(item) : [Number(item), 0]
  return <span className="mini-frames" aria-hidden="true">
    {(start + plus > 10 ? [0, 10] : [0]).map(offset =>
      <span className="mini-frame" key={offset}>
        {Array.from({length: 10}, (_, i) => <i key={i} className={
          i + offset < start ? 'blue-counter' : i + offset < start + plus ? 'gold-counter' : ''
        } />)}
      </span>)}
  </span>
}

function SetPicture({ mode, index }: { mode: Activity, index: number }) {
  const items = levels[mode][index].items
  if (mode === 'name') {
    const samples = [['lion', 'duck'], ['book', 'teddy'], ['bus', 'fish'], ['apple', 'banana'], ['truck', 'car'], ['hill', 'sun']][index]
    return <span className="set-pictures" aria-hidden="true">
      {samples.map(word => <img key={word} src={'./art/' + byWord.get(word)!.image + '.webp'} alt="" />)}
    </span>
  }
  if (mode === 'read') {
    const letters = levels.read[index].letters!
    return <span className="letter-tiles" aria-hidden="true">
      {[...letters].map((letter, i) => <span key={i}>{letter}</span>)}
      {index === 4 && <Sparkles />}
    </span>
  }
  return <MiniFrame item={mode === 'make' ? items[items.length - 1] : items[0]} />
}

function ChooseLevel({ mode, game, close }: { mode: Activity, game: Game, close: () => void }) {
  function begin(level: number, first?: string) {
    close()
    update(start(game, mode, level, first))
  }
  const options = levels[mode].map((level, index) => ({ ...level, index }))
  const vowels = options.filter(level => level.vowel).sort((a, b) => a.vowel!.localeCompare(b.vowel!))
  const groups = options.filter(level => !level.vowel)
  // Level 2 is the original mixed picture group. Display it last while
  // preserving its saved index and giving specific groups first choice.
  if (mode === 'name') groups.push(...groups.splice(2, 1))
  const firstCards = new Map<string, number>()
  for (const {items,index} of [...vowels, ...groups]) {
    for (const item of items) if (!firstCards.has(item)) firstCards.set(item, index)
  }
  return <Sheet title={activities[mode].title} mode={mode} close={close}>
    <p>{activities[mode].prompt}</p>
    {(mode === 'make' || mode === 'add') && <h2>Choose a level</h2>}
    <div className={mode === 'read' ? 'levels read-sets' : 'levels'}>
      {vowels.length > 0 && <div className="vowels" role="group" aria-label="Short vowels">
        <strong>Short vowels</strong>
        {vowels.map(({index,label}) => <button key={index} aria-label={label} onClick={() => begin(index)}>
          <SetPicture mode={mode} index={index} />
        </button>)}
      </div>}
      {groups.map(({index,label,hint}) =>
        <button key={index} onClick={() => begin(index)}>
          <SetPicture mode={mode} index={index} />
          <span className="set-copy"><strong>{label}</strong><small>{hint}</small></span>
          {mode !== 'read' && <ChevronRight aria-hidden="true" />}
        </button>)}
    </div>
    <details>
      <summary>Choose the first card</summary>
      <div className="pick-card">
        {[...firstCards].map(([key,index]) => {
          const label = key.replace('+', ' + ')
          return <button key={key} onClick={() => begin(index, key)}>
            {mode === 'name' && <img width="64" height="64" src={'./art/' + byWord.get(key)!.image + '.webp'} alt="" />}
            {(mode === 'make' || mode === 'add') && <MiniFrame item={key} />}
            {label}
          </button>
        })}
      </div>
    </details>
  </Sheet>
}

function Help({ close }: { close: () => void }) {
  return <Sheet title="How to play" close={close}>
    <div className="explain">
      <Smartphone aria-hidden="true" /><div><h2>Choose a game</h2>
        <p>Every game keeps going until you tap Finish. Skip or repeat any card. Tap Again later to save a favorite for the end.</p></div>
      <Cast aria-hidden="true" /><div><h2>Play on your phone</h2>
        <p>{localTV ? 'Keep the TV tab open on the computer. Look for “TV linked” on your phone.' :
          previewMode ? 'Open TV preview to check the puzzle on a second screen.' :
          'Every game works on this phone. To share just the puzzle, tap Cast and choose your TV. Your prompts stay here.'}</p></div>
      <Smartphone aria-hidden="true" /><div><h2>Play on more devices</h2>
        <p>Open Family and create a private room. Invite children with the code, then tap a symbol to give one child a turn.</p></div>
      <BookOpen aria-hidden="true" /><div><h2>Take turns</h2>
        <p>Give little ones time to point or make a sound. Let readers try the word first. Tap a letter to highlight its sound or tap beside the word to move through the sounds. You choose when to show the picture.</p></div>
      <Hand aria-hidden="true" /><div><h2>Count together</h2>
        <p>Hand over the phone to place dots. For addition, place diamonds and enter a number in any order. You can also answer aloud.</p></div>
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
      <RotateCcw aria-hidden="true" /> Keep playing
    </button>
    <button className="text-button" onClick={() => update(home(game))}>Choose a game <ArrowRight aria-hidden="true" /></button>
  </div>
}

function Round({ game, run, open }: { game: Game, run: Run, open: (modal: Modal) => void }) {
  const mode = run.turn.mode
  const number = cardNumber(run)
  const unit = mode === 'name' ? 'Picture' : mode === 'read' ? 'Word' : 'Card'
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
        {number ? <span>{unit} {number}</span> : <>
          <span>Card {run.index + 1} of {run.deck.length}</span>
          {run.deck.length <= 3 && <span className="pips" aria-hidden="true">{run.deck.map((item,i) =>
            <i key={item} className={i <= run.index ? 'visited' : ''} />)}</span>}
        </>}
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
    <UpdateNotice modalOpen={modal !== null} />
    <TurnPicker open={()=>setModal('family')} />
    {unsaved && <p className="warning" role="status">This tab can’t save. Keep it open to finish your game.</p>}
    <main>
      {!run ? <Landing open={setModal} /> : run.done ?
        <Finished game={game} run={run} /> : <Round game={game} run={run} open={setModal} />}
    </main>
    {modal === 'family' ? <Sheet title="Family room" close={close}><RoomPanel close={close}/></Sheet> :
      modal === 'tv' || modal === 'pair' ? <TVOptions close={close} /> : modal === 'help' ? <Help close={close} /> :
      modal === 'install' ? <InstallHelp close={close} /> :
      modal && <ChooseLevel mode={modal} game={game} close={close} />}
  </div>
}
