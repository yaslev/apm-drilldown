import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/nunito-sans'
import './tokens.css'
import './styles.css'
import { App } from './App'
import { PasswordGate } from './PasswordGate'
createRoot(document.getElementById('root')!).render(<StrictMode><PasswordGate><App /></PasswordGate></StrictMode>)
