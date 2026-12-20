import type { ReactNode } from 'react'
import {
  ArrowRight, BookOpen, Check, ChevronRight, Eye, Hand, Image as Picture, Lightbulb,
  MessageCircle, MessagesSquare, Pointer, Repeat2, Sparkles, Undo2, Eraser, Plus, Minus,
} from 'lucide-react'
import { byWord, type Card } from './deck.ts'
import { update } from './controller.ts'
import { count } from './display.ts'
import {
  advance, answer, buildAt, checkOrCompare, changeDots, finishSum, countOn, markLater, operands, cardNumber,
  play, typeNumber, publicView, selectSound, toggle, undo, type AddTurn, type Game, type MakeTurn,
  type NameTurn, type ReadTurn, type Run, type Turn,
} from './game.ts'
import { CalculationBoard, LiveCard, MakeBoard, NumberKeys } from './Board.tsx'
import { PlayArea } from './Settings.tsx'

type Props = { game: Game, run: Run, item: string }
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
    <span className="tap-cue"><Pointer aria-hidden="true" /> {cue}</span>
  </button>
}

function ReadIt({ turn, card, send }: { turn: ReadTurn, card: Card, send: Submit }) {
  const { sounds, question } = card.reading!
  const sounding = turn.sound >= 0
  const last = turn.sound === sounds.length - 1
  return <>
    {turn.revealed ? <Note title="Talk about it" icon={<MessagesSquare aria-hidden="true" />}>
      <h2>{question}</h2><p>Try using “{card.word}” in a sentence together.</p>
    </Note> : <>
      <Note title={sounding ? 'Read together' : turn.together ? 'Blend the sounds' : 'Your reader’s turn'}
        icon={<BookOpen aria-hidden="true" />}>
        {sounding ? <h2 className="sounds">{sounds.map((part, i) => <span key={i}>
          {i > 0 && ' · '}<b className={turn.sound === i ? 'current' : ''}>{part}</b>
        </span>)}</h2> : <h2>{turn.together ? 'Now say the whole word.' : 'Can you read this word?'}</h2>}
        <p>{sounding ? (last ? 'Say the last sound. Tap beside the word to blend it.' :
          'Say the highlighted sound. Tap beside the word for the next one.') :
          'Tap a letter to highlight its sound. Tap beside the word to go sound by sound.'}</p>
      </Note>
      <button className="primary" onClick={() => send({ ...turn, revealed: true }, true)}>
        <Picture aria-hidden="true" /> Show picture
      </button>
    </>}
  </>
}

function Board({ turn, item, send }: { turn: MakeTurn | AddTurn, item: string, send: Submit }) {
  if (turn.mode === 'make') {
    const target = Number(item)
    return <MakeBoard target={target} dots={turn.example ?? turn.dots} checked={turn.checked}
      onToggle={index => send(toggle(turn, index))}
      onAction={() => send(checkOrCompare(turn, target), !turn.checked && count(turn.dots) === target)} />
  }
  const [a, b] = operands(item)
  const revealed = turn.phase === 'answer'
  return <CalculationBoard start={a} change={b} markers={turn.dots} total={revealed ? a + b : undefined}
    guess={turn.guess} toggle={revealed ? undefined : index => send(buildAt(turn, a, b, index))} />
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
  const top = count((turn.example ?? turn.dots) & 31)
  return <>
    <Note title={correct ? 'You made ' + target + '!' : turn.hint || turn.checked ? 'Count together' : 'Your turn'}
      icon={correct ? <Sparkles aria-hidden="true" /> : <Hand aria-hidden="true" />}>
      {correct ? <>
        <h2>{target === 0 ? 'An empty frame is zero.' : target === 10 ? 'Two full rows make ten.' :
          n === 1 ? 'One dot all by itself.' : top === n ? 'All ' + n + ' in the top row.' : top === 0 ? 'All ' + n + ' in the bottom row.' :
            top + ' on top and ' + (n - top) + ' below.'}</h2>
        <p>{target === 0 ? 'Can you show zero fingers?' : target === 10 ? 'How many dots are in each row?' :
          turn.example === null ? 'Can you find a different way?' : 'The dots moved. How many are there now?'}</p>
      </> : <>
        <h2>{turn.checked || turn.hint ? 'You have ' + n + (n === 1 ? ' dot.' : ' dots.') : 'Can you make ' + target + '?'}</h2>
        <p>{turn.checked ? (n < target ? 'Try adding a dot. What would make ' : 'Try taking a dot away. What would make ') + target + '?' :
          'Tap a space to add a dot. Tap the dot to take it away.'}</p>
      </>}
    </Note>
    {!correct && <EditBoard turn={turn} send={send} />}
  </>
}

function AddItUp({ turn, item, send }: { turn: AddTurn, item: string, send: Submit }) {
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
  const tried = turn.checked || turn.phase === 'spoken' || turn.phase === 'tried'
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
      <button className="secondary" disabled={!remaining || (!tried && !n)} onClick={() => send(countOn(turn,a,b))}>
        {subtract ? <><Minus aria-hidden="true" /> Count back</> : <><Plus aria-hidden="true" /> Count on</>}
      </button>
    } />
    <NumberKeys value={turn.guess} onDigit={d => send(typeNumber(turn,d,a,b))}>
      {tried || (!turn.guess && !remaining) ?
        <button className="primary" onClick={() => send(answer(turn,a,b),true)}><Eye aria-hidden="true" /> Show answer</button>
        : turn.guess ?
        <p className="number-hint" role="status">Type the next digit.</p>
        : <button className="primary" onClick={() => send({ ...turn, phase: 'spoken' })}>
          <MessageCircle aria-hidden="true" /> Answered aloud
        </button>}
    </NumberKeys>
  </>
}

export function TurnPanel({ game, run, item }: Props) {
  const turn = run.turn
  const send: Submit = (next, celebrate) => {
    const result = next.mode === 'add' ? finishSum(next, ...operands(item)) : next
    update(play(game, result), celebrate || result !== next)
  }
  const last = !cardNumber(run) && run.index === run.deck.length - 1
  const verbal = turn.mode === 'name' || turn.mode === 'read'
  const complete = verbal ? turn.revealed : turn.mode === 'make' ?
    turn.checked && count(turn.dots) === Number(item) : turn.phase === 'answer'
  const later = run.revisit.includes(item)
  const board = turn.mode === 'name' ? <NamePicture game={game} turn={turn} last={last} word={item} send={send} /> :
    turn.mode === 'read' ? <LiveCard view={publicView(game)}
      onSound={turn.revealed ? undefined : index => send(selectSound(turn,item,index))} /> :
      <Board turn={turn} item={item} send={send} />
  return <PlayArea board={board}>
    {turn.mode === 'name' && <NameIt turn={turn} card={byWord.get(item)!} send={send} />}
    {turn.mode === 'read' && <ReadIt turn={turn} card={byWord.get(item)!} send={send} />}
    {turn.mode === 'make' && <MakeNumber turn={turn} target={Number(item)} send={send} />}
    {turn.mode === 'add' && <AddItUp turn={turn} item={item} send={send} />}
    {complete && turn.mode !== 'name' && <button className="primary" onClick={() => update(advance(game))}>
      {last ? 'Finish set' : 'Next card'} <ArrowRight aria-hidden="true" />
    </button>}
    <div className="card-links">
      <button className="text-button" onClick={() => update(markLater(game))} aria-pressed={later}>
        {later ? <Check aria-hidden="true" /> : <Repeat2 aria-hidden="true" />} {later ? 'Saved for later' : 'Again later'}
      </button>
      {!complete && <button className="text-button" onClick={() => update(advance(game))}>
        Skip <ChevronRight aria-hidden="true" />
      </button>}
    </div>
  </PlayArea>
}
