import { RefreshCw } from 'lucide-react'
import { deferUpdate, usePwa } from './pwa.ts'

export function UpdateNotice({ modalOpen, install }: { modalOpen: boolean, install: () => void }) {
  const { update } = usePwa()
  const visible = !modalOpen && update !== 'none' && update !== 'later'
  const busy = update === 'applying'
  // Keep the live region mounted. A modal makes the page behind it inert.
  return <div className={visible ? 'update-notice' : undefined}>
    <span aria-live="polite" role={visible ? 'status' : undefined}>{visible && (busy ? 'Updating Little Sparks…' :
      update === 'failed' ? 'Update didn’t finish. You can keep playing.' : 'A game update is ready.')}</span>
    {visible && !busy && <>
      <button className="update-now" onClick={install}>
        <RefreshCw aria-hidden="true" /> {update === 'failed' ? 'Try again' : 'Update now'}
      </button>
      <button className="text-button" onClick={deferUpdate}>Later</button>
    </>}
  </div>
}
