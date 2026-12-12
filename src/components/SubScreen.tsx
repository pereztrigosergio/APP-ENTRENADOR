import type { ReactNode } from 'react'
import { useBackNav } from '../lib/useBackNav'
import TopBar from './TopBar'

export default function SubScreen({ back, onBack, children }: { back: string; onBack: () => void; children: ReactNode }) {
  useBackNav(onBack)
  return (
    <div className="slide">
      <TopBar back={back} onBack={onBack} />
      {children}
    </div>
  )
}
