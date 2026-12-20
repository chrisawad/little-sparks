import { useSyncExternalStore } from 'react'
import { getState, stopCast, subscribe, update } from './controller.ts'
import { levels, type Operation } from './deck.ts'
import { home, open, type Game, type Run } from './game.ts'
import { screenHistory, useNumberPad } from './history.ts'

const dialogs = ['name','read','make','add','subtraction','mixed','help','install','settings','family','endRoom','pair','tv','browser'] as const
export type Modal = typeof dialogs[number]
type Screen = Modal | 'play' | 'finish' | 'keypad'
const pages = screenHistory<Screen>('phone', [...dialogs, 'play', 'finish', 'keypad'])
export function useGamePad(game: Game, pinned: boolean) {
  const turn = game.run?.turn
  return useNumberPad(pages, !pinned && turn?.mode === 'add' && turn.phase !== 'answer' ? game.roundId : undefined)
}
function base(path: Screen[]) {
  return Math.max(path.lastIndexOf('play'), path.lastIndexOf('finish')) + 1
}
function panel(path: Screen[]) {
  const top = path.at(-1)
  return top && top !== 'play' && top !== 'finish' && top !== 'keypad' ? top : null
}
export function usePanel() {
  return panel(useSyncExternalStore(pages.subscribe, pages.get))
}
export const showPanel = (name: Modal) => pages.push(name)
export function selectOperation(operation: Operation) {
  pages.replace([...pages.get().slice(0,-1), operation === 'addition' ? 'add' : operation])
}
export const dismiss = () => { if (panel(pages.get())) pages.back() }
export const returnToGame = () => pages.back(pages.get().length - base(pages.get()))
export const toGames = () => pages.back(pages.get().length)

// A card is work within a screen. Only changing screens adds a Back step.
// Keep prior rounds in this tab, so Forward and Back can restore the exact
// work while assigning a fresh round ID to the TV and other players.
const rounds = new Map<number, Run>()
const saved = getState().game.run
if (saved && !base(pages.get())) {
  const operation = levels[saved.turn.mode][saved.level].operation
  pages.push(operation && operation !== 'addition' ? operation : saved.turn.mode)
  pages.push('play')
  if (saved.done) pages.push('finish')
}
let path = pages.get()
if (saved) {
  const depth = base(path)
  rounds.set(depth, saved)
  if (saved.done) rounds.set(depth - 1, { ...saved, done: false })
}
let entering = false
function enter(game: Game) {
  const next = game.run!
  const replacePad = path.at(-1) === 'keypad'
  const depth = replacePad ? path.length : path.length + 1
  for (const key of rounds.keys()) if (key >= depth) rounds.delete(key)
  rounds.set(depth, next)
  entering = true
  const screen = next.done ? 'finish' : 'play'
  if (replacePad) pages.replace([...path.slice(0, -1), screen])
  else pages.push(screen)
  entering = false
}
export function begin(game: Game) {
  enter(game)
  update(game)
}
subscribe(() => {
  const run = getState().game.run
  if (!run) return
  const depth = base(path)
  if (run.done && path[depth - 1] === 'play') enter(getState().game)
  else rounds.set(depth, run)
})

pages.subscribe(() => {
  const from = path
  path = pages.get()
  if (panel(from) === 'pair' && panel(path) !== 'pair' && getState().status === 'picking') stopCast()
  if (entering || base(path) === base(from)) return
  const game = getState().game
  const restored = rounds.get(base(path))
  if (restored) update(open(game, restored))
  else if (game.run) update(home(game))
})

// A refresh or Cast reset restores the saved game without replaying a
// transient prompt or launching the native Cast picker a second time.
if (panel(path)) returnToGame()
