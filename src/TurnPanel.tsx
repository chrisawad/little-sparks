import { Fragment, type ReactNode } from 'react'
import {
  BookOpen, Check, ChevronRight, Eye, Hand, Lightbulb, RotateCcw,
  MessageCircle, MessagesSquare, Pointer, Repeat2, Sparkles, Undo2, Eraser, Plus, Minus,
} from 'lucide-react'
import { alphabet, byWord, levels, type Card } from './deck.ts'
import { update } from './controller.ts'
import { count, pairedRows } from './display.ts'
import {
  advance, answer, blockNumberShown, buildAt, checkOrCompare, changeDots, countOn, markLater, operands, cardNumber,
  play, typeNumber, publicView, selectSound, toggle, undo, type AddTurn, type Game, type MakeTurn,
  type AbcTurn, type NameTurn, type ReadTurn, type Run, type Turn,
} from './game.ts'
import { BoardAction, BoardIcon, CalculationBoard, LiveCard, MakeBoard, NumberKeys, ReadingBoard } from './Board.tsx'
import { PlayArea, useRetryFeedback } from './Settings.tsx'
import { FamilyGuesses } from './family/Room.tsx'

type Props = { game: Game, run: Run, item: string, kids: boolean }
type Submit = (turn: Turn, celebrate?: boolean) => void

function Note({ title, children, icon = <Lightbulb aria-hidden="true" /> }: {
  title: string, children: ReactNode, icon?: ReactNode
}) {
  return <div className="prompt" aria-live="polite" aria-atomic="true">
    <p className="eyebrow">{icon} {title}</p>
    {children}
  </div>
}

function NameIt({ turn, card, send, pictureFirst }: { turn: NameTurn, card: Card, send: Submit, pictureFirst: boolean }) {
  const set = (prompt: NameTurn['prompt']) => send({ ...turn, prompt: turn.prompt === prompt ? 'ask' : prompt })
  return <>
    {turn.revealed ?
      <Note title="Try it together" icon={<Hand aria-hidden="true" />}>
        <h2>{card.model}</h2><p>{card.action}</p>
      </Note> :
      <Note title={pictureFirst ? 'For you' : 'For you · ' + card.word} icon={<MessageCircle aria-hidden="true" />}>
        <h2>{turn.prompt === 'model' ? card.model : turn.prompt === 'choice' ? card.choice : 'What’s this?'}</h2>
        <p>{turn.prompt === 'model' ? card.action : pictureFirst || turn.prompt === 'choice' ?
          'Pause for a word, a sound or a gesture.' : 'A point counts too. Listen for “' + card.also.join('” or “') + '.”'}</p>
      </Note>}
    {!turn.revealed && <div className="actions">
      <button className="secondary" onClick={() => set('choice')} aria-pressed={turn.prompt === 'choice'}>
        <MessagesSquare aria-hidden="true" /> Give a choice
      </button>
      <button className="secondary" onClick={() => set('model')} aria-pressed={turn.prompt === 'model'}>
        <MessageCircle aria-hidden="true" /> Model it
      </button>
    </div>}
  </>
}

function PictureCard({ game, turn, last, send }: {
  game: Game, turn: NameTurn | AbcTurn, last: boolean, send: Submit
}) {
  const view = publicView(game)
  const abc = view.kind === 'abc'
  const word = abc || view.kind === 'pair' ? view.word : undefined
  const cue = !word ? 'Tap to show the word' : last ? 'Tap to finish' :
    abc ? 'Tap for the next letter' : 'Tap for the next picture'
  const label = abc ? 'Letter ' + view.letter.toUpperCase() + '. ' : ''
  function tap() {
    if (!word) send({ ...turn, revealed: true }, true)
    else update(advance(game), !turn.revealed)
  }
  return <button className={abc ? 'name-card abc-card' : 'name-card'} onClick={tap}
    aria-label={label + (word ? word + '. ' : '') + cue}>
    <LiveCard view={view} />
    <span className="tap-cue"><Pointer aria-hidden="true" /> <span>{cue}</span></span>
    <BoardIcon kind={word ? 'next' : 'word'} />
  </button>
}

function LetterPrompt({ letter, shown }: { letter: string, shown: boolean }) {
  const upper = letter.toUpperCase()
  if (!shown) return <Note title="Find the letter">
    <h2>Can you point to big {upper}?</h2>
    <p>Now find little {letter}. What’s in the picture?</p>
  </Note>
  const { word } = alphabet.get(letter)!
  return <Note title="Say it together" icon={<MessagesSquare aria-hidden="true" />}>
    <h2>{upper} is for {word}.</h2>
    <p>Find the first letter in {word}. Trace it in the air.</p>
  </Note>
}

function QuantityCard({ game, last, send }: { game: Game, last: boolean, send: Submit }) {
  const view = publicView(game)
  if (view.kind !== 'blocks') return null
  const { hideNumber } = view
  const cue = hideNumber ? 'Tap to show the number' : last ? 'Tap to finish' : 'Tap for the next number'
  const label = hideNumber ? (view.dice ? 'Count the dots' : 'Count the blocks') :
    (view.dice ? 'Dot count, ' : 'Block count, ') + view.number
  function tap() {
    if (hideNumber) send({mode:'blocks', revealed:true}, true)
    else update(advance(game), game.showBlockNumber === true)
  }
  return <button className="name-card blocks-card" onClick={tap} aria-label={label + '. ' + cue}>
    <LiveCard view={view} />
    <span className="tap-cue"><Pointer aria-hidden="true" /> <span>{cue}</span></span>
    <BoardIcon kind={hideNumber ? 'reveal' : 'next'} />
  </button>
}

function CountTogether({ value, dice, shown }: { value: number, dice: boolean, shown: boolean }) {
  const group = dice ? 6 : 5
  const unit = dice ? 'dots' : 'blocks'
  const tip = !shown ? 'Give them time to count and say a number. Tap the board to check together.' : value > group ?
    'Start at ' + group + '. Count on together. “' + Array.from({length:value-group}, (_,i) => group+i+1).join(', ') + '!”' :
    value === 1 ? 'Hold up one finger together.' :
    'Point to each ' + (dice ? 'dot' : 'block') + ' as you count together.'
  return <Note title="Count together" icon={<Hand aria-hidden="true" />}>
    <h2>How many {unit} do you see?</h2><p>{tip}</p>
  </Note>
}

function ReadWord({ game, turn, last, word, send, kids }: {
  game: Game, turn: ReadTurn, last: boolean, word: string, send: Submit, kids: boolean
}) {
  const action = !turn.revealed ? 'Show picture' : last ? 'Finish set' : 'Next card'
  function tap() {
    if (turn.revealed) update(advance(game))
    else send({ ...turn, revealed: true }, true)
  }
  const select = (index?: number) => send(selectSound(turn,word,index))
  return <ReadingBoard view={publicView(game)} onSound={select} showParts={kids}>
    <BoardAction kind={turn.revealed ? 'next' : 'picture'} label={action}
      caption={!turn.revealed ? 'Picture' : last ? 'Finish' : 'Next'} onClick={tap} />
  </ReadingBoard>
}

function ReadIt({ turn, card }: { turn: ReadTurn, card: Card }) {
  const { sounds, question } = card.reading!
  const sounding = turn.sound >= 0
  const last = turn.sound === sounds.length - 1
  if (turn.revealed) return <Note title="Talk about it" icon={<MessagesSquare aria-hidden="true" />}>
    <h2>{question}</h2><p>Try using “{card.word}” in a sentence together.</p>
  </Note>
  if (!sounding && !turn.together) return <div className="prompt" aria-live="polite" aria-atomic="true">
    <h2><BookOpen aria-hidden="true" size={20} /> Read the word</h2>
    <p>Tap a letter or use Next sound. Then say the whole word.</p>
  </div>
  return <Note title={sounding ? 'Read together' : 'Blend the sounds'}
    icon={<BookOpen aria-hidden="true" />}>
    {sounding ? <h2 className="sounds">{sounds.map((part,i) => <Fragment key={i}>
      {i > 0 && <span aria-hidden="true"> · </span>}
      <b className={turn.sound === i ? 'current' : ''}>{part}</b>
    </Fragment>)}</h2> :
      <h2>Now say the whole word.</h2>}
    <p>{sounding ? (last ? 'Say the last sound. Tap Next sound to blend.' :
      'Say the highlighted sound. Tap Next sound to continue.') :
      'Choose Picture when you’re ready.'}</p>
  </Note>
}

function canReveal(turn: AddTurn, change: number) {
  return turn.checked || turn.phase === 'spoken' ||
    (!turn.guess && count(turn.dots) === Math.abs(change))
}

function numberHint(turn: AddTurn, change: number) {
  if (turn.phase === 'answer') return 'You did it!'
  if (turn.checked && turn.phase === 'predict') return 'Try another number.'
  const left = Math.abs(change) - count(turn.dots)
  if (turn.guess) return 'Type the next digit.'
  if (!left) return change < 0 ? 'How many are left?' : 'How many altogether?'
  return change < 0 ? 'Tap or drag to cross out dots.' : 'Tap or drag to add diamonds.'
}

function Board({ turn, item, send, next, kids }: {
  turn: MakeTurn | AddTurn, item: string, send: Submit, next: ReactNode, kids: boolean
}) {
  function fill(indices: number[]) {
    // Apply a fast sweep together, retaining the same one-dot Undo as taps.
    let result = turn
    for (const index of indices) {
      if (result.dots & (1 << index)) continue
      if (result.mode === 'make') result = changeDots(result,result.dots | (1 << index))
      else result = buildAt(result,...operands(item),index)
    }
    send(result)
  }
  if (turn.mode === 'make') {
    const target = Number(item)
    return <MakeBoard target={target} dots={turn.example ?? turn.dots} checked={turn.checked} kids={kids}
      onToggle={index => send(toggle(turn, index))} onFill={fill}
      onAction={() => send(checkOrCompare(turn, target), !turn.checked && count(turn.dots) === target)}>
      {next}
    </MakeBoard>
  }
  const [a, b] = operands(item)
  const revealed = turn.phase === 'answer'
  return <CalculationBoard start={a} change={b} markers={turn.dots} total={revealed ? a + b : undefined}
    guess={turn.guess} onFill={fill}
    toggle={revealed ? undefined : index => send(buildAt(turn, a, b, index))}>
    {revealed ? next : canReveal(turn,b) &&
      <BoardAction kind="check" label="Show answer" onClick={() => send(answer(turn,a,b),true)} />}
  </CalculationBoard>
}

function EditBoard({ turn, send, extra }: { turn: MakeTurn | AddTurn, send: Submit, extra?: ReactNode }) {
  return <div className="actions edit">
    <button className="secondary" disabled={!turn.undo.length} onClick={() => send(undo(turn))}>
      <Undo2 aria-hidden="true" /> Undo
    </button>
    <button className="secondary" disabled={!turn.dots} onClick={() => send(changeDots(turn, 0))}>
      <Eraser aria-hidden="true" /> Clear
    </button>
    {turn.mode === 'make' && !turn.checked && <button className="secondary" aria-pressed={turn.hint}
      onClick={() => send({ ...turn, hint: !turn.hint })}><Eye aria-hidden="true" /> Count</button>}
    {extra}
  </div>
}

function MakeNumber({ turn, target, send }: { turn: MakeTurn, target: number, send: Submit }) {
  const n = count(turn.dots)
  const correct = turn.checked && n === target
  const dots = turn.example ?? turn.dots
  const top = count(dots & 31)
  return <>
    <Note title={correct ? 'You made ' + target + '!' : turn.hint || turn.checked ? 'Count together' : 'Make the number'}
      icon={correct ? <Sparkles aria-hidden="true" /> : <Hand aria-hidden="true" />}>
      {correct ? <>
        <h2>{target === 0 ? 'An empty frame is zero.' : target === 10 ? 'Two full rows make ten.' :
          n === 1 ? 'One dot all by itself.' : top === n ? 'All ' + n + ' in the top row.' : top === 0 ? 'All ' + n + ' in the bottom row.' :
            top === n - top ? top + ' and ' + top + ' make ' + n + '.' :
              top + ' on top and ' + (n - top) + ' below.'}</h2>
        <p>{target === 0 ? 'Can you show zero fingers?' : target === 10 ? 'How many dots are in each row?' :
          turn.example !== null ? 'The dots moved. How many are there now?' :
          pairedRows(dots) !== null ? 'Tap the crossing arrows to see two equal rows.' :
            'Can you show ' + target + ' on your fingers?'}</p>
      </> : <>
        <h2>{turn.checked || turn.hint ? 'You have ' + n + (n === 1 ? ' dot.' : ' dots.') : 'Can you make ' + target + '?'}</h2>
        <p>{turn.checked ? (n < target ? 'Try adding a dot. What would make ' : 'Try taking a dot away. What would make ') + target + '?' :
          'Tap or drag to add dots. Tap a dot to take it away.'}</p>
      </>}
    </Note>
    {!correct && <EditBoard turn={turn} send={send} />}
  </>
}

function AddItUp({ turn, item, send, onDigit }: {
  turn: AddTurn, item: string, send: Submit, onDigit: (digit:string) => void
}) {
  const [a,b] = operands(item)
  const subtract = b < 0
  const needed = Math.abs(b)
  const n = count(turn.dots)
  const remaining = needed - n
  if (turn.phase === 'answer') {
    const steps = Array.from({length:needed}, (_,i) => a + (subtract ? -1 : 1) * (i + 1))
    const message = subtract ?
      a > 10 && a + b < 10 ? 'Back to ten, then take away ' + (10-a-b) + ' more.' :
      !steps.at(-1) ? 'All gone! Zero are left.' : a + ' take away ' + needed + ' leaves ' + (a+b) + '.' :
      a < 10 && a + b > 10 ? 'Make ten, then add ' + (a + b - 10) + '.' :
      a + b === 10 ? 'A full frame makes ten!' : a + ' and ' + b + ' make ' + (a+b) + '.'
    return <Note title={subtract ? 'Count back together' : 'Count on together'} icon={<Sparkles aria-hidden="true" />}>
      <h2>{message}</h2>
      <p>Start at {a}. Point to each {subtract ? 'crossed-out dot' : 'diamond'} as you say “{steps.join(', ')}.”</p>
    </Note>
  }
  const showAnswer = canReveal(turn,b)
  const retry = turn.checked && turn.phase === 'predict'
  const prompt = retry ? (subtract ? 'Try another number. Your dots stay put.' : 'Try a different number. Your diamonds stay put.') :
    subtract ? !remaining ? 'How many are left?' : n ? 'Cross out ' + remaining + ' more.' :
      'Tap or drag to cross out ' + needed + (needed === 1 ? ' dot.' : ' dots.') :
    remaining && n && a + n === 10 ? 'You made ten. How many diamonds are left?' :
    !remaining ? 'How many altogether?' :
    n ? 'Count on from ' + a + '. Say “' + Array.from({length:n}, (_, i) => a+i+1).join(', ') + '…”' :
    a === 10 ? 'Add ' + b + (b === 1 ? ' diamond' : ' diamonds') + ' in the second frame.' :
    'Tap or drag to add ' + b + (b === 1 ? ' diamond.' : ' diamonds.')
  return <>
    <NumberKeys value={turn.guess} onDigit={onDigit}>
      <FamilyGuesses fallback={showAnswer ?
        <p className="number-hint">Tap the checkmark to show the answer.</p>
        : turn.guess ?
        <p className="number-hint" role="status">Type the next digit.</p>
        : <button className="primary" onClick={() => send({ ...turn, phase: 'spoken' })}>
          <MessageCircle aria-hidden="true" /> Answered aloud
        </button>} />
    </NumberKeys>
    <div className="prompt sum-note" role="status">
      <span className={'tally' + (subtract ? ' taken' : '')}>{n} of {needed}</span>
      <p>{prompt}</p>
    </div>
    <EditBoard turn={turn} send={send} extra={
      <button className="secondary" disabled={!remaining || (!showAnswer && !n)} onClick={() => send(countOn(turn,a,b))}>
        {subtract ? <><Minus aria-hidden="true" /> Count back</> : <><Plus aria-hidden="true" /> Count on</>}
      </button>
    } />
  </>
}

export function TurnPanel({ game, run, item, kids }: Props) {
  const turn = run.turn
  const { boardRef, retry } = useRetryFeedback()
  const send: Submit = (next, celebrate) => {
    if (next.mode === 'make' && next.checked && count(next.dots) !== Number(item)) retry()
    update(play(game, next), celebrate)
  }
  function onDigit(digit:string) {
    if (turn.mode !== 'add') return
    const next = typeNumber(turn,digit,...operands(item))
    if (next.checked && next.phase === 'predict') retry()
    send(next,next.phase === 'answer')
  }
  const last = !cardNumber(run) && run.index === run.deck.length - 1
  const picture = turn.mode === 'name' || turn.mode === 'abc'
  const complete = turn.mode === 'blocks' ? blockNumberShown(game,turn) :
    turn.mode === 'abc' ? turn.revealed || game.showAbcWordWithPicture === true :
    turn.mode === 'name' || turn.mode === 'read' ? turn.revealed : turn.mode === 'make' ?
    turn.checked && count(turn.dots) === Number(item) : turn.phase === 'answer'
  const later = run.revisit.includes(item)
  const next = complete && <BoardAction kind="next" label={last ? 'Finish set' : 'Next card'}
    onClick={() => update(advance(game))} />
  const board = picture ? <PictureCard game={game} turn={turn} last={last} send={send} /> :
    turn.mode === 'blocks' ? <QuantityCard game={game} last={last} send={send} /> :
    turn.mode === 'read' ? <ReadWord game={game} turn={turn} last={last} word={item} send={send} kids={kids} /> :
      <Board turn={turn} item={item} send={send} next={next} kids={kids} />
  if (kids) return <PlayArea board={board} boardRef={boardRef}>
    {turn.mode === 'add' &&
      <NumberKeys value={turn.guess} disabled={complete} onDigit={onDigit}>
        <p className="kid-feedback" role="status">{numberHint(turn,operands(item)[1])}</p>
      </NumberKeys>}
  </PlayArea>
  return <PlayArea board={board} boardRef={boardRef}>
    {turn.mode === 'name' && <NameIt turn={turn} card={byWord.get(item)!} send={send}
      pictureFirst={game.showWordWithPicture === false} />}
    {turn.mode === 'abc' && <LetterPrompt letter={item} shown={complete} />}
    {turn.mode === 'blocks' && <CountTogether value={Number(item)} dice={!!levels.blocks[run.level].dice} shown={complete} />}
    {turn.mode === 'read' && <ReadIt turn={turn} card={byWord.get(item)!} />}
    {turn.mode === 'make' && <MakeNumber turn={turn} target={Number(item)} send={send} />}
    {turn.mode === 'add' && <AddItUp turn={turn} item={item} send={send} onDigit={onDigit} />}
    {turn.mode === 'add' && turn.phase === 'answer' && <FamilyGuesses />}
    <div className="card-links">
      <button className="text-button" onClick={() => update(markLater(game))} aria-pressed={later}>
        {later ? <Check aria-hidden="true" /> : <Repeat2 aria-hidden="true" />} {later ? 'Saved for later' : 'Again later'}
      </button>
      {!complete && <button className="text-button" onClick={() => update(advance(game))}>
        Skip <ChevronRight aria-hidden="true" />
      </button>}
    </div>
    <div className="turn-links">
      <button className="text-button" onClick={() => update(advance(game,'repeat'))}>
        <RotateCcw aria-hidden="true" /> Repeat
      </button>
      <button className="text-button" onClick={() => update(advance(game,'finish'))}>Finish</button>
    </div>
  </PlayArea>
}
