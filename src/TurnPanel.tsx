import type { ReactNode } from 'react'
import {
  ArrowRight, BookOpen, Check, ChevronRight, Eye, Hand, Image as Picture, Lightbulb, ListChecks,
  MessageCircle, MessagesSquare, Repeat2, Sparkles, Undo2, Eraser, Delete, Plus,
} from 'lucide-react'
import { byWord, type Card } from './deck.ts'
import { update } from './controller.ts'
import { count, equation, filled } from './display.ts'
import {
  advance, alternative, answer, buildAt, canAddAt, changeDots, checkGuess, countOn, markLater, operands,
  play, predict, publicView, toggle, undo, type AddTurn, type Game, type MakeTurn,
  type NameTurn, type ReadTurn, type Run, type Turn,
} from './game.ts'
import { HandFrame, LiveCard } from './Board.tsx'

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
    {!turn.revealed && <>
      <div className="actions">
        <button className="secondary" onClick={() => set('choice')} aria-pressed={turn.prompt === 'choice'}>
          <MessagesSquare aria-hidden="true" /> Give a choice
        </button>
        <button className="secondary" onClick={() => set('model')} aria-pressed={turn.prompt === 'model'}>
          <MessageCircle aria-hidden="true" /> Model it
        </button>
      </div>
      <button className="primary" onClick={() => send({ ...turn, revealed: true }, true)}>
        <Eye aria-hidden="true" /> Show word
      </button>
    </>}
  </>
}

function ReadIt({ turn, card, send }: { turn: ReadTurn, card: Card, send: Submit }) {
  const { sounds, question } = card.reading!
  const sounding = turn.sound >= 0
  const last = turn.sound === sounds.length - 1
  return <>
    {turn.revealed ? <Note title="Talk about it" icon={<MessagesSquare aria-hidden="true" />}>
      <h2>{question}</h2><p>Try using “{card.word}” in a sentence together.</p>
    </Note> : <>
      <Note title={turn.together ? 'Read together' : sounding ? 'Blend the sounds' : 'Your reader’s turn'}
        icon={<BookOpen aria-hidden="true" />}>
        {turn.together || sounding ?
          <h2 className="sounds">{sounds.map((part, i) => <span key={i}>
            {i > 0 && ' · '}<b className={turn.sound === i ? 'current' : ''}>{part}</b>
          </span>)}</h2> : <h2>Can you read this word?</h2>}
        <p>{turn.together ? 'Say each sound, blend the word, then give them another turn.' :
          sounding ? 'Say the highlighted sound. Slide the sounds together.' : 'Let them try on their own before giving a hint.'}</p>
      </Note>
      <div className="actions">
        <button className="secondary" onClick={() => send({ ...turn, sound: last ? -1 : turn.sound + 1 })}>
          <ChevronRight aria-hidden="true" /> {last ? 'Blend word' : sounding ? 'Next sound' : 'Sound it out'}
        </button>
        <button className="secondary" aria-pressed={turn.together}
          onClick={() => send({ ...turn, together: !turn.together })}>
          <BookOpen aria-hidden="true" /> Read together
        </button>
      </div>
      <button className="primary" onClick={() => send({ ...turn, revealed: true }, true)}>
        <Picture aria-hidden="true" /> {turn.together ? 'Show picture' : 'Got it'}
      </button>
    </>}
  </>
}

function Board({ turn, item, send }: { turn: MakeTurn | AddTurn, item: string, send: Submit }) {
  if (turn.mode === 'make') {
    return <div className="math">
      <div className="goal">{item}</div>
      <HandFrame blue={turn.example ?? turn.dots} onToggle={turn.example === null ?
        index => send(toggle(turn, index)) : undefined} />
    </div>
  }
  const [a, b] = operands(item)
  const revealed = turn.phase === 'answer'
  const build = turn.phase === 'build'
  const second = (build || revealed) && a + b > 10
  const text = equation(a, b, revealed ? a + b : undefined)
  const change = build ? (index: number) => send(buildAt(turn, a, b, index)) : undefined
  const allowed = (index: number) => canAddAt(turn, a, b, index)
  return <div className={'math addition' + (second ? ' double' : '')}>
    <div className={'expression' + (text.length > 13 ? ' split' : '')}>
      {turn.phase === 'predict' && turn.guess ? <>{a} + {b} = <span className="guess">{turn.guess}</span></> : text}
    </div>
    <HandFrame blue={filled(a)} added={turn.dots} allowed={allowed} onToggle={change} />
    {second && <HandFrame blue={0} added={turn.dots} offset={10} allowed={allowed} onToggle={change} />}
  </div>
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
  const other = alternative(turn.dots)
  const top = count((turn.example ?? turn.dots) & 31)
  return <>
    <Note title={correct ? 'You made ' + target + '!' : turn.hint || turn.checked ? 'Count together' : 'Your turn'}
      icon={correct ? <Sparkles aria-hidden="true" /> : <Hand aria-hidden="true" />}>
      {correct ? <>
        <h2>{target === 0 ? 'An empty frame is zero.' : target === 10 ? 'Two full rows make ten.' :
          n === 1 ? 'One dot all by itself.' : top === n ? 'All ' + n + ' in the top row.' : top === 0 ? 'All ' + n + ' in the bottom row.' :
            top + ' on top and ' + (n - top) + ' below.'}</h2>
        <p>{target === 0 ? 'Can you show zero fingers?' : target === 10 ? 'How many dots are in each row?' :
          'What changes when you move the dots around?'}</p>
      </> : <>
        <h2>{turn.checked || turn.hint ? 'You have ' + n + (n === 1 ? ' dot.' : ' dots.') : 'Can you make ' + target + '?'}</h2>
        <p>{turn.checked ? (n < target ? 'Try adding a dot. What would make ' : 'Try taking a dot away. What would make ') + target + '?' :
          'Tap a space to add a dot. Tap the dot to take it away.'}</p>
      </>}
    </Note>
    {turn.example === null && <EditBoard turn={turn} send={send} />}
    {correct ? other !== null && <button className="secondary" onClick={() =>
      send({ ...turn, example: turn.example === null ? other : null })}>
      <Repeat2 aria-hidden="true" /> {turn.example === null ? 'Show another way' : 'See your way'}
    </button> :
      <button className="primary" onClick={() => send({ ...turn, checked: true }, n === target)}>
        <Check aria-hidden="true" /> Check
      </button>}
  </>
}

function AddItUp({ turn, item, send }: { turn: AddTurn, item: string, send: Submit }) {
  const [a, b] = operands(item)
  const n = count(turn.dots)
  const remaining = b - n
  const build = () => send({ ...turn, phase: 'build', checked: false })
  const tryNumber = () => send({ ...turn, phase: 'predict', guess: '', checked: false })
  const show = <button className={turn.phase === 'build' && !remaining ? 'primary' : 'secondary'}
    onClick={() => send(answer(turn, a, b), true)}><Eye aria-hidden="true" /> Show answer</button>
  if (turn.phase === 'answer') return <Note title="Count on together" icon={<Sparkles aria-hidden="true" />}>
    <h2>{a < 10 && a + b > 10 ? 'Make ten, then add ' + (a + b - 10) + '.' :
      a + b === 10 ? 'A full frame makes ten!' : a + ' and ' + b + ' make ' + (a + b) + '.'}</h2>
    <p>Start at {a}. Point to each diamond as you say “{Array.from({ length: b }, (_, i) => a + i + 1).join(', ')}.”</p>
  </Note>
  if (turn.phase === 'build') return <>
    <Note title={'Start at ' + a} icon={<Hand aria-hidden="true" />}>
      <h2>{remaining === 0 ? 'You added ' + b + '!' : turn.checked ? 'You added ' + n + '. Can you add ' + b + ' in all?' :
        a < 10 && a + b > 10 && a + n < 10 ? 'Fill the first frame.' :
        a + n >= 10 ? 'Use the second frame.' : 'Add ' + b + (b === 1 ? ' diamond.' : ' diamonds.')}</h2>
      <p>{remaining === 0 ? 'How many are there altogether?' : a + n === 10 && n > 0 ?
        'That makes ten. How many diamonds are left to add?' : n > 0 ?
        'Count on from ' + a + '. Say “' + Array.from({length:n}, (_,i) => a+i+1).join(', ') + '…” What comes next?' :
        'Tap a space or count on one at a time. The blue dots stay put.'}</p>
    </Note>
    <EditBoard turn={turn} send={send} extra={
      <button className="secondary" disabled={remaining === 0} onClick={() => send(countOn(turn,a,b))}>
        <Plus aria-hidden="true" /> Count on
      </button>
    } />
    {remaining > 0 ? <div className="actions">
      <button className="secondary" onClick={() => send({ ...turn, checked: true })}><Check aria-hidden="true" /> Check</button>
      {show}
    </div> : show}
  </>

  const guessing = turn.phase === 'predict'
  const retry = guessing && turn.checked
  return <>
    <Note title={guessing ? 'Make a prediction' : 'Explore together'} icon={<MessageCircle aria-hidden="true" />}>
      <h2>{retry ? 'Let’s count together.' : guessing ? 'How many altogether?' : 'Ready to see how?'}</h2>
      <p>{retry ? 'Try a different number or build it one step at a time.' : guessing ?
        'Say it out loud or tap your answer.' : 'Build it with counters or reveal the answer together.'}</p>
    </Note>
    {guessing && <>
      <div className="keypad" role="group" aria-label="Enter a prediction">
        {[1,2,3,4,5,6,7,8,9,0].map(d => <button key={d} onClick={() => send(predict(turn, String(d)))}>{d}</button>)}
      </div>
      {turn.guess ? <div className="entry">
        <button aria-label="Erase digit" className="secondary" onClick={() => send(predict(turn,'erase'))}><Delete aria-hidden="true" /></button>
        <button className="primary" onClick={() => send(checkGuess(turn,a,b))}><Check aria-hidden="true" /> Check</button>
      </div> : <button className="primary" onClick={() => send({ ...turn, phase: 'spoken' })}>
        <MessageCircle aria-hidden="true" /> Answered aloud
      </button>}
    </>}
    {(!guessing || retry) && <>
      <button className={retry ? 'secondary' : 'primary'} onClick={build}><ListChecks aria-hidden="true" /> Build it</button>
      {show}
      {!guessing && <button className="text-button" onClick={tryNumber}>Try a number</button>}
    </>}
  </>
}

export function TurnPanel({ game, run, item }: Props) {
  const turn = run.turn
  const send: Submit = (next, celebrate) => update(play(game, next), celebrate)
  const last = run.index === run.deck.length - 1
  const verbal = turn.mode === 'name' || turn.mode === 'read'
  const complete = verbal ? turn.revealed : turn.mode === 'make' ?
    turn.checked && count(turn.dots) === Number(item) : turn.phase === 'answer'
  const later = run.revisit.includes(item)
  return <div className="play-area">
    <div className="board panel">
      {verbal ? <LiveCard view={publicView(game)} /> : <Board turn={turn} item={item} send={send} />}
    </div>
    <div className="controls panel">
      {turn.mode === 'name' && <NameIt turn={turn} card={byWord.get(item)!} send={send} />}
      {turn.mode === 'read' && <ReadIt turn={turn} card={byWord.get(item)!} send={send} />}
      {turn.mode === 'make' && <MakeNumber turn={turn} target={Number(item)} send={send} />}
      {turn.mode === 'add' && <AddItUp turn={turn} item={item} send={send} />}
      {complete && <button className="primary" onClick={() => update(advance(game))}>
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
    </div>
  </div>
}
