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
  present(who) {
    const {screen,present} = family.get()
    return !!screen && !!present[screen.members.indexOf(who)+1]
  },
  input(action) {
    const next = childMove(getState().game,action)
    if (!next) return false
    // The group library syncs the new board after accepting this action.
    // The regular controller also updates Cast and its local preview here.
    game = next
    update(next)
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
