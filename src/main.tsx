import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { connectDisplays } from './controller.ts'
import { homeMode } from './home-link.ts'
import './styles.css'
import './play.css'
import './family/style.css'
import { startFamily } from './family/parent.ts'

connectDisplays()
startFamily()
createRoot(document.getElementById('root')!).render(<App />)

if (!homeMode && import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
    // The open game still works without a cache, including on local HTTP.
  })
}
