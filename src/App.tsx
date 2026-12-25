import { useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import {
  ArrowRight, Baby, BookOpen, Boxes, Cast, Check, ChevronDown, ChevronRight, CircleHelp, Dices, Download, ExternalLink, Hand,
  Image as Picture, LayoutGrid, Music, RefreshCw, RotateCcw, Shuffle, Smile, Smartphone, Sparkles, Tv, Type, UserRound, Volume2, VolumeX,
} from 'lucide-react'
import { activities, byWord, levels, operations, type Activity, type Operation } from './deck.ts'
import { blockNumberShown, current, operands, cardNumber, review, start, type Game, type Run } from './game.ts'
import {
  chime, chooseTV, getState, loadCast, localTV, previewMode, previewURL, resendBoard, resetCast, saveForUpdate, setAbcWords, setBlockNumbers, setEffects, setMusic, setNameWords, setVolume, stopCast, subscribe, toggleSound,
} from './controller.ts'
import { applyUpdate, installApp, usePwa } from './pwa.ts'
import { UpdateNotice } from './UpdateNotice.tsx'
import { problem } from './display.ts'
import { TurnPanel } from './TurnPanel.tsx'
import { tapAroundFrame } from './Board.tsx'
import { SettingsButton, SettingsSheet, Sheet, Wordmark } from './Settings.tsx'
import { begin, dismiss, returnToGame, selectOperation, showPanel, toGames, usePanel, type Modal } from './navigation.ts'
import { DisplayRoom, linkBrowser, RoomButton, RoomPanel, RoomStatus, useHasPlayers, useTVLinked } from './family/Room.tsx'

const games: Activity[] = ['name', 'read', 'abc', 'blocks', 'make', 'add']
const kidsKey = 'little-sparks.kids-mode.v1'

function readKidsMode() {
  try { return localStorage.getItem(kidsKey) !== 'off' } catch { return true }
}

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

function Landing({ open, kids }: { open: (modal: Modal) => void, kids: boolean }) {
  const { update: release } = usePwa()
  return <div className="landing">
    <Brand />
    <p className="invitation" aria-live="polite">{kids ? 'Kids mode · Pick a game!' : 'What shall we play?'}</p>
    <ul className="menu" role="list">
      {games.map(mode => <li key={mode} data-game={mode}>
        <button className="game-tile" onClick={() => open(mode)} aria-haspopup="dialog">
          <img src={'./art/' + (mode === 'blocks' ? 'p155' : mode) + '.webp'} width="145" height="145" alt="" />
          <span className="tile-copy">
            <strong>{activities[mode].title}</strong>
            <span>{activities[mode].label}</span>
          </span>
          <span className="go"><ChevronRight strokeWidth={3.4} aria-hidden="true" /></span>
        </button>
      </li>)}
    </ul>
    {release === 'later' && <div className="landing-actions">
      <button className="how" onClick={() => applyUpdate(saveForUpdate)}>
        <RefreshCw aria-hidden="true" /> Update now
      </button>
    </div>}
  </div>
}

function VolumeControl() {
  const { sound, volume, status, tvSound, recovering } = useSyncExternalStore(subscribe, getState)
  const value = sound ? volume : 0
  return <>
    <div className="volume-title">
      <label htmlFor="game-volume">Volume</label>
      <span>{tvSound ? 'TV · ' : status === 'connected' || recovering ? 'TV pending · ' : 'Phone · '}{value}%</span>
    </div>
    <div className="volume-row">
      <button type="button" onClick={toggleSound} aria-label={sound ? 'Mute sound' : 'Unmute sound'}>
        {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
      </button>
      <input id="game-volume" name="volume" type="range" min="0" max="100" step="1"
        value={value} aria-valuetext={sound ? value + '%' : 'Muted'}
        style={{ '--volume': value + '%' } as CSSProperties}
        onChange={event => setVolume(event.currentTarget.valueAsNumber)}
        onPointerUp={() => chime()}
        onKeyUp={event => { if (/^(Arrow|Home|End|Page)/.test(event.key)) chime() }} />
    </div>
  </>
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

// Picture choices live on the phone. Reading sets use letters so children
// can choose the sounds without seeing the word's matching illustration.
function MiniFrame({ item }: { item: string }) {
  const [start, plus] = /[+-]/.test(item) ? operands(item) : [Number(item), 0]
  return <span className="mini-frames" aria-hidden="true">
    {(Math.max(start, start + plus) > 10 ? [0, 10] : [0]).map(offset =>
      <span className="mini-frame" key={offset}>
        {Array.from({length: 10}, (_, i) => <i key={i} className={
          plus < 0 && i + offset >= start + plus && i + offset < start ? 'taken-counter' :
          i + offset < start ? 'blue-counter' : i + offset < start + plus ? 'gold-counter' : ''
        } />)}
      </span>)}
  </span>
}

function SetPicture({ mode, index }: { mode: Activity, index: number }) {
  const items = levels[mode][index].items
  if (mode === 'name') {
    const samples = [
      ['lion', 'duck'], ['book', 'teddy'], ['bus', 'fish'], ['apple', 'banana'], ['truck', 'car'],
      ['hill', 'sun'], ['shirt', 'boots'], ['drum', 'robot'], ['whale', 'crab'],
    ][index]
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

function SequencePicker({ mode, game, close }: { mode: 'abc' | 'blocks', game: Game, close: () => void }) {
  const letters = mode === 'abc'
  const [dice,setDice] = useState(!letters && game.run?.turn.mode === 'blocks' && !!levels.blocks[game.run.level].dice)
  const sets = levels[mode].map((level,index) => ({...level,index})).filter(level => !!level.dice === dice)
  const first = sets[0]
  return <Sheet title={activities[mode].title} mode={mode} close={close}>
    {!letters && <div className="count-style" role="group" aria-label="What to count">
      <button aria-pressed={!dice} onClick={() => setDice(false)}><Boxes aria-hidden="true" />Number blocks</button>
      <button aria-pressed={dice} onClick={() => setDice(true)}><Dices aria-hidden="true" />Dice faces</button>
    </div>}
    <p>{letters ? (game.showAbcWordWithPicture ? 'Say the letter and word. Tap for the next letter.' : activities.abc.prompt) :
      game.showBlockNumber ? 'Count together. Tap once for the next number.' : activities.blocks.prompt}</p>
    <div className="sequence-order">
      {sets.map(({label,index}) =>
        <button key={label} className={index === first.index ? 'primary' : 'secondary'} onClick={() => begin(start(game,mode,index))}>
          {index === first.index ? <ArrowRight aria-hidden="true" /> : <Shuffle aria-hidden="true" />}{label}
        </button>)}
    </div>
    <h2>Start with a {letters ? 'letter' : 'number'}</h2>
    <div className="sequence-picker">
      {first.items.map(item => <button key={item} data-block-count={letters || dice ? undefined : item}
        onClick={() => begin(start(game,mode,first.index,item))}>
        {letters ? item.toUpperCase() + item : item}
      </button>)}
    </div>
  </Sheet>
}

function OperationPicker({ selected }: { selected: Operation }) {
  return <fieldset className="operation-picker">
    <legend>Choose a game</legend>
    {operations.map(op => <label key={op}>
      <input type="radio" name="operation" value={op} checked={selected === op}
        onChange={() => selectOperation(op)} />
      <span>
        <strong aria-hidden="true">{op === 'addition' ? '+' : op === 'subtraction' ? '−' : '+ −'}</strong>
        {op === 'addition' ? 'Addition' : op === 'subtraction' ? 'Subtraction' : 'Mixed'}
        {selected === op && <Check aria-hidden="true" />}
      </span>
    </label>)}
  </fieldset>
}

function ChooseLevel({ mode, game, close, operation = 'addition' }: {
  mode: Activity, game: Game, close: () => void, operation?: Operation
}) {
  const [showCards, setShowCards] = useState(false)
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  function pick(level: number, first?: string) {
    begin(start(game, mode, level, first))
  }
  const options = levels[mode].map((level, index) => ({ ...level, index }))
    .filter(level => !level.operation || level.operation === operation)
  const vowels = options.filter(level => level.vowel).sort((a, b) => a.vowel!.localeCompare(b.vowel!))
  const groups = options.filter(level => !level.vowel)
  // Level 2 is the original mixed picture group. Display it last while
  // preserving its saved index and giving specific groups first choice.
  if (mode === 'name') groups.push(...groups.splice(2, 1))
  const firstCards = new Map<string, number>()
  // Keep the full picture collection out of the page until the picker opens.
  if (showCards) {
    for (const {items,index} of [...vowels, ...groups]) {
      for (const item of items) {
        if (!firstCards.has(item) && item.includes(query)) firstCards.set(item, index)
      }
    }
  }
  return <Sheet title={activities[mode].title} mode={mode} close={close}>
    {mode === 'add' && <OperationPicker selected={operation} />}
    <p>{mode === 'add' && operation !== 'addition' ?
      operation === 'mixed' ? 'Tap or drag to add diamonds for + or cross out dots for −.' : 'Tap or drag to cross out dots. Tap a crossed dot to put it back.' :
      activities[mode].prompt}</p>
    {(mode === 'make' || mode === 'add') && <h2>Choose a level</h2>}
    <div className={mode === 'read' ? 'levels read-sets' : 'levels'}>
      {vowels.length > 0 && <div className="vowels" role="group" aria-label="Short vowels">
        <strong>Short vowels</strong>
        {vowels.map(({index,label}) => <button key={index} aria-label={label} onClick={() => pick(index)}>
          <SetPicture mode={mode} index={index} />
        </button>)}
      </div>}
      {groups.map(({index,label,hint}) =>
        <button key={index} onClick={() => pick(index)}>
          <SetPicture mode={mode} index={index} />
          <span className="set-copy"><strong>{label}</strong><small>{hint}</small></span>
          {mode !== 'read' && <ChevronRight aria-hidden="true" />}
        </button>)}
    </div>
    <details onToggle={event => setShowCards(event.currentTarget.open)}>
      <summary>Choose the first card</summary>
      {mode === 'name' && <input className="find-picture" type="search" placeholder="Find a picture"
        aria-label="Find a picture" value={search} onChange={event => setSearch(event.target.value)} />}
      {query && !firstCards.size && <p role="status">No pictures found. Try another word.</p>}
      <div className="pick-card">
        {[...firstCards].map(([key,index]) => {
          const label = mode === 'add' ? problem(...operands(key)) : key
          return <button key={key} onClick={() => pick(index, key)}>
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
        <p>Keep playing or tap Finish for a recap. Tap the child beside Settings for a bigger board. Tap the grown-up to switch back.</p></div>
      <Cast aria-hidden="true" /><div><h2>Play on your phone</h2>
        <p>{localTV ? 'Keep the TV tab open on the computer. Look for “TV linked” on your phone.' :
          previewMode ? 'Open TV preview to check the puzzle on a second screen.' :
          'Every game works on this phone. To share just the puzzle, tap Cast and choose your TV. Your prompts stay here.'}</p></div>
        <Smartphone aria-hidden="true" /><div><h2>Play on more devices</h2>
          <p>Open Family and create a private room. Everyone who joins can tap the same board. Only the grown-up sees everyone’s guesses.</p></div>
        <BookOpen aria-hidden="true" /><div><h2>Read together</h2>
        <p>In Name It, tap the picture to move on. Turn off Show word with picture in Settings to reveal the word on the first tap and move on with the next. In Read It, tap a letter to highlight a sound or tap beside the word for the next one. Press and hold anywhere on the board or tap Picture. Once the picture appears, tap the board again for the next word.</p></div>
      <Type aria-hidden="true" /><div><h2>Meet the alphabet</h2>
        <p>In ABC, point to the big and little letters. Tap the picture to see the word. Tap again for the next letter. Turn on Show ABC words in Settings for one-tap play.</p></div>
      <Hand aria-hidden="true" /><div><h2>Count together</h2>
        <p>In Number Blocks, count the cubes or dots and say the number. Tap to check, then tap again to move on. Turn on Show number right away in Settings for one-tap play.</p>
        <p>In the math games, tap or drag to add dots, place diamonds or cross out dots. Tap a mark to undo it. In Make the Number, tap the checkmark or outside the boxes to check. The crossing arrows show matching rows. In Add It Up, a correct number completes the board. Tap the blue arrow for the next card.</p></div>
    </div>
    <button className="primary" onClick={close}>Got it <Check aria-hidden="true" /></button>
  </Sheet>
}

function TVOptions({ watch, close }: { watch: boolean, close: () => void }) {
  const { status, notice, link, discovery, delivery, tvSound } = useSyncExternalStore(subscribe, getState)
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
    <DisplayRoom close={returnToGame} />
  </Sheet>
  const missing = status === 'ready' && discovery === 'none'
  const fallback = missing || status === 'unsupported' || status === 'local' || (status === 'ready' && !!notice)
  function back() {
    if (getState().status === 'picking') stopCast()
    close()
  }
  return <Sheet title="Cast to your TV" close={back}>
    <div className="cast-options">
      <div role="status">
        {status === 'local' && <p>Casting isn’t set up yet. You can play every game on this phone.</p>}
        {status === 'connected' && <p>{delivery === 'shown' ? (tvSound ?
          'Your TV has the current board. Use Settings on this phone for music and volume.' :
          'Your TV has the current board. Stop casting and choose your TV again to load the sound. Your phone stays quiet.') :
          delivery === 'sending' ? 'Sending the board to your TV…' :
          delivery === 'legacy' ? 'Your TV is running an earlier version. If the board is missing, stop casting and choose your TV again.' :
          'Your TV hasn’t confirmed the board. Send it again or stop casting and reconnect. Your card will stay here.'}</p>}
        {(status === 'idle' || status === 'loading') && <p>Getting Cast ready…</p>}
        {status === 'unsupported' && <p>Cast isn’t available here. You can still show the puzzle in a TV or tablet browser.</p>}
        {status === 'picking' && <p>Choose your TV on this phone.</p>}
        {missing ? <p>No TV found for Little Sparks yet. This screen will let you know when one appears.</p> :
          notice ? <p>{notice}</p> : status === 'ready' && <p>{discovery === 'available' ? 'A Cast device is available.' :
            'Choose your TV to share the puzzle. Your prompts stay on this phone.'}</p>}
      </div>
      {status === 'ready' && <button className="primary" onClick={chooseTV}>
        <Cast aria-hidden="true" /> {notice ? 'Try again' : 'Choose TV'}
      </button>}
      {fallback && <button className={status === 'ready' ? 'secondary' : 'primary'}
        onClick={() => { showPanel('browser'); linkBrowser() }}>
        <Tv aria-hidden="true" /> Use TV browser
      </button>}
      {status === 'unsupported' && 'PresentationRequest' in window &&
        <button className="secondary" onClick={() => void loadCast()}>Try again</button>}
      {status === 'connected' && <>
        <button className="primary" disabled={delivery==='sending'} onClick={resendBoard}>
          <RefreshCw aria-hidden="true" /> Send board again
        </button>
        <button className="secondary" onClick={() => { stopCast(); close() }}>Stop casting</button>
      </>}
      {(missing || (status === 'ready' && notice)) && <details className="cast-help">
        <summary>TV missing from the list?</summary>
        <p>Wake your TV or smart display and make sure it’s on the same Wi-Fi as this device. Speakers can’t show the game.</p>
        <p>Tap <strong>Reset Cast</strong>, then try Cast again in Chrome. If your TV has a browser, you can also choose <strong>Use TV browser</strong>.</p>
      </details>}
      {(missing || notice || status === 'picking' || status === 'connected') &&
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
    <p>Ready for another card?</p>
    {run.revisit.length > 0 && <button className="primary" onClick={() => begin(review(game))}>
      <RotateCcw aria-hidden="true" /> Revisit {run.revisit.length} {run.revisit.length === 1 ? 'card' : 'cards'}
    </button>}
    <button className={run.revisit.length ? 'secondary' : 'primary'}
      onClick={() => begin(start(game, run.turn.mode, run.level, undefined, 1))}>
      <Sparkles aria-hidden="true" /> One more
    </button>
    <button className="secondary" onClick={() => begin(start(game, run.turn.mode, run.level))}>
      <RotateCcw aria-hidden="true" /> Keep playing
    </button>
    <button className="text-button" onClick={toGames}>Choose a game <ArrowRight aria-hidden="true" /></button>
  </div>
}

function roundTitle(run: Run) {
  const mode = run.turn.mode
  if (mode === 'blocks' && levels.blocks[run.level].dice) return 'Dice Faces'
  const operation = levels[mode][run.level].operation
  return operation === 'subtraction' ? 'Take Away' : operation === 'mixed' ? 'Mixed' : activities[mode].title
}

function Round({ game, run, open, kids }: {
  game: Game, run: Run, open: (modal: Modal) => void, kids: boolean
}) {
  const mode = run.turn.mode
  const number = cardNumber(run)
  const unit = mode === 'name' ? 'Picture' : mode === 'read' ? 'Word' : mode === 'abc' ? 'Letter' : 'Card'
  return <div className="round">
    {!kids && <div className="round-head">
      <div className="round-title">
        <h1 id="heading" tabIndex={-1}>{roundTitle(run)}</h1>
        <button className="level-link" aria-haspopup="dialog" onClick={() => {
          const operation = levels[mode][run.level].operation
          open(operation && operation !== 'addition' ? operation : mode)
        }}>
          {mode === 'add' && run.level === 2 ? 'Change set' : levels[mode][run.level].label}
          <ChevronDown aria-hidden="true" />
        </button>
      </div>
      {(run.turn.mode !== 'blocks' || blockNumberShown(game,run.turn)) && <div className="progress">
        {number ? <span>{unit} {number}</span> : <>
          <span>Card {run.index + 1} of {run.deck.length}</span>
          {run.deck.length <= 3 && <span className="pips" aria-hidden="true">{run.deck.map((item,i) =>
            <i key={item} className={i <= run.index ? 'visited' : ''} />)}</span>}
        </>}
      </div>}
    </div>}
    <TurnPanel key={game.roundId} game={game} run={run} item={current(run)} kids={kids} />
  </div>
}

export function App() {
  const { game, status, unsaved, link, delivery, music, effects, sound, tvSound, recovering, needsTV } = useSyncExternalStore(subscribe, getState)
  const { showInstall, installing } = usePwa()
  const watching = useTVLinked() && status !== 'connected'
  const modal = usePanel()
  const { run } = game
  const mode = run?.turn.mode
  const [kidsMode, setKidsMode] = useState(readKidsMode)
  const hosting = useHasPlayers()
  const kids = kidsMode && !!run && !run.done
  const switchLabel = kidsMode ? 'Switch to grown-up mode' : 'Switch to Kids mode'
  const tvLabel = localTV ? link === 'linked' ? 'TV linked' : link === 'busy' ? 'TV in use' : 'Wi-Fi preview' :
    status === 'connected' ? (delivery === 'shown' ? 'Connected' : delivery === 'sending' ? 'Linking TV' :
      delivery === 'legacy' ? 'Cast active' : 'Retry TV') :
      watching ? 'TV linked' : previewMode ? 'TV preview' : 'Cast'
  function changeKidsMode(on: boolean) {
    setKidsMode(on)
    try { localStorage.setItem(kidsKey, on ? 'on' : 'off') } catch { /* Keep this game's preference in memory. */ }
  }
  const heading = useRef(game.roundId)
  function cast() {
    showPanel(watching ? 'browser' : status === 'connected' ? 'tv' : 'pair')
    // On a warm sender, use the tap directly. On first use the sheet
    // loads Cast, then Choose TV supplies a new gesture for the picker.
    if (status === 'ready' && !watching && getState().discovery !== 'none') chooseTV()
  }
  useLayoutEffect(() => {
    if (modal !== 'pair') return
    if (status === 'idle') void loadCast()
    if (status === 'connected') dismiss()
  }, [modal, status])
  useLayoutEffect(() => {
    if (!modal) document.title = run ? (run.done ? 'Set complete' : roundTitle(run)) + ' · Little Sparks' : 'Little Sparks'
    if (heading.current !== game.roundId) {
      heading.current = game.roundId
      document.getElementById('heading')?.focus({ preventScroll: true })
      window.scrollTo(0,0)
    }
  }, [game.roundId, run, modal])
  return <div className={'app' + (run ? ' playing' : '') + (kids ? ' kids' : '')} data-game={mode}
    onClick={mode === 'make' && !modal ? tapAroundFrame : undefined}>
    <a className="skip" href="#heading" onClick={event => {
      event.preventDefault()
      document.getElementById('heading')?.focus()
    }}>Skip to game</a>
    <header className="bar">
      {run && <button className="bubble games-button" onClick={toGames} title="Games" aria-label="Games">
        <LayoutGrid aria-hidden="true" /> <span>Games</span>
      </button>}
      {!run && showInstall && <button className="bubble install" disabled={installing} title="Install" aria-label="Install"
        onClick={() => void installApp(() => showPanel('install'))}>
        <Download aria-hidden="true" /> <span>Install</span>
      </button>}
      {run && <div className="game-heading">
        <Wordmark />
        {kids && <h1 tabIndex={-1} id="heading">{roundTitle(run)}</h1>}
      </div>}
      {!kids && <>
      <div className="family-slot">
        <RoomButton open={() => showPanel('family')} />
      </div>
      <button className="bubble tv-link" onClick={cast} aria-haspopup="dialog" aria-label={tvLabel} title={tvLabel}
        data-cast={status === 'connected' ? delivery : watching ? 'shown' : undefined}>
        {localTV || previewMode || watching ? <Tv className="preview-icon" aria-hidden="true" /> : <Cast aria-hidden="true" />}
        <span>{!run && tvLabel === 'TV preview' ? 'TV' : tvLabel}</span>
      </button>
      {!run && <button className="bubble icon help-button" aria-label="Help · How to play" title="How to play"
        onClick={()=>showPanel('help')} aria-haspopup="dialog"><CircleHelp aria-hidden="true" /><span>Help</span></button>}
      </>}
      <div className="view-tools">
        {!run?.done && <button className="bubble mode-switch" data-kids={kidsMode}
          title={switchLabel} aria-label={switchLabel} onClick={() => changeKidsMode(!kidsMode)}>
          {kidsMode ? <UserRound aria-hidden="true" /> : <Baby aria-hidden="true" />}
          <span>{kidsMode ? 'Grown-up' : 'Kids'}</span>
        </button>}
        <SettingsButton showLabel={!run} open={() => showPanel('settings')} />
      </div>
    </header>
    <UpdateNotice modalOpen={modal !== null} install={() => applyUpdate(saveForUpdate)} />
    {!modal && status === 'connected' && delivery === 'waiting' &&
      <div className="warning cast-delay" role="status">
        <span>The TV hasn’t confirmed the board.</span>
        <button className="text-button" onClick={resendBoard}>
          <RefreshCw aria-hidden="true" /> Send board again
        </button>
      </div>}
    {!modal && (recovering || needsTV) && <div className="warning cast-delay" role="status">
      <span>{recovering ? 'Reconnecting to your TV…' : 'TV disconnected.'}</span>
      {(status === 'ready' || status === 'unsupported') &&
        <button className="text-button" onClick={cast}>Choose TV</button>}
      {needsTV && <button className="text-button" onClick={stopCast}>Play here</button>}
    </div>}
    {!modal && sound && (music || effects) && status === 'connected' && !tvSound && (delivery === 'shown' || delivery === 'legacy') &&
      <div className="warning cast-delay" role="status">
        <span>Reconnect your TV for sound.</span>
        <button className="text-button" onClick={cast}>TV options</button>
      </div>}
    {!kids && <RoomStatus open={()=>showPanel('family')} />}
    {unsaved && <p className="warning" role="status">This tab can’t save. Keep it open to finish your game.</p>}
    <main>
      {!run ? <Landing open={showPanel} kids={kidsMode} /> : run.done ?
        <Finished game={game} run={run} /> : <Round game={game} run={run} open={showPanel} kids={kids} />}
    </main>
    {modal === 'settings' ? <SettingsSheet close={dismiss}>
      <div className="settings-toggles">
        <label className="kids-setting" htmlFor="kids-mode">
          <Smile aria-hidden="true" />
          <span>Kids mode</span>
          <input id="kids-mode" type="checkbox" role="switch" aria-describedby="kids-detail" checked={kidsMode}
            onChange={event => changeKidsMode(event.currentTarget.checked)} />
        </label>
        <p id="kids-detail">{hosting ? 'Everyone stays connected. Switch back to see guesses, hints and room controls.' :
          'Give the board more space. Tap the grown-up beside Settings to switch back.'}</p>
        <label className="kids-setting" htmlFor="name-word">
          <Picture aria-hidden="true" />
          <span>Show word with picture</span>
          <input id="name-word" type="checkbox" role="switch" aria-describedby="name-word-detail"
            checked={game.showWordWithPicture !== false} onChange={event => setNameWords(event.currentTarget.checked)} />
        </label>
        <p id="name-word-detail">{game.showWordWithPicture === false ?
          'Name It · Tap to show the word, then tap again to move on.' :
          'Name It · Tap once for the next picture.'}</p>
        <label className="kids-setting" htmlFor="abc-word">
          <Type aria-hidden="true" />
          <span>Show ABC words</span>
          <input id="abc-word" type="checkbox" role="switch" aria-describedby="abc-word-detail"
            checked={game.showAbcWordWithPicture === true} onChange={event => setAbcWords(event.currentTarget.checked)} />
        </label>
        <p id="abc-word-detail">{game.showAbcWordWithPicture ?
          'ABC · Show the word with the picture. Tap once for the next letter.' :
          'ABC · Tap to show the word, then tap again to move on.'}</p>
        <label className="kids-setting" htmlFor="block-number">
          <Boxes aria-hidden="true" />
          <span>Show number right away</span>
          <input id="block-number" type="checkbox" role="switch" aria-describedby="block-number-detail"
            checked={game.showBlockNumber === true} onChange={event => setBlockNumbers(event.currentTarget.checked)} />
        </label>
        <p id="block-number-detail">{game.showBlockNumber ?
          'Number Blocks and Dice Faces · Tap once for the next number.' :
          'Number Blocks and Dice Faces · Tap to show the number, then tap again to move on.'}</p>
        <label className="kids-setting" htmlFor="game-music">
          <Music aria-hidden="true" />
          <span>Music</span>
          <input id="game-music" type="checkbox" role="switch" checked={music}
            onChange={event => setMusic(event.currentTarget.checked)} />
        </label>
        <label className="kids-setting" htmlFor="game-effects">
          <Volume2 aria-hidden="true" />
          <span>Sound effects</span>
          <input id="game-effects" type="checkbox" role="switch" checked={effects}
            onChange={event => setEffects(event.currentTarget.checked)} />
        </label>
      </div>
      <VolumeControl />
    </SettingsSheet> :
      modal === 'family' || modal === 'endRoom' ?
        <Sheet key={modal} title="Family room" close={dismiss}>
          <RoomPanel close={returnToGame} ending={modal === 'endRoom'} confirm={() => showPanel('endRoom')} cancel={dismiss} />
        </Sheet> :
      modal === 'tv' || modal === 'pair' || modal === 'browser' ?
        <TVOptions key={modal} watch={modal === 'browser'} close={dismiss} /> :
      modal === 'help' ? <Help close={dismiss} /> :
      modal === 'install' ? <InstallHelp close={dismiss} /> :
      modal === 'subtraction' || modal === 'mixed' ? <ChooseLevel mode="add" operation={modal} game={game} close={dismiss} /> :
      modal === 'abc' || modal === 'blocks' ? <SequencePicker mode={modal} game={game} close={dismiss} /> :
      modal && <ChooseLevel mode={modal} game={game} close={dismiss} />}
  </div>
}
