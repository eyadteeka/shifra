import { createRoot } from 'react-dom/client'
import '@fontsource/lalezar/arabic-400.css'
import '@fontsource/lalezar/latin-400.css'
import '@fontsource-variable/readex-pro'
import './styles.css'
import App from './App.jsx'
import { wakeOnTouch } from './sound.js'

wakeOnTouch()

createRoot(document.getElementById('root')).render(<App />)
