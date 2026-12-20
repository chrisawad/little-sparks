import type { Snapshot } from '../display.ts'
import { integer, object } from '../display.ts'
import {
  badge, badges, empty, namespace, validChild, validInput, validRoster,
  type Badge, type Input, type Pad, type Roster, type Rules, type Save,
} from './protocol.ts'

export interface Parent {
  view(): Snapshot
  pad(): Pad
  input(action: Input): boolean
  present(who: Badge): boolean
  connected(): boolean
  read(key: string): unknown
  save(key: string, data: Save | null): void
}

function select(state: Roster, who: Badge | null) {
  state.turn = who
  state.epoch++
  state.seq = 0
  state.reply = ''
}
const welcome: Snapshot = {type:'view',version:1,roundId:0,revision:0,view:{kind:'welcome'}}

// The transport stores only seats. The actual game and the practice deck stay
// in the parent's own controller even when there are several connected players.
export function roomRules(parent?: Parent): Rules {
  const puzzle = () => parent?.view() ?? welcome
  const roster = (): Roster => ({...empty(), round:puzzle().roundId})
  return {
    namespace, codeLength:6, maxPlayers:badges.length + 1, maxViewers:4,
    load: key => parent?.read(key),
    save: (key, data) => parent?.save(key, data),
    validatePlayer: p => p?.edition === 1 ? '' : 'Open the latest Little Sparks game.',
    validateSettings: () => '',
    queueKey: () => namespace,
    empty: roster,
    restore(data) {
      // A child can never accept a host handoff. Returning parents start
      // with the controls until they choose a connected device again.
      if (!parent || !validRoster(data) || data.ended || data.setup.type !== 'create' || data.setup.public) return null
      return {...roster(), members:data.members.slice(), epoch:data.epoch+1}
    },
    // Empty saved lobbies have no players yet. Once the host is connected,
    // updates also need to reach a TV with no child devices in the room.
    players: s => ({active:s.members.length || parent?.connected() ? s.members.length+1 : 0, queued:0}),
    start: () => ({...roster(), members:[badges[0]]}),
    enqueue(s) {
      const free = badges.find(value => !s.members.includes(value))
      if (free) s.members.push(free)
    },
    remove(s,index) {
      if (index <= 0) return
      const [removed] = s.members.splice(index-1,1)
      if (removed === s.turn) select(s,null)
    },
    // The parent ends the whole room with an end action, never with leave.
    promote() {}, finished: () => false, restart: () => null,
    act(s,seat,action) {
      if (!parent || !object(action) || s.ended) return false
      const round = puzzle().roundId
      if (seat === 0) {
        if (action.kind === 'choose') {
          if (action.who !== null && (!badge(action.who) || !s.members.includes(action.who) || !parent.present(action.who))) return false
          select(s,action.who)
        } else if (action.kind === 'refresh') {
          if (s.round !== round) select(s,s.turn)
          else s.reply = ''
        } else if (action.kind === 'end') {
          select(s,null)
          s.ended = true
        } else return false
        s.round = round
        return true
      }
      if (action.kind !== 'input' || !s.turn || s.members[seat-1] !== s.turn ||
          action.epoch !== s.epoch || action.round !== round || s.round !== round ||
          !integer(action.seq,s.seq+1) || !validInput(action.input)) return false
      if (!parent.input(action.input)) return false
      s.seq = action.seq
      const key = action.input.kind
      s.reply = key === 'ready' || key === 'help' || key === 'guess' ? key : ''
      return true
    },
    project(s,viewer) {
      const selected = typeof viewer === 'number' && viewer > 0 && s.members[viewer-1] === s.turn
      const snap = s.ended ? welcome : puzzle()
      if (viewer === 'tv') return {
        ...empty(), puzzle:snap, round:snap.roundId, ended:s.ended, pad:'watch',
      }
      return {
        ...s, members:s.members.slice(), round:snap.roundId, puzzle:snap,
        reply:selected || viewer === 0 ? s.reply : '',
        pad:selected && !s.ended ? parent!.pad() : 'watch',
      }
    },
    validView: validChild,
    validEvent: (_): _ is never => false,
    isStream: (_): _ is never => false,
    stream: () => false,
  }
}
