import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function ResetPasswordScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres')
    if (password !== confirm) return setError('Las contraseñas no coinciden')
    setBusy(true)
    const { error: err } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (err) return setError('No se pudo cambiar la contraseña: ' + err.message)
    history.replaceState(null, '', location.pathname)
    onDone()
  }

  return (
    <main className="screen">
      <h1 className="brand">Nueva contraseña</h1>
      <p className="lead">Escribe la contraseña nueva para tu cuenta.</p>
      <form onSubmit={submit} className="form">
        <label>Contraseña nueva
          <span className="pwd">
            <input type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
            <button type="button" className="small" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Ocultar' : 'Mostrar'}</button>
          </span>
        </label>
        <label>Repite la contraseña
          <input type={show ? 'text' : 'password'} value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" />
        </label>
        {error && <p className="msg error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>Guardar contraseña</button>
      </form>
    </main>
  )
}
