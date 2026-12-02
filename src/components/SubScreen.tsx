import type { ReactNode } from 'react'
import { useBackNav } from '../lib/useBackNav'

export default function SubScreen({ back, onBack, children }: { back: string; onBack: () => void; children: ReactNode }) {
  useBackNav(onBack)
  return (
    <div className="slide">
      <button className="link back" onClick={onBack}>← {back}</button>
      {children}
    </div>
  )
}
