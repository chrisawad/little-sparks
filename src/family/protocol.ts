import type { GroupJoin, GroupResponse, GroupRules, GroupSave, GroupTypes } from '@chrisawad/multiplayer/group'
import { integer, object, validSnapshot, type Snapshot } from '../display.ts'

// Shared by the parent and the child entry. No deck, hints, or saves in a child view.
export const badges = ['Star','Moon','Leaf','Heart','Cloud','Flower','Rocket'] as const
export type Badge = typeof badges[number]
export const badge = (v: unknown): v is Badge => badges.includes(v as Badge)
export const codePattern = /^[A-HJ-NP-Z2-9]{6}$/
export const cleanCode = (v: string) => v.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0,6)
export const player = { edition: 2 } as const
export const namespace = 'little-sparks-family'
export type Pad = 'watch' | 'talk' | 'make' | 'build' | 'predict' | 'retry'
export type Input = {kind:'help' | 'undo' | 'nextSound' | 'check' | 'compare' | 'clearGuess'} |
  {kind:'letter', index:number} | {kind:'cell', index:number, marked:boolean} | {kind:'guess', number:number}
export type PlayerInput = { kind:'input', round:number, epoch:number, seq:number, input: Input }
export type Command = PlayerInput | {kind:'refresh' | 'end'}

type RoomInfo = { members: Badge[], epoch: number, ended: boolean, round: number }
export type Reports = Partial<Record<Badge, {seq:number, guess?:number, help?:boolean}>>
export type Roster = RoomInfo & { reports: Reports }
export type ChildView = RoomInfo & {
  puzzle: Snapshot, pad: Pad, seq: number, reply: 'help' | 'guess' | '', guess?: number,
  // Filled only for the local host. Never included in a child or TV message.
  reports?: Reports
}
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

export const empty = (): RoomInfo => ({
  members:[], epoch:0, ended:false, round:0,
})
export function validRoster(v: unknown): v is RoomInfo & Record<string,unknown> {
  return object(v) && Array.isArray(v.members) && v.members.length <= badges.length &&
    v.members.every(badge) && new Set(v.members).size === v.members.length &&
    integer(v.epoch,0) && typeof v.ended === 'boolean' && integer(v.round,0)
}

export function validChild(v: unknown, seat: number | 'tv'): v is ChildView {
  if (!validRoster(v) || !validSnapshot(v.puzzle) || v.puzzle.roundId !== v.round) return false
  if ('reports' in v || !integer(v.seq,0) || (v.reply !== '' && v.reply !== 'help' && v.reply !== 'guess')) return false
  if (seat === 'tv') return v.pad === 'watch' && v.seat === undefined && !v.members.length && !v.reply && !('guess' in v)
  if (!integer(seat,1,v.members.length) || v.seat !== seat) return false
  const view = v.puzzle.view
  if ('guess' in v && (view.kind !== 'sum' || !integer(v.guess,0,99))) return false
  if (v.pad === 'watch') return true
  if (v.ended) return false
  switch (v.pad) {
    case 'talk': return view.kind === 'word' || view.kind === 'picture' || view.kind === 'pair'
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
  if (value.kind === 'cell') return keys === 3 && integer(value.index,0,19) && typeof value.marked === 'boolean'
  if (value.kind === 'guess') return keys === 2 && integer(value.number,0,99)
  return keys === 1 && (value.kind === 'clearGuess' || value.kind === 'help' || value.kind === 'undo' ||
    value.kind === 'nextSound' || value.kind === 'check' || value.kind === 'compare')
}
