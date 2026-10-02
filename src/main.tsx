import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { StoreProvider } from './state/store'
import { startUpdateWatch } from './state/updates'
import { requestPersistentStorage } from './state/persistence'
// The faces ship in the bundle rather than loading from Google Fonts. Fetched
// from a CDN, they reached the worker's cache only on a second visit, because
// the first page load requests them before the worker controls it; an app
// installed and opened offline before then fell back to system fonts.
// Bundled, they are precached with everything else on install.
import '@fontsource/instrument-sans/400.css'
import '@fontsource/instrument-sans/500.css'
import '@fontsource/instrument-sans/600.css'
import '@fontsource/instrument-sans/700.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './styles/app.css'

startUpdateWatch()
void requestPersistentStorage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
)
