import { count, has, pairedRows } from '../display.ts'
import {
  buildAt, checkGuess, checkOrCompare, current, operands, play, selectSound, toggle, undo,
  type Game, type Turn,
} from '../game.ts'
import type { Input, Pad } from './protocol.ts'

// This module is parent-only. Never accept complete game states from a child.
export function padFor(game:Game): Pad {
  const run = game.run
  if (!run || run.done) return 'watch'
  const t = run.turn
  if (t.mode === 'abc' || t.mode === 'blocks') return 'watch'
  if (t.mode === 'name' || t.mode === 'read') return t.revealed ? 'watch' : 'talk'
  if (t.mode === 'make') {
    const solved = t.checked && count(t.dots) === Number(current(run))
    return solved && pairedRows(t.example ?? t.dots) === null ? 'watch' : 'make'
  }
  if (t.phase === 'answer') return 'watch'
  return 'predict'
}

export function childMove(game:Game, action:Input): Game | null {
  const pad = padFor(game)
  const run = game.run
  if (!run || pad === 'watch') return null
  const t = run.turn
  if (action.kind === 'help') return game
  let next: Turn = t
  if (t.mode === 'read' && (action.kind === 'letter' || action.kind === 'nextSound')) {
    next = selectSound(t,current(run),action.kind === 'letter' ? action.index : undefined)
  }
  if (t.mode === 'make') {
    const target = Number(current(run))
    const correct = t.checked && count(t.dots) === target
    // Acknowledge another check of the same unfinished frame so the active
    // phone can repeat its cue without changing the board or its revision.
    if (action.kind === 'check' && t.checked && !correct) return game
    if (action.kind === (correct ? 'compare' : 'check')) next = checkOrCompare(t,target)
    if (!correct && action.kind === 'cell' && has(t.dots,action.index) !== action.marked) next = toggle(t,action.index)
    if (!correct && action.kind === 'undo') next = undo(t)
  }
  if (t.mode === 'add') {
    const [a,b] = operands(current(run))
    // Two children can touch the same box before either sees an update.
    // Apply the requested mark, never reverse another child's identical tap.
    if (action.kind === 'cell' && has(t.dots,action.index) !== action.marked) next = buildAt(t,a,b,action.index)
    if (action.kind === 'undo') next = undo(t)
    if (action.kind === 'clearGuess') return game
    if (action.kind === 'guess') {
      // Only the host checks the number. A correct guess completes any
      // missing markers and reveals this card without advancing the room.
      const checked = checkGuess({...t,guess:String(action.number)},a,b)
      if (checked.phase === 'answer') return play(game, checked)
      // A miss stays on the child's badge. Keep the host's own draft intact.
      return t.phase === 'predict' && !t.guess ? play(game,{...t,phase:'spoken'}) : game
    }
  }
  return next === t ? null : play(game,next)
}
