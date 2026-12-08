import { useEffect, useState } from 'react'

/** Campo pequeño dentro de una fila: se edita directamente y se guarda al salir del campo o con Intro. */
export default function InlineField({ label, value, mode, placeholder, onCommit }: {
  label: string; value: string; mode: 'numeric' | 'decimal' | 'text'; placeholder?: string; onCommit: (v: string) => void
}) {
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  return (
    <label className="ifield">
      <span>{label}</span>
      <input inputMode={mode} value={v} placeholder={placeholder} aria-label={label}
        onChange={e => setV(e.target.value)}
        onBlur={() => { if (v !== value) onCommit(v) }}
        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} />
    </label>
  )
}
