import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startAuthListener } from './app/store/useAuthStore'

// Firebase login status ని React render కంటే ముందే వినడం మొదలుపెట్టాలి
startAuthListener()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
