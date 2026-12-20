import type { Snapshot } from '../display.ts'
import { integer, object } from '../display.ts'
import {
  badges, empty, namespace, player, validChild, validInput, validRoster,
  type Input, type Pad, type Roster, type Rules, type Save,
} from './protocol.ts'

export interface Parent {
  view(): Snapshot
  pad(): Pad
  input(action: Input): boolean
  connected(): boolean
  read(key: string): unknown
  save(key: string, data: Save | null): void
}

const welcome: Snapshot = {type:'view',version:1,roundId:0,revision:0,view:{kind:'welcome'}}

// The transport stores only seats. The actual game and the practice deck stay
// in the parent's own controller even when there are several connected players.
export function roomRules(parent?: Parent): Rules {
  const puzzle = () => parent?.view() ?? welcome
  const roster = (): Roster => ({...empty(), round:puzzle().roundId, reports:{}})
  return {
    namespace, codeLength:6, maxPlayers:badges.length + 1, maxViewers:4,
    load: key => parent?.read(key),
    save: (key, data) => parent?.save(key, data),
    validatePlayer: p => p?.edition === player.edition ? '' : 'Scan the new QR code on the grown-up’s screen to update this game.',
    validateSettings: () => '',
    queueKey: () => namespace,
    empty: roster,
    restore(data) {
      // Restore badges on the original host only. Bump the epoch so stale
      // messages from an earlier connection cannot change the board.
      if (!parent || !validRoster(data) || data.ended || data.setup.type !== 'create' || data.setup.public) return null
      const state = {...roster(), members:data.members.slice(), epoch:data.epoch+1}
      if (state.round === data.round && object(data.reports)) {
        for (const badge of state.members) {
          const item = data.reports[badge]
          if (object(item) && integer(item.guess,0,99)) state.reports[badge] = {seq:0, guess:item.guess}
        }
      }
      return state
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
      if (removed) delete s.reports[removed]
    },
    // The parent ends the whole room with an end action, never with leave.
    promote() {}, finished: () => false, restart: () => null,
    act(s,seat,action) {
      if (!parent || !object(action) || s.ended) return false
      const round = puzzle().roundId
      if (seat === 0) {
        if (action.kind !== 'refresh' && action.kind !== 'end') return false
        s.ended = action.kind === 'end'
        if (s.ended || s.round !== round) {
          s.epoch++
          s.reports = {}
        }
        s.round = round
        return true
      }
      const who = s.members[seat-1]
      if (action.kind !== 'input' || !who ||
          action.epoch !== s.epoch || action.round !== round || s.round !== round ||
          !integer(action.seq,(s.reports[who]?.seq ?? 0)+1) || !validInput(action.input)) return false
      if (!parent.input(action.input)) return false
      const input = action.input
      const report = {...s.reports[who], seq:action.seq, help:input.kind === 'help'}
      if (input.kind === 'guess') report.guess = input.number
      if (input.kind === 'clearGuess') delete report.guess
      s.reports[who] = report
      return true
    },
    project(s,viewer) {
      const snap = s.ended ? welcome : puzzle()
      const base = {...empty(), puzzle:snap, round:snap.roundId, ended:s.ended,
        pad:'watch' as const, seq:0, reply:'' as const}
      // Keep previously opened read-only browser displays compatible.
      if (viewer === 'tv') return {...base, turn:null}
      const joined = {...base, members:s.members.slice(), epoch:s.epoch}
      if (viewer === 0) return {...joined, reports:{...s.reports}}
      const who = s.members[viewer-1]
      if (!who || s.ended) return joined
      const report = s.reports[who]
      const view = snap.view
      const guess = view.kind === 'sum' && view.total === undefined ? report?.guess : undefined
      const pad = view.kind === 'sum' && guess !== undefined ?
        guess === view.start + view.plus ? 'build' : 'retry' : parent!.pad()
      return {
        ...joined, pad, seq:report?.seq ?? 0,
        reply:report?.help ? 'help' : guess === undefined ? '' : 'guess',
        ...(guess !== undefined && {guess}),
      }
    },
    validView: validChild,
    validEvent: (_): _ is never => false,
    isStream: (_): _ is never => false,
    stream: () => false,
  }
}
