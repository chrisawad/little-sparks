import { useState, useSyncExternalStore } from 'react'
import { Check, ChevronDown, Copy, ExternalLink, Hand, Share2, Smartphone, Tv, Users } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { getState } from '../controller.ts'
import { home, joinURL, loopback } from './connection.ts'
import { family } from './parent.ts'
import { SymbolBadge, JoinForm } from './shared.tsx'
import type { Badge } from './protocol.ts'

const useRoom = () => useSyncExternalStore(family.subscribe,family.get)
export const useTVLinked = () => useSyncExternalStore(family.subscribe, () => family.get().viewers > 0)
// A passive TV isn't a player. Keep the host's turn controls when a child joins.
export const useHasPlayers = () => useSyncExternalStore(family.subscribe, () => {
  const { screen, present } = family.get()
  return !!screen?.members.some((_, index) => present[index + 1])
})

export function linkBrowser() {
  const {phase} = family.get()
  if (phase === 'paused') family.retry()
  else if (!['connected','connecting','reconnecting'].includes(phase)) family.create()
}

export function DisplayRoom({close}:{close:()=>void}) {
  const {code,phase,viewers,message,screen} = useRoom()
  const link = new URL('./tv.html',location.href)
  if (code) link.hash = 'room='+code
  const address = link.host === 'chrisawad.github.io' && link.pathname === '/little-sparks/tv.html'
    ? 'littlesparks.chrisawad.com/tv' : link.host + link.pathname
  const ready = phase === 'connected'
  const opening = phase === 'connecting' || phase === 'reconnecting'
  const [copied,setCopied] = useState(false)
  const [manual,setManual] = useState(false)
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({title:'Little Sparks TV',url:link.href})
        return
      } catch (error) { if (error instanceof Error && error.name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(link.href); setCopied(true) }
    catch { setManual(true) }
  }
  return <section className="watch-link">
    {ready ? <>
      <p>Open this address in the TV’s browser and enter the code. On a tablet, scan the QR code.</p>
      <p className="watch-path">{address}</p>
      <div className="invite">
        <div className="invite-qr">
          <QRCodeSVG size={170} level="M" marginSize={3} fgColor="#203657" title="Scan to watch this room" value={link.href} />
        </div>
        <div><strong className="invite-code">{code}</strong>
          <p role="status">{viewers ? viewers + (viewers===1?' screen linked':' screens linked') : 'Waiting for a screen…'}</p>
          <button className="secondary" onClick={share}>
            {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
            {copied ? 'Link copied' : 'Share TV link'}
          </button>
        </div>
        {manual && <label className="manual-copy">Copy the private TV link
          <input value={link.href} readOnly onFocus={e=>e.target.select()} />
        </label>}
      </div>
      <p className="note">Only the puzzle appears on TV. Keep your code private.</p>
      <button className="primary" onClick={close}>Back to game</button>
      {screen?.members.length
        ? <p className="note">Close the TV page to stop watching. The children can keep playing.</p>
        : <button className="text-button" onClick={()=>{ family.leave(); close() }}>End TV room</button>}
    </> : <>
      <p role="status">{message || (opening ? 'Getting your TV code…' : 'Keep playing on your phone or link a screen.')}</p>
      {!opening && <button className="secondary" onClick={linkBrowser}>
        <Tv aria-hidden="true" /> Try again
      </button>}
      <button className="text-button" onClick={close}>Back to game</button>
    </>}
  </section>
}

export function RoomButton({open}:{open:()=>void}) {
  const {phase,present} = useRoom()
  const count = phase === 'connected' ? ' · ' + present.filter(Boolean).length : ''
  return <button className="bubble family-link" aria-haspopup="dialog" onClick={open} aria-label={'Family room'+count}>
    <Users aria-hidden="true" />
    <span>{count ? 'Room'+count : 'Family'}</span>
  </button>
}

function Invite({code}:{code:string}) {
  const link = joinURL(code)
  const [copied, setCopied] = useState(false)
  const [showLink, setShowLink] = useState(false)
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({title:'Little Sparks',text:'Join our private family game.',url:link})
        return
      } catch (error) { if (error instanceof Error && error.name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(link); setCopied(true) }
    catch { setShowLink(true) }
  }
  return <div className="invite">
    {(!loopback || home) && <div className="invite-qr">
      <QRCodeSVG value={link} size={176} level="M" marginSize={3} fgColor="#203657" title="Scan to join this family room" />
    </div>}
    <div>
      <p>{loopback ? 'Try another player in a new tab.' :
        home ? 'Scan on a child’s device on the same Wi-Fi.' : 'Scan with a child’s phone or tablet.'}</p>
      <strong className="invite-code" aria-label={'Room code ' + code.split('').join(' ')}>{code}</strong>
      {loopback ? <a className="secondary" href={link} target="_blank" rel="noopener noreferrer">
        <ExternalLink aria-hidden="true" /> Open child screen
      </a> :
        <button className="secondary" onClick={share}>
          {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
          {copied ? 'Link copied' : 'Share invite'}
        </button>}
    </div>
    {showLink && <label className="manual-copy"><Copy aria-hidden="true" /> Copy this private link
      <input value={link} readOnly onFocus={e=>e.target.select()} />
    </label>}
  </div>
}

function WhoPlays({close}:{close:()=>void}) {
  const {present,screen} = useRoom()
  if (!screen?.members.length) return <p className="wait-player" role="status">Waiting for someone to join…</p>
  const choose = (who:Badge | null) => { family.choose(who); close() }
  return <>
    <h2>Whose turn is it?</h2>
    <div className="choose-player">
      <button className="secondary" aria-pressed={!screen.turn} onClick={()=>choose(null)}>
        <Smartphone aria-hidden="true" /> My phone
      </button>
      {screen.members.map((who,index)=>
        <button className="secondary" key={who} aria-pressed={screen.turn === who}
          disabled={!present[index+1]} onClick={()=>choose(who)}>
          <SymbolBadge name={who} /> {who}{!present[index+1] && ' · Away'}
        </button>)}
    </div>
    <p className="note">Only the selected child can tap. You keep the hints, answers and TV controls.</p>
  </>
}

export function RoomPanel({close,ending,confirm,cancel}:{
  close:()=>void, ending:boolean, confirm:()=>void, cancel:()=>void
}) {
  const {phase,message,code} = useRoom()
  if (phase === 'reconnecting' || phase === 'connecting' || phase === 'paused') return <>
    <p role="status">{message || (phase === 'connecting' ? 'Opening a private room…' : 'Reconnecting to your room…')}</p>
    {phase === 'paused' && <button className="primary" onClick={family.retry}>Try again</button>}
    <button className="text-button" onClick={family.leave}>Cancel</button>
  </>
  if (phase === 'connected') return ending ? <>
    <p>Disconnect the other devices? Your game will stay on this phone.</p>
    <button className="primary" onClick={()=>{family.leave();close()}}>End for everyone</button>
    <button className="secondary" onClick={cancel}>Keep playing</button>
  </> : <>
    <Invite code={code} />
    <WhoPlays close={close} />
    <button className="primary" onClick={close}>Back to game</button>
    <button className="text-button" onClick={confirm}>End room</button>
  </>
  return <>
    {message && <p className="family-message" role="status">{message}</p>}
    <p>Keep this phone for the grown-up. Invite up to seven other devices and choose one child at a time.</p>
    <button className="primary" onClick={family.create}><Users aria-hidden="true" /> Create private room</button>
    {loopback && !home ?
      <p className="note">This preview links tabs on this computer.
        For phones and tablets, <a className="wifi-start" href="http://127.0.0.1:4188/" target="_blank" rel="noopener noreferrer">open the Wi-Fi preview</a> and scan the TV code with your phone first.</p> :
      <p className="note">{home ? 'Keep your devices on the same Wi-Fi.' : 'Rooms use an internet connection.'} Only share the invitation with family.</p>}
    <h2>Joining as a child?</h2>
    <JoinForm join={value=>location.assign(joinURL(value)+'&join=1')} />
  </>
}

export function TurnPicker({open}:{open:()=>void}) {
  const {phase,screen,message,viewers} = useRoom()
  if (phase === 'off') return null
  if (phase === 'ended' || phase === 'error') return <div className="room-status">
    <span role="status">{message}</span>
    <button className="text-button" onClick={family.leave}>Dismiss</button>
  </div>
  if (!screen) return <button className="room-status" onClick={open}>
    {phase === 'paused' ? 'Room paused · Try again' : phase === 'connecting' ? 'Opening room…' : 'Reconnecting…'}
  </button>
  const {turn,reply} = screen
  if (!screen.members.length && viewers) return null
  const t = getState().game.run?.turn
  const note = reply === 'help' ? 'Would like help' : reply === 'ready' ? 'Ready for you' :
    reply === 'guess' && t?.mode === 'add' ? 'Predicted ' + t.guess : ''
  const label = turn ? turn + '’s turn' : !screen.members.length ? 'Invite a child' : 'My turn'
  return <div className="room-status">
    <button onClick={open} aria-haspopup="dialog" aria-label={label + '. Choose whose turn it is'}>
      {turn ? <SymbolBadge name={turn} /> : <Hand aria-hidden="true" />}
      {label}
      <ChevronDown aria-hidden="true" />
    </button>
    <span role="status">{note || (!screen.members.length ? screen.puzzle.view.kind === 'welcome' ? 'Room open' : '' :
      turn ? 'Tap to change' : 'Choose a player')}</span>
  </div>
}
