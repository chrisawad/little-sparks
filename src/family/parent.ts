import { getState, subscribe, update } from '../controller.ts'
import { snapshot } from '../game.ts'
import { childMove, padFor } from './moves.ts'
import { roomRules } from './rules.ts'
import { familySession, read, store } from './session.ts'
import type { Parent } from './rules.ts'

const storage = 'little-sparks.family.v1.parent.room'
let game = getState().game
const parent: Parent = {
  view: () => snapshot(getState().game),
  pad: () => padFor(getState().game),
  connected: () => family.get().phase === 'connected',
  read: () => read(storage),
  save(_,data) {
    if (!data || !data.ended) store(storage,data)
  },
  input(action) {
    const next = childMove(getState().game,action)
    if (!next) return false
    // The group library syncs the new board after accepting this action.
    // The regular controller also updates Cast and its local preview here.
    game = next
    const turn = next.run?.turn
    update(next, action.kind === 'guess' && turn?.mode === 'add' && turn.phase === 'answer')
    return true
  },
}

export const family = familySession('parent',roomRules(parent))

export function startFamily() {
  family.recover()
  subscribe(() => {
    const current = getState().game
    if (game === current) return
    game = current
    family.send({kind:'refresh'})
  })
}
