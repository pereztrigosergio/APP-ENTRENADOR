import type { ReactNode } from 'react'

/** Barra superior común de las pantallas interiores: siempre «‹ destino» a la izquierda, en el mismo sitio. */
export default function TopBar({ back, onBack, right }: { back: string; onBack: () => void; right?: ReactNode }) {
  return (
    <div className="topbar">
      <button className="backbtn" onClick={onBack} aria-label={'Volver a ' + back}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        <span>{back}</span>
      </button>
      {right}
    </div>
  )
}
