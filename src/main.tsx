import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// Sin zoom con los dedos (también en iOS)
document.addEventListener('gesturestart', e => e.preventDefault())

createRoot(document.getElementById('root')!).render(<App />)
