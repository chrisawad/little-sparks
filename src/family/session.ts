import { object } from '../display.ts'
import { transport } from './connection.ts'
import {
  codePattern, player, type Badge, type ChildView, type Command, type Connection,
  type Join, type Response, type Rules, type Ticket,
} from './protocol.ts'

type Phase = 'off' | 'connecting' | 'reconnecting' | 'connected' | 'paused' | 'error' | 'ended'
type Room = {
  phase: Phase
  code: string
  seat: number
  screen: ChildView | null
  present: boolean[]
  viewers: number
  message: string
}
const blank: Room = {phase:'off',code:'',seat:0,screen:null,present:[],viewers:0,message:''}
export const read = (key:string) => {
  try { return JSON.parse(sessionStorage.getItem(key) ?? 'null') as unknown } catch { return null }
}
export const store = (key:string, data:unknown) => {
  try {
    if (data === null) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key,JSON.stringify(data))
  } catch { /* Live play is still available for this tab. */ }
}

export function familySession(role:'parent'|'child'|'tv',rules:Rules) {
  const parent = role === 'parent'
  const key = 'little-sparks.family.v1.' + role
  const listeners = new Set<()=>void>()
  let state = blank
  let ticket: Ticket | Extract<Join,{type:'watch'}> | undefined
  let client: Connection | undefined
  let generation = 0
  let attempts = 0
  let retry: number | undefined
  function set(patch:Partial<Room>) {
    state = {...state, ...patch}
    listeners.forEach(listener=>listener())
  }
  function send(action:Command) {
    if (state.phase === 'connected') client?.send({type:'action',action})
  }
  function detach() {
    generation++
    clearTimeout(retry)
    client?.close()
    client = undefined
  }
  function clear(phase:Phase='off',message='') {
    detach()
    ticket = undefined
    store(key,null)
    if (parent) store(key+'.room',null)
    set({...blank,phase,message,code:phase === 'error' ? state.code : ''})
  }
  function choose(who:Badge|null) {
    if (parent) send({kind:'choose',who})
  }
  function onMessage(data:Response) {
    if (data.type === 'welcome') {
      if (role === 'tv') {
        if (data.role !== 'tv' || data.public) return clear('error','This room is unavailable.')
        ticket = {type:'watch',code:data.code}
        set({code:data.code})
        return
      }
      if (typeof data.role !== 'number' || (data.role === 0) !== parent || data.public)
        return clear('error','Please join a private family room.')
      ticket = {type:'resume',code:data.code,token:data.token}
      store(key,ticket)
      set({seat:data.role,code:data.code})
    } else if (data.type === 'state') {
      if (data.ended) {
        if (!parent) clear('ended','The grown-up ended this room.')
        return
      }
      attempts = 0
      set({phase:'connected',screen:data,seat:data.seat ?? state.seat,message:''})
    } else if (data.type === 'presence') {
      set({present:data.players,viewers:data.viewers})
      const screen = state.screen
      if (parent && screen?.turn && !data.players[screen.members.indexOf(screen.turn)+1]) choose(null)
    } else if (data.type === 'error') {
      if (data.message === 'The other player left the game.') return clear('ended','The last child left the room. Your game is still here.')
      if (data.message === 'The host closed this room.') return clear('ended','The grown-up ended this room.')
      clear('error',data.message)
    }
  }
  function lost() {
    detach()
    if (!ticket) return clear('error','Couldn’t reach the room. Check the connection and try again.')
    if (++attempts > 6) {
      set({phase:'paused',screen:null,message:'Connection paused. Make sure the grown-up’s game is open.'})
      return
    }
    set({phase:'reconnecting',screen:null,present:[],viewers:0,message:''})
    retry = window.setTimeout(() => { if (ticket) void open(ticket) },Math.min(attempts*800,4000))
  }
  async function open(request:Join) {
    detach()
    const id = generation
    set({...blank,phase:request.type === 'resume' ? 'reconnecting' : 'connecting',
      code:'code' in request ? request.code : ''})
    try {
      const connect = await transport(rules)
      if (id !== generation) return
      client = connect(request, data => { if (id === generation) onMessage(data) },
        () => { if (id === generation) lost() })
    } catch {
      if (id === generation) clear('error','This browser couldn’t open a room. You can still play on one screen.')
    }
  }
  function recover(invite?:string) {
    const saved = read(key)
    if (!object(saved) || saved.type !== 'resume' || typeof saved.code !== 'string' ||
        !codePattern.test(saved.code) || (invite && invite !== saved.code) ||
        typeof saved.token !== 'string' || !(parent ? /^host-[A-Z2-9]{32}$/ : /^guest-[A-Z2-9]{32}$/).test(saved.token))
      return
    ticket = {type:'resume',code:saved.code,token:saved.token}
    void open(ticket)
  }
  function leave() {
    if (parent) {
      // Never send 'leave' from a parent. Group games can promote the next
      // player. Instead send each child an empty, completed screen and close.
      send({kind:'end'})
      const closing = client
      client = undefined
      if (closing && (state.screen?.members.length || state.viewers)) window.setTimeout(()=>closing.close(),220)
      else closing?.close()
    } else if (state.phase === 'connected') client?.send({type:'leave'})
    clear()
  }

  window.addEventListener('pagehide',detach)
  const wake = () => {
    if (document.hidden || !ticket || state.phase === 'paused') return
    if (!client || (state.phase === 'connected' && !client.refresh())) void open(ticket)
  }
  window.addEventListener('pageshow',e=>{ if(e.persisted) wake() })
  window.addEventListener('online',wake)
  document.addEventListener('visibilitychange',wake)

  return {
    get:()=>state,
    subscribe(listener:()=>void) { listeners.add(listener); return ()=>{ listeners.delete(listener) } },
    recover, leave, choose, send,
    retry() { attempts = 0; if (ticket) void open(ticket) },
    create() { if (parent) void open({type:'create',...player}) },
    join(code:string) {
      if (parent || !codePattern.test(code)) return
      void open(role === 'tv' ? {type:'watch',code} : {type:'join',code,...player})
    },
  }
}
