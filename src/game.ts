import { alphabet, byWord, levels, type Activity } from './deck.ts'
import { count, filled, has, integer, needsDigit, object, pairedRows, validMarkers, type Snapshot, type View } from './display.ts'

export type NameTurn = {
  mode: 'name', prompt: 'ask' | 'choice' | 'model', revealed: boolean
}
export type AbcTurn = { mode: 'abc', revealed: boolean }
export type BlocksTurn = { mode: 'blocks', revealed?: true }
export type ReadTurn = {
  mode: 'read', sound: number, together: boolean, revealed: boolean
}
type Board = { dots: number, undo: number[], checked: boolean }
export type MakeTurn = Board & {
  mode: 'make', hint: boolean, example: number | null
}
export type AddTurn = Board & {
  mode: 'add', phase: 'predict' | 'spoken' | 'tried' | 'answer', guess: string
}
export type Turn = NameTurn | AbcTurn | BlocksTurn | ReadTurn | MakeTurn | AddTurn
export type Run = {
  turn: Turn, level: number, deck: string[], index: number, revisit: string[], done: boolean
  // Count cards across shuffles. Zero marks a finite review or “One more”.
  cardNumber?: number
}
export type Game = {
  roundId: number, revision: number, previous: string, run: Run | null
  // Missing in older saves, which showed both together.
  showWordWithPicture?: boolean
  // ABC starts with just the letter and picture unless the host opts in.
  showAbcWordWithPicture?: boolean
  showBlockNumber?: boolean
}
export const initial: Game = { roundId: 0, revision: 0, previous: '', run: null }
export const current = (run: Run) => run.deck[run.index]
// Earlier saves have three cards and no counter. Continue those sets in place.
export const cardNumber = (run: Run) => run.cardNumber ??
  (run.deck.length === 3 ? run.index + 1 : 0)
export function operands(item: string): [number, number] {
  const at = item.search(/[+-]/)
  return [Number(item.slice(0, at)), Number(item.slice(at))]
}

function fresh(mode: Activity): Turn {
  switch (mode) {
    case 'name': return { mode, prompt: 'ask', revealed: false }
    case 'abc': return { mode, revealed: false }
    case 'blocks': return { mode }
    case 'read': return { mode, sound: -1, together: false, revealed: false }
    case 'make': return { mode, dots: 0, undo: [], checked: false, hint: false, example: null }
    case 'add': return { mode, dots: 0, undo: [], checked: false, phase: 'predict', guess: '' }
  }
}

const hasOrderedSet = (mode: unknown) => mode === 'abc' || mode === 'blocks'
const inOrder = (mode: unknown, level: number) =>
  (hasOrderedSet(mode) && level === 0) || (mode === 'blocks' && level === 2)

function orderedDeck(items: string[], previous: string, size = items.length, first?: string) {
  // One more continues after the last card. A fresh round starts at A or 1.
  const offset = first ? Math.max(0, items.indexOf(first)) : size === 1 ? items.indexOf(previous) + 1 : 0
  return [...items.slice(offset), ...items.slice(0, offset)].slice(0, size)
}

function deal(items: string[], previous: string, size = items.length, first?: string) {
  const pool = items.slice()
  for (let i = pool.length - 1; i > 0; --i) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const selected = first && items.includes(first) ? first : undefined
  const sums = pool.filter(item => item.includes('+'))
  const differences = pool.filter(item => item.includes('-'))
  if (sums.length && differences.length) {
    // Mixed sets alternate signs even across shuffles. Preserve a hand-picked opening.
    const addFirst = selected ? selected.includes('+') : !previous.includes('+')
    const [one, two] = addFirst ? [sums, differences] : [differences, sums]
    if (selected) one.unshift(...one.splice(one.indexOf(selected), 1))
    return Array.from({length: Math.max(one.length, two.length)}, (_, i) =>
      [one[i],two[i]].filter(Boolean)).flat().slice(0, size)
  }
  const lead = selected ?? pool.find(item => item !== previous) ?? pool[0]
  return [lead, ...pool.filter(item => item !== lead)].slice(0, size)
}

export function open(game: Game, run: Run | null): Game {
  return {
    ...game, roundId: game.roundId + 1, revision: 0, run,
    previous: run && !run.done ? current(run) : game.previous,
  }
}
export const home = (game: Game) => open(game, null)

export function start(game: Game, mode: Activity, level: number, first?: string, size?: number) {
  const items = levels[mode][level].items
  // Use a worked example to open a new math level, then vary subsequent cards.
  const lead = mode === 'add' ? items[0] : mode === 'make' && level === 2 ? '6' : undefined
  const deck = inOrder(mode, level)
    ? orderedDeck(items, game.previous, size, first)
    : deal(items, game.previous, size, first ?? (game.previous === lead || size === 1 ? undefined : lead))
  return open(game, {
    turn: fresh(mode), level, deck, index: 0, revisit: [], done: false,
    cardNumber: size === undefined ? 1 : 0,
  })
}

export function review(game: Game): Game {
  const run = game.run
  if (!run?.done || !run.revisit.length) return game
  return open(game, { ...run, turn: fresh(run.turn.mode), deck: run.revisit, revisit: [], index: 0, cardNumber: 0, done: false })
}

export function advance(game: Game, action: 'next' | 'repeat' | 'finish' = 'next') {
  const run = game.run
  if (!run || run.done) return game
  if (action === 'finish') return open(game, { ...run, done: true })
  const turn = fresh(run.turn.mode)
  if (action === 'repeat') return open(game, { ...run, turn })
  const index = run.index + 1
  const number = cardNumber(run)
  if (!number) {
    if (index === run.deck.length) return open(game, { ...run, done: true })
    return open(game, { ...run, index, turn })
  }

  const next = { ...run, index, turn, cardNumber: number + 1 }
  if (index < run.deck.length) return open(game, next)
  if (inOrder(turn.mode, run.level)) return open(game, { ...next, index: 0 })
  const items = levels[run.turn.mode][run.level].items
  // Keep the order of a saved set and finish any unseen cards before shuffling.
  const unseen = items.filter(item => !run.deck.includes(item))
  if (unseen.length) return open(game, { ...next, deck: [...run.deck, ...deal(unseen, '')] })
  return open(game, { ...next, index: 0, deck: deal(items, current(run)) })
}

export function markLater(game: Game) {
  const run = game.run
  if (!run || run.done) return game
  const item = current(run)
  const revisit = run.revisit.includes(item) ? run.revisit.filter(v => v !== item) : [...run.revisit, item]
  return { ...game, run: { ...run, revisit } }
}

export function play(game: Game, turn: Turn): Game {
  const run = game.run
  if (!run || run.done || turn.mode !== run.turn.mode || turn === run.turn) return game
  return { ...game, revision: game.revision + 1, run: { ...run, turn } }
}

export function withNameWords(game: Game, show: boolean): Game {
  if ((game.showWordWithPicture !== false) === show) return game
  const next = { ...game, showWordWithPicture: show }
  // Re-render this card on every display without dealing a new picture.
  // A prior reveal or private clue must not override a switch to picture first.
  return game.run?.turn.mode === 'name' ? play(next, fresh('name')) : next
}

export function withAbcWords(game: Game, show: boolean): Game {
  if ((game.showAbcWordWithPicture === true) === show) return game
  const next = { ...game, showAbcWordWithPicture: show }
  return game.run?.turn.mode === 'abc' ? play(next, fresh('abc')) : next
}

export function withBlockNumbers(game: Game, show: boolean): Game {
  if ((game.showBlockNumber === true) === show) return game
  const next = { ...game, showBlockNumber: show }
  return game.run?.turn.mode === 'blocks' ? play(next, fresh('blocks')) : next
}

export const blockNumberShown = (game: Game, turn: BlocksTurn) =>
  game.showBlockNumber === true || turn.revealed === true

// The child sends a letter position, never an answer or a grouping. The
// parent's deck determines which letters make a single sound in this word.
export function soundRange(groups: string[], index: number): [number, number] {
  const from = groups.slice(0, index).join('').length
  return [from, from + groups[index].length]
}

export function selectSound(turn: ReadTurn, item: string, letter?: number): ReadTurn {
  if (turn.revealed || (letter !== undefined && !integer(letter, 0, item.length - 1))) return turn
  const sounds = byWord.get(item)?.reading?.sounds
  if (!sounds) return turn
  // -1 starts with a plain word. After the last sound it means blend.
  const sound = letter === undefined
    ? (turn.sound + 1 === sounds.length ? -1 : turn.sound + 1)
    : sounds.findIndex((_, i) => letter < soundRange(sounds, i)[1])
  return sound === turn.sound ? turn : { ...turn, sound, together: true }
}

export function changeDots<T extends MakeTurn | AddTurn>(turn: T, dots: number): T {
  if (dots === turn.dots) return turn
  return { ...turn, dots, undo: [...turn.undo.slice(-99), turn.dots], checked: turn.mode === 'add' && turn.checked }
}
export function undo<T extends MakeTurn | AddTurn>(turn: T): T {
  if (!turn.undo.length) return turn
  return { ...turn, dots: turn.undo[turn.undo.length - 1], undo: turn.undo.slice(0, -1), checked: turn.mode === 'add' && turn.checked }
}

export function toggle(turn: MakeTurn, index: number) {
  if (!integer(index, 0, 9) || turn.example !== null) return turn
  return changeDots(turn, turn.dots ^ (1 << index))
}

export function checkOrCompare(turn: MakeTurn, target: number): MakeTurn {
  if (!turn.checked) return { ...turn, checked: true }
  if (count(turn.dots) !== target || turn.example !== null) return turn
  const example = pairedRows(turn.dots)
  return example === null ? turn : { ...turn, example }
}

export function canMark(turn: AddTurn, start: number, plus: number, index: number) {
  if (turn.phase === 'answer' || !integer(index, 0, 19)) return false
  return validMarkers(start, plus, turn.dots ^ (1 << index))
}

export function buildAt(turn: AddTurn, start: number, plus: number, index: number) {
  return canMark(turn, start, plus, index) ? changeDots(turn, turn.dots ^ (1 << index)) : turn
}
function nextSpace(start: number, plus: number, mask: number) {
  if (plus < 0) {
    let index = start - 1
    while (index >= 0 && has(mask, index)) --index
    return index
  }
  let index = start
  while (index < 20 && has(mask, index)) ++index
  return index
}
export function countOn(turn: AddTurn, start: number, plus: number) {
  return buildAt(turn, start, plus, nextSpace(start, plus, turn.dots))
}

export function predict(turn: AddTurn, digit: string): AddTurn {
  if (turn.phase === 'answer') return turn
  let guess = turn.guess
  if (digit === 'erase') guess = guess.slice(0, -1)
  else if (/^[0-9]$/.test(digit)) {
    guess = turn.checked || guess.length === 2 || guess === '0' ? digit : guess + digit
  } else return turn
  return { ...turn, guess, phase: 'predict', checked: false }
}
export function checkGuess(turn: AddTurn, start: number, plus: number): AddTurn {
  if (turn.phase === 'answer' || !turn.guess) return turn
  const checked: AddTurn = { ...turn, checked: true, phase:'predict' }
  return Number(turn.guess) === start + plus ? answer(checked,start,plus) : checked
}
export function typeNumber(turn: AddTurn, digit: string, a: number, b: number) {
  const next = predict(turn, digit)
  if (next === turn || digit === 'erase' || needsDigit(next.guess, a, b)) return next
  return checkGuess(next, a, b)
}

export function answer(turn: AddTurn, start: number, plus: number): AddTurn {
  if (turn.phase === 'answer' || (turn.phase === 'predict' && !turn.checked && count(turn.dots) < Math.abs(plus))) return turn
  let dots = turn.dots
  while (count(dots) < Math.abs(plus)) dots |= 1 << nextSpace(start, plus, dots)
  return { ...turn, dots, checked: false, phase: 'answer' }
}

export function publicView(game: Game): View {
  const run = game.run
  if (!run) return { kind: 'welcome' }
  if (run.done) return { kind: 'finish' }
  const item = current(run)
  const turn = run.turn
  switch (turn.mode) {
    case 'blocks': {
      const card: View = { kind: 'blocks', number: Number(item) }
      if (levels.blocks[run.level].dice) card.dice = true
      if (!blockNumberShown(game,turn)) card.hideNumber = true
      return card
    }
    case 'abc': {
      const { image, word } = alphabet.get(item)!
      const card = { kind: 'abc' as const, letter: item, image }
      return turn.revealed || game.showAbcWordWithPicture === true ? { ...card, word } : card
    }
    case 'name':
    case 'read': {
      const card = byWord.get(item)!
      if (turn.mode === 'name' && game.showWordWithPicture === false && !turn.revealed)
        return { kind: 'picture', image: card.image }
      if (turn.mode === 'name' || turn.revealed) return { kind: 'pair', image: card.image, word: card.word }
      if (turn.sound < 0 && !turn.together) return { kind: 'word', word: card.word }
      return { kind: 'word', word: card.word,
        highlight: turn.sound < 0 ? [0, card.word.length] : soundRange(card.reading!.sounds, turn.sound) }
    }
    case 'make':
      return { kind: 'make', target: Number(item), dots: turn.example ?? turn.dots, checked: turn.checked }
    case 'add': {
      const [start, plus] = operands(item)
      const sum = { kind: 'sum' as const, start, plus, added: turn.dots }
      if (turn.phase === 'answer') return { ...sum, building: true, total: start + plus }
      return { ...sum, building: turn.dots !== 0 }
    }
  }
}

export function snapshot(game: Game): Snapshot {
  return { type: 'view', version: 1, roundId: game.roundId, revision: game.revision, view: publicView(game) }
}

// Only restore internally consistent saves. A damaged tab must still open a game.
function validTurn(turn: Record<string, unknown>, item: string) {
  switch (turn.mode) {
    case 'blocks':
      return Object.keys(turn).every(key => key === 'mode' || (key === 'revealed' && turn.revealed === true))
    case 'abc':
      return alphabet.has(item) && typeof turn.revealed === 'boolean' &&
        Object.keys(turn).every(key => key === 'mode' || key === 'revealed')
    case 'name':
      return typeof turn.revealed === 'boolean' && ['ask','choice','model'].some(v => v === turn.prompt)
    case 'read':
      return typeof turn.revealed === 'boolean' && typeof turn.together === 'boolean' &&
        integer(turn.sound, -1, byWord.get(item)!.reading!.sounds.length - 1)
    case 'make':
    case 'add': {
      if (typeof turn.checked !== 'boolean' || !Array.isArray(turn.undo) || turn.undo.length > 100 ||
        !integer(turn.dots, 0, filled(20))) return false
      if (turn.mode === 'make') {
        return typeof turn.hint === 'boolean' && turn.dots <= 1023 && turn.undo.every(v => integer(v, 0, 1023)) &&
          (turn.example === null || (turn.checked && count(turn.dots) === Number(item) && turn.example === pairedRows(turn.dots)))
      }
      const [a,b] = operands(item)
      if (typeof turn.guess !== 'string' || !/^\d{0,2}$/.test(turn.guess) ||
        !validMarkers(a, b, turn.dots) || !turn.undo.every(v => integer(v, 0) && validMarkers(a, b, v))) return false
      if (turn.phase === 'answer') return count(turn.dots) === Math.abs(b)
      return (turn.phase === 'predict' && (!turn.checked || !!turn.guess)) ||
        (turn.phase === 'spoken' && turn.guess === '') ||
        (turn.phase === 'tried' && !!turn.guess && Number(turn.guess) === a + b)
    }
    default: return false
  }
}
export function validSave(value: unknown): value is Game {
  if (!object(value) || !integer(value.roundId, 0) || !integer(value.revision, 0) ||
    (value.showWordWithPicture !== undefined && typeof value.showWordWithPicture !== 'boolean') ||
    (value.showAbcWordWithPicture !== undefined && typeof value.showAbcWordWithPicture !== 'boolean') ||
    (value.showBlockNumber !== undefined && typeof value.showBlockNumber !== 'boolean') ||
    typeof value.previous !== 'string' || value.previous.length > 10) return false
  const r = value.run
  if (r === null) return true
  if (!object(r) || !object(r.turn) || typeof r.done !== 'boolean' ||
    !['name','abc','blocks','read','make','add'].some(m => m === (r.turn as Turn).mode)) return false
  const options = levels[r.turn.mode as Activity]
  if (!integer(r.level, 0, options.length - 1)) return false
  const items = options[r.level].items
  if (r.cardNumber !== undefined && !integer(r.cardNumber, 0)) return false
  const deck = r.deck
  if (!Array.isArray(deck) || !integer(deck.length, 1, items.length) || !integer(r.index, 0, deck.length - 1) ||
    new Set(deck).size !== deck.length) return false
  for (const key of deck) if (!items.includes(key)) return false
  if (hasOrderedSet(r.turn.mode)) {
    if (r.cardNumber === undefined) return false
    // Learning rounds contain every card. A finite review keeps the marked order.
    if (r.cardNumber && deck.length !== items.length) return false
    if (r.cardNumber && inOrder(r.turn.mode, r.level)) {
      const offset = items.indexOf(deck[0])
      if (!deck.every((key, i) => key === items[(offset + i) % items.length])) return false
    }
  }
  return (!r.cardNumber || r.cardNumber > r.index) &&
    Array.isArray(r.revisit) && r.revisit.length <= deck.length &&
    r.revisit.every(key => deck.includes(key)) && new Set(r.revisit).size === r.revisit.length &&
    validTurn(r.turn, deck[r.index])
}
