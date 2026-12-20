import { Fragment, type ReactNode } from 'react'
import {
  BookOpen, Check, ChevronRight, Eye, Hand, Lightbulb, RotateCcw,
  MessageCircle, MessagesSquare, Pointer, Repeat2, Sparkles, Undo2, Eraser, Plus, Minus,
} from 'lucide-react'
import { byWord, type Card } from './deck.ts'
import { update } from './controller.ts'
import { count, pairedRows } from './display.ts'
import {
  advance, answer, buildAt, checkOrCompare, changeDots, finishSum, countOn, markLater, operands, cardNumber,
  play, typeNumber, publicView, selectSound, soundRange, toggle, undo, type AddTurn, type Game, type MakeTurn,
  type NameTurn, type ReadTurn, type Run, type Turn,
} from './game.ts'
import { BoardAction, BoardIcon, CalculationBoard, LiveCard, MakeBoard, NumberKeys, ReadingBoard } from './Board.tsx'
import { PlayArea, useRetryFeedback } from './Settings.tsx'
import type { NumberPad } from './history.ts'

type Props = { game: Game, run: Run, item: string, kids: boolean, pad: NumberPad }
type Submit = (turn: Turn, celebrate?: boolean) => void

function Note({ title, children, icon = <Lightbulb aria-hidden="true" /> }: {
  title: string, children: ReactNode, icon?: ReactNode
}) {
  return <div className="prompt" aria-live="polite" aria-atomic="true">
    <p className="eyebrow">{icon} {title}</p>
    {children}
  </div>
}

function NameIt({ turn, card, send }: { turn: NameTurn, card: Card, send: Submit }) {
  const set = (prompt: NameTurn['prompt']) => send({ ...turn, prompt: turn.prompt === prompt ? 'ask' : prompt })
  return <>
    {turn.revealed ?
      <Note title="Try it together" icon={<Hand aria-hidden="true" />}>
        <h2>{card.model}</h2><p>{card.action}</p>
      </Note> :
      <Note title={'For you · ' + card.word} icon={<MessageCircle aria-hidden="true" />}>
        <h2>{turn.prompt === 'model' ? card.model : turn.prompt === 'choice' ? card.choice : 'What’s this?'}</h2>
        <p>{turn.prompt === 'model' ? card.action : turn.prompt === 'choice' ?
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

function NamePicture({ game, turn, last, word, send }: {
  game: Game, turn: NameTurn, last: boolean, word: string, send: Submit
}) {
  const cue = !turn.revealed ? 'Tap to show the word' : last ? 'Tap to finish' : 'Tap for the next picture'
  function tap() {
    if (turn.revealed) update(advance(game))
    else send({ ...turn, revealed: true }, true)
  }
  return <button className="name-card" onClick={tap} aria-label={turn.revealed ? word + '. ' + cue : cue}>
    <LiveCard view={publicView(game)} />
    <span className="tap-cue"><Pointer aria-hidden="true" /> <span>{cue}</span></span>
    <BoardIcon kind={turn.revealed ? 'next' : 'check'} />
  </button>
}

function SoundParts({sounds, active, onSound}: {
  sounds: string[], active: number, onSound?: (letter: number) => void
}) {
  return sounds.map((part, i) => {
    const selected = i === active
    const style = selected ? 'current' : ''
    return <Fragment key={i}>
      {i > 0 && <span aria-hidden="true"> · </span>}
      {onSound ? <button className={style} aria-pressed={selected} aria-label={part + ', sound ' + (i+1)}
        onClick={() => onSound(soundRange(sounds,i)[0])}>{part}</button> : <b className={style}>{part}</b>}
    </Fragment>
  })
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
  const soundLine = kids && turn.sound >= 0 && !turn.revealed &&
    <div className="sounds" role="group" aria-label={'Sounds in ' + word}>
      <SoundParts sounds={byWord.get(word)!.reading!.sounds} active={turn.sound} onSound={select} />
    </div>
  return <ReadingBoard view={publicView(game)} onSound={select} soundLine={soundLine}>
    <BoardAction kind={turn.revealed ? 'next' : 'picture'} label={action} onClick={tap} />
  </ReadingBoard>
}

function ReadIt({ turn, card }: { turn: ReadTurn, card: Card }) {
  const { sounds, question } = card.reading!
  const sounding = turn.sound >= 0
  const last = turn.sound === sounds.length - 1
  if (turn.revealed) return <Note title="Talk about it" icon={<MessagesSquare aria-hidden="true" />}>
    <h2>{question}</h2><p>Try using “{card.word}” in a sentence together.</p>
  </Note>
  return <Note title={sounding ? 'Read together' : turn.together ? 'Blend the sounds' : 'Your reader’s turn'}
    icon={<BookOpen aria-hidden="true" />}>
    {sounding ? <h2 className="sounds"><SoundParts sounds={sounds} active={turn.sound} /></h2> :
      <h2>{turn.together ? 'Now say the whole word.' : 'Can you read this word?'}</h2>}
    <p>{sounding ? (last ? 'Say the last sound. Tap beside the word to blend it.' :
      'Say the highlighted sound. Tap beside the word for the next one.') :
      turn.together ? 'Tap the picture icon when you’re ready.' :
      'Tap a letter for its sound, or tap beside the word to go sound by sound.'}</p>
  </Note>
}

function canReveal(turn: AddTurn, change: number) {
  return turn.checked || turn.phase === 'spoken' || turn.phase === 'tried' ||
    (!turn.guess && count(turn.dots) === Math.abs(change))
}

function numberHint(turn: AddTurn, change: number) {
  if (turn.phase === 'answer') return 'You did it!'
  if (turn.checked && turn.phase === 'predict') return 'Try another number.'
  const left = Math.abs(change) - count(turn.dots)
  if (turn.phase === 'tried' && left) return change < 0 ? 'Yes! Cross out ' + left + ' more.' : 'Yes! Add ' + left + ' more.'
  if (turn.guess) return 'Type the next digit.'
  if (!left) return change < 0 ? 'How many are left?' : 'How many altogether?'
  return change < 0 ? 'Tap dots to cross them out.' : 'Tap spaces to add diamonds.'
}

function Board({ turn, item, send, next, pad, kids }: {
  turn: MakeTurn | AddTurn, item: string, send: Submit, next: ReactNode, pad: NumberPad, kids: boolean
}) {
  if (turn.mode === 'make') {
    const target = Number(item)
    return <MakeBoard target={target} dots={turn.example ?? turn.dots} checked={turn.checked} kids={kids}
      onToggle={index => send(toggle(turn, index))}
      onAction={() => send(checkOrCompare(turn, target), !turn.checked && count(turn.dots) === target)}>
      {next}
    </MakeBoard>
  }
  const [a, b] = operands(item)
  const revealed = turn.phase === 'answer'
  return <CalculationBoard start={a} change={b} markers={turn.dots} total={revealed ? a + b : undefined}
    guess={turn.guess} pad={kids || revealed ? undefined : pad}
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
    <Note title={correct ? 'You made ' + target + '!' : turn.hint || turn.checked ? 'Count together' : 'Your turn'}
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
          'Tap a space to add a dot. Tap the dot to take it away.'}</p>
      </>}
    </Note>
    {!correct && <EditBoard turn={turn} send={send} />}
  </>
}

function AddItUp({ turn, item, send, pad, onDigit }: {
  turn: AddTurn, item: string, send: Submit, pad: NumberPad, onDigit: (digit:string) => void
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
    turn.phase === 'tried' && !remaining ? 'That’s right! Your counters match.' :
    turn.phase === 'tried' ? (subtract ? 'That’s right! Can you cross out the dots?' : 'That’s right! Can you show it with diamonds?') :
    subtract ? !remaining ? 'How many are left?' : n ? 'Cross out ' + remaining + ' more.' :
      'Tap ' + needed + (needed === 1 ? ' dot to cross it out.' : ' dots to cross them out.') :
    remaining && n && a + n === 10 ? 'You made ten. How many diamonds are left?' :
    !remaining ? 'How many altogether?' :
    n ? 'Count on from ' + a + '. Say “' + Array.from({length:n}, (_, i) => a+i+1).join(', ') + '…”' :
    a === 10 ? 'Tap the second frame to add ' + b + (b === 1 ? ' diamond.' : ' diamonds.') :
    'Tap spaces to add ' + b + (b === 1 ? ' diamond.' : ' diamonds.')
  return <>
    <div className="prompt sum-note" role="status">
      <span className={'tally' + (subtract ? ' taken' : '')}>{n} of {needed}</span>
      <p>{prompt}</p>
    </div>
    <EditBoard turn={turn} send={send} extra={
      <button className="secondary" disabled={!remaining || (!showAnswer && !n)} onClick={() => send(countOn(turn,a,b))}>
        {subtract ? <><Minus aria-hidden="true" /> Count back</> : <><Plus aria-hidden="true" /> Count on</>}
      </button>
    } />
    <NumberKeys value={turn.guess} open={pad.open} onDigit={onDigit}>
      {showAnswer ?
        <p className="number-hint">Tap the checkmark to show the answer.</p>
        : turn.guess ?
        <p className="number-hint" role="status">{pad.open ? 'Type the next digit.' : 'Tap your number to keep typing.'}</p>
        : <button className="primary" onClick={() => send({ ...turn, phase: 'spoken' })}>
          <MessageCircle aria-hidden="true" /> Answered aloud
        </button>}
    </NumberKeys>
  </>
}

export function TurnPanel({ game, run, item, kids, pad }: Props) {
  const turn = run.turn
  const { boardRef, retry } = useRetryFeedback()
  const send: Submit = (next, celebrate) => {
    if (next.mode === 'make' && next.checked && count(next.dots) !== Number(item)) retry()
    const result = next.mode === 'add' ? finishSum(next, ...operands(item)) : next
    update(play(game, result), celebrate || result !== next)
  }
  function onDigit(digit:string) {
    if (turn.mode !== 'add') return
    const next = typeNumber(turn,digit,...operands(item))
    if (next.checked && next.phase === 'predict') retry()
    send(next)
  }
  const last = !cardNumber(run) && run.index === run.deck.length - 1
  const verbal = turn.mode === 'name' || turn.mode === 'read'
  const complete = verbal ? turn.revealed : turn.mode === 'make' ?
    turn.checked && count(turn.dots) === Number(item) : turn.phase === 'answer'
  const later = run.revisit.includes(item)
  const next = complete && <BoardAction kind="next" label={last ? 'Finish set' : 'Next card'}
    onClick={() => update(advance(game))} />
  const board = turn.mode === 'name' ? <NamePicture game={game} turn={turn} last={last} word={item} send={send} /> :
    turn.mode === 'read' ? <ReadWord game={game} turn={turn} last={last} word={item} send={send} kids={kids} /> :
      <Board turn={turn} item={item} send={send} next={next} pad={pad} kids={kids} />
  if (kids) return <PlayArea board={board} boardRef={boardRef}>
    {turn.mode === 'add' &&
      <NumberKeys value={turn.guess} disabled={complete} onDigit={onDigit}>
        <p className="kid-feedback" role="status">{numberHint(turn,operands(item)[1])}</p>
      </NumberKeys>}
  </PlayArea>
  return <PlayArea board={board} boardRef={boardRef}>
    {turn.mode === 'name' && <NameIt turn={turn} card={byWord.get(item)!} send={send} />}
    {turn.mode === 'read' && <ReadIt turn={turn} card={byWord.get(item)!} />}
    {turn.mode === 'make' && <MakeNumber turn={turn} target={Number(item)} send={send} />}
    {turn.mode === 'add' && <AddItUp turn={turn} item={item} send={send} pad={pad} onDigit={onDigit} />}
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
