import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { browserStorageEnv, requestPersistence } from './install/install.ts'
import './style/base.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Постоянное хранилище: без него Safari стирает данные сайта через 7 дней без визитов. Установленному приложению обычно разрешает.
void requestPersistence(browserStorageEnv())
