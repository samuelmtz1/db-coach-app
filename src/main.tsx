import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { startOffline } from './app/offline'
import { followOtherWindows } from './storage'
import { useBoardStore } from './store/boardStore'
import { useVerifyStore } from './store/verifyStore'
import './index.css'

// Lo que no se rehace con un toque: la Pizarra y las marcas.
followOtherWindows([useBoardStore, useVerifyStore])
startOffline()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
