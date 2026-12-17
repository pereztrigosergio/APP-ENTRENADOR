import { useEffect, useRef, useState } from 'react'
import { useBackNav } from '../lib/useBackNav'
import { fmtSecs } from '../lib/methods'

type Phase = { kind: 'work' | 'rest'; secs: number; round: number }

let audio: AudioContext | null = null
function beep(freq = 880, ms = 160) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    audio = audio ?? new Ctx()
    const o = audio.createOscillator(), g = audio.createGain()
    o.frequency.value = freq; g.gain.value = 0.2
    o.connect(g); g.connect(audio.destination)
    o.start(); o.stop(audio.currentTime + ms / 1000)
  } catch { /* sin sonido */ }
}
const buzz = (ms: number) => { try { navigator.vibrate?.(ms) } catch { /* nada */ } }

/** Cronómetro de trabajo y descanso. Avisa con sonido y vibración y marca cada ronda al terminar el trabajo. */
export default function TimerOverlay({ title, work, rest, rounds, onWorkDone, onClose }: {
  title: string; work: number; rest: number; rounds: number; onWorkDone: (round: number) => void; onClose: () => void
}) {
  const phases = useRef<Phase[]>([])
  if (phases.current.length === 0) {
    for (let r = 0; r < rounds; r++) {
      phases.current.push({ kind: 'work', secs: work, round: r })
      if (rest > 0 && r < rounds - 1) phases.current.push({ kind: 'rest', secs: rest, round: r })
    }
  }
  const [idx, setIdx] = useState(0)
  const [left, setLeft] = useState(work)
  const [running, setRunning] = useState(false)
  const endAt = useRef(0)
  const lastBeep = useRef(-1)
  const finished = idx >= phases.current.length
  useBackNav(onClose)

  useEffect(() => {
    if (!running || finished) return
    endAt.current = Date.now() + left * 1000
    let wake: { release: () => Promise<void> } | null = null
    ;(navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen').then(w => { wake = w }).catch(() => undefined)
    const t = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000))
      setLeft(remaining)
      if (remaining <= 3 && remaining > 0 && lastBeep.current !== remaining) { lastBeep.current = remaining; beep(660, 90) }
      if (remaining === 0) {
        const p = phases.current[idx]
        if (p.kind === 'work') onWorkDone(p.round)
        beep(1040, 350); buzz(300)
        lastBeep.current = -1
        const next = idx + 1
        setIdx(next)
        if (next < phases.current.length) setLeft(phases.current[next].secs)
        else setRunning(false)
      }
    }, 250)
    return () => { clearInterval(t); wake?.release().catch(() => undefined) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, idx, finished])

  const p = phases.current[Math.min(idx, phases.current.length - 1)]
  const isWork = !finished && p.kind === 'work'
  return (
    <div className="overlay" onClick={onClose}>
      <div className="dialog tall timer" role="dialog" aria-modal="true" aria-label="Cronómetro" onClick={e => e.stopPropagation()}>
        <h2>{title}</h2>
        {finished ? <p className="timer-phase">¡Hecho!</p> : (
          <>
            <p className="timer-phase" style={{ color: isWork ? 'var(--brand)' : 'var(--muted)' }}>{isWork ? 'TRABAJO' : 'DESCANSO'}</p>
            <p className="timer-time" aria-live="polite">{left}</p>
            <p className="muted" style={{ textAlign: 'center', margin: 0 }}>Ronda {p.round + 1} de {rounds} · {isWork ? fmtSecs(work) : fmtSecs(rest)}</p>
          </>
        )}
        <div className="actions end" style={{ marginTop: 16 }}>
          {!finished && <button className="btn btn-main" onClick={() => { if (!running) { beep(440, 60); lastBeep.current = -1 } setRunning(v => !v) }}>{running ? 'Pausar' : idx === 0 && left === work ? 'Empezar' : 'Seguir'}</button>}
          <button className="btn" onClick={onClose}>{finished ? 'Cerrar' : 'Salir'}</button>
        </div>
      </div>
    </div>
  )
}
