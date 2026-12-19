import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// Sin zoom con los dedos (también en iOS)
document.addEventListener('gesturestart', e => e.preventDefault())

// Si hay una versión nueva de la app, se recarga sola una vez para no quedarse con la antigua
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller
  let reloaded = false
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload() } })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void navigator.serviceWorker.getRegistration().then(r => r?.update()) })
}

createRoot(document.getElementById('root')!).render(<App />)
