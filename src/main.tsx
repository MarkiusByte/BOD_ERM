import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { StoreProvider } from '@/core/store'
import { createLocalStorageAdapter } from '@/core/storage/localStorageAdapter'
import { seedDB } from '@/core/seed'

// Cambiar este adaptador es todo lo necesario para usar otro almacenamiento
const storage = createLocalStorageAdapter()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <StoreProvider adapter={storage} initial={seedDB}>
        <App />
      </StoreProvider>
    </HashRouter>
  </StrictMode>,
)
