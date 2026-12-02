import { useState } from 'react'
import { supabase, type Profile } from '../lib/supabase'
import ClientLinks from './ClientLinks'

const ROLE_LABEL = { trainer: 'Entrenador', client: 'Cliente' } as const

export default function ProfileScreen({ profile, onOpen }: { profile: Profile; onOpen: (s: 'ejercicios' | 'datos' | 'progreso') => void }) {
  const trainer = profile.role === 'trainer'
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.public_id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* si el navegador no permite copiar, el ID sigue visible */
    }
  }

  return (
    <>
      <h1 className="brand">Entrenos</h1>
      <section className="profile">
        <p className="hello">Hola, {profile.name}</p>
        <p className="role">{ROLE_LABEL[profile.role]}</p>
        <div className={`idcard ${profile.role}`}>
          <span className="idlabel">Tu ID</span>
          <span className="idvalue">{profile.public_id}</span>
          <button onClick={copy}>{copied ? 'Copiado' : 'Copiar ID'}</button>
        </div>
        <p className="hint">
          {profile.role === 'client'
            ? 'Pásale este ID a tu entrenador para que te añada.'
            : 'Para añadir a un cliente, pídele su ID y escríbelo en la pestaña Clientes.'}
        </p>
      </section>
      {!trainer && <ClientLinks />}
      <div className="menu">
        {!trainer && (
          <button className="menurow" onClick={() => onOpen('progreso')}>
            <span><b>Mi progreso</b><small>Gráficas de tus kilos y series</small></span>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        )}
        <button className="menurow" onClick={() => onOpen(trainer ? 'ejercicios' : 'datos')}>
          <span><b>{trainer ? 'Mis ejercicios' : 'Mis datos y privacidad'}</b><small>{trainer ? 'Tu biblioteca de ejercicios' : 'Elige qué ve tu entrenador'}</small></span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
        <button className="menurow out" onClick={() => supabase.auth.signOut()}><b>Salir</b></button>
      </div>
    </>
  )
}
