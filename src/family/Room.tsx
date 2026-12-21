import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { Check, Copy, ExternalLink, Hand, Share2, Tv, Users } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { home, joinURL, loopback } from './connection.ts'
import { family } from './parent.ts'
import { SymbolBadge, JoinForm } from './shared.tsx'

const useRoom = () => useSyncExternalStore(family.subscribe,family.get)
export const useTVLinked = () => useSyncExternalStore(family.subscribe, () => family.get().viewers > 0)
// A passive TV isn't a player. Keep private hints on the host when children join.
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

export function FamilyGuesses({fallback,roster=false}:{fallback?:ReactNode,roster?:boolean}) {
  const {present,screen} = useRoom()
  const badges = screen?.members.filter(who => roster || screen.reports?.[who]?.guess !== undefined)
  if (!screen || !badges?.length) return fallback
  return <div className={roster ? 'room-people' : 'room-guesses'} role="status" aria-label={roster ? 'Players' : 'Guesses'}>
    {badges.map(who => {
      const guess = screen.reports?.[who]?.guess
      return <span className="report" key={who}>
        <SymbolBadge name={who} /><span>{who}</span>
        {guess !== undefined && <strong>{guess}</strong>}
        {roster && !present[screen.members.indexOf(who)+1] && ' · Away'}
      </span>
    })}
  </div>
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
    <h2>Playing together</h2>
    <FamilyGuesses roster fallback={<p className="wait-player" role="status">Waiting for someone to join…</p>} />
    <p className="note">Everyone can tap the board. A correct number shows the answer for everyone. You choose when to move on.</p>
    <button className="primary" onClick={close}>Back to game</button>
    <button className="text-button" onClick={confirm}>End room</button>
  </>
  return <>
    {message && <p className="family-message" role="status">{message}</p>}
    <p>Invite up to seven devices to play together. Keep this phone for the grown-up.</p>
    <button className="primary" onClick={family.create}><Users aria-hidden="true" /> Create private room</button>
    {loopback && !home ?
      <p className="note">This preview links tabs on this computer.
        For phones and tablets, <a className="wifi-start" href="http://127.0.0.1:4188/" target="_blank" rel="noopener noreferrer">open the Wi-Fi preview</a> and scan the TV code with your phone first.</p> :
      <p className="note">{home ? 'Keep your devices on the same Wi-Fi.' : 'Rooms use an internet connection.'} Only share the invitation with family.</p>}
    <h2>Joining as a child?</h2>
    <JoinForm join={value=>location.assign(joinURL(value)+'&join=1')} />
  </>
}

export function RoomStatus({open}:{open:()=>void}) {
  const {phase,screen,message} = useRoom()
  if (phase === 'off') return null
  if (phase === 'ended' || phase === 'error') return <div className="room-status">
    <span role="status">{message}</span>
    <button className="text-button" onClick={family.leave}>Dismiss</button>
  </div>
  if (!screen) return <button className="room-status" onClick={open}>
    {phase === 'paused' ? 'Room paused · Try again' : phase === 'connecting' ? 'Opening room…' : 'Reconnecting…'}
  </button>
  const help = screen.members.filter(who => screen.reports?.[who]?.help)
  if (!help.length) return null
  return <div className="room-status" role="status">
    <Hand aria-hidden="true" /> {help.join(' and ')} would like help
  </div>
}
