import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { connectDisplays } from './controller.ts'
import { startPwa } from './pwa.ts'
import './styles.css'
import './play.css'
import './family/style.css'
import './kids.css'
import { startFamily } from './family/parent.ts'

startPwa()
connectDisplays()
startFamily()
createRoot(document.getElementById('root')!).render(<App />)
