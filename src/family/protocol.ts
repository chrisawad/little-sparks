import type { GroupJoin, GroupResponse, GroupRules, GroupSave, GroupTypes } from '@chrisawad/multiplayer/group'
import { integer, object, validSnapshot, type Snapshot } from '../display.ts'

// Shared by the parent and the child entry. No deck, hints, or saves in a child view.
export const badges = ['Star','Moon','Leaf','Heart','Cloud','Flower','Rocket'] as const
export type Badge = typeof badges[number]
export const badge = (v: unknown): v is Badge => badges.includes(v as Badge)
export const codePattern = /^[A-HJ-NP-Z2-9]{6}$/
export const cleanCode = (v: string) => v.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0,6)
export const player = { edition: 1 } as const
export const namespace = 'little-sparks-family'
export type Pad = 'watch' | 'talk' | 'make' | 'build' | 'predict' | 'retry'
export type Reply = 'ready' | 'help' | 'guess' | ''
export type Input = {kind:'ready' | 'help' | 'undo' | 'nextSound' | 'check' | 'compare'} |
  {kind:'cell' | 'letter', index:number} | {kind:'guess', number:number}
export type Turn = { kind:'input', round:number, epoch:number, seq:number, input: Input }
export type Command = Turn | {kind:'choose', who:Badge | null} | {kind:'refresh' | 'end'}

export type Roster = {
  members: Badge[], turn: Badge | null, epoch: number, seq: number,
  ended: boolean, reply: Reply, round: number
}
export type ChildView = Roster & { puzzle: Snapshot, pad: Pad }
export interface Family extends GroupTypes {
  player: typeof player
  settings: Record<never,never>
  state: Roster
  view: ChildView
  action: Command
  stream: never
  event: never
}
export type Response = GroupResponse<Family>
export type Rules = GroupRules<Family>
export type Join = Extract<GroupJoin<Family>,{type:'create'|'join'|'resume'|'watch'}>
export type Ticket = Extract<Join,{type:'resume'}>
export type Save = GroupSave<Family>
export type Connection = {
  refresh(): boolean
  close(): void
  send(message: {type:'action',action:Command} | {type:'leave'}): void
}
export type Receive = (msg:Response) => void

export const empty = (): Roster => ({
  members:[], turn:null, epoch:0, seq:0, ended:false, reply:'', round:0,
})
export function validRoster(v: unknown): v is Roster & Record<string,unknown> {
  return object(v) && Array.isArray(v.members) && v.members.length <= badges.length &&
    v.members.every(badge) && new Set(v.members).size === v.members.length &&
    (v.turn === null || (badge(v.turn) && v.members.includes(v.turn))) && integer(v.epoch,0) &&
    integer(v.seq,0) && typeof v.ended === 'boolean' && integer(v.round,0) &&
    (v.reply === 'ready' || v.reply === 'help' || v.reply === 'guess' || v.reply === '')
}

export function validChild(v: unknown, seat: number | 'tv'): v is ChildView {
  if (!validRoster(v) || !validSnapshot(v.puzzle) || v.puzzle.roundId !== v.round) return false
  if (seat === 'tv') return v.pad === 'watch' && v.seat === undefined && !v.members.length && !v.turn && !v.reply
  if (!integer(seat,1,v.members.length) || v.seat !== seat) return false
  if (v.pad === 'watch') return true
  if (v.ended || v.turn !== v.members[seat-1]) return false
  const view = v.puzzle.view
  switch (v.pad) {
    case 'talk': return view.kind === 'word' || view.kind === 'picture'
    case 'make': return view.kind === 'make'
    case 'build':
    case 'retry':
    case 'predict': return view.kind === 'sum' && view.total === undefined
    default: return false
  }
}
export function validInput(value: unknown): value is Input {
  if (!object(value)) return false
  const keys = Object.keys(value).length
  if (value.kind === 'letter') return keys === 2 && integer(value.index,0,9)
  if (value.kind === 'cell') return keys === 2 && integer(value.index,0,19)
  if (value.kind === 'guess') return keys === 2 && integer(value.number,0,99)
  return keys === 1 && (value.kind === 'ready' || value.kind === 'help' || value.kind === 'undo' ||
    value.kind === 'nextSound' || value.kind === 'check' || value.kind === 'compare')
}
