import { useEffect, useState } from 'react'
import { supabase, type Profile } from '../lib/supabase'
import { cacheGet, cacheSet } from '../lib/offline'
import type { ClientRow } from '../lib/helpers'
import ProfileScreen from './ProfileScreen'
import ClientsScreen from './ClientsScreen'
import MyDataScreen from './MyDataScreen'
import ExercisesScreen from './ExercisesScreen'
import ChartsPanel from './ChartsPanel'
import MeasuresScreen from './MeasuresScreen'
import SubScreen from '../components/SubScreen'
import WhatsNew from '../components/WhatsNew'
import Loading from '../components/Loading'
import { APP_VERSION } from '../version'
import ClientScreen from './ClientScreen'
import TrainingScreen from './TrainingScreen'
import SelfScreen from './SelfScreen'
import PaymentsScreen from './PaymentsScreen'

const ICONS: Record<string, string> = {
  clientes: 'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM21 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  ejercicios: 'M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12',
  perfil: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  inicio: 'M3 11l9-8 9 8M5 10v10h14V10',
  entrenos: 'M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 9h18M8 2v4M16 2v4',
  yo: 'M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12',
  datos: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 8h8M8 12h8M8 16h5'
}

type Tab = 'clientes' | 'entrenos' | 'yo' | 'perfil'
type Sub = 'ejercicios' | 'datos' | 'progreso' | 'pagos'

export default function Home({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab | null>(null)
  const [program, setProgram] = useState<ClientRow | null>(null)
  const [sub, setSub] = useState<Sub | null>(null)
  const [news, setNews] = useState(() => { try { return localStorage.getItem('entrenos.version') !== APP_VERSION } catch { return false } })
  const closeNews = () => { try { localStorage.setItem('entrenos.version', APP_VERSION) } catch { /* sin almacenamiento */ } setNews(false) }

  useEffect(() => {
    const fromCache = (detail?: string) => {
      const c = cacheGet<Profile>('profile')
      if (c && c.id === userId) setProfile(c)
      else setError('No se pudo cargar tu perfil' + (detail ? ' (' + detail.slice(0, 120) + ')' : '') + '. Cierra la app y ábrela otra vez.')
    }
    supabase.from('profiles').select('id, role, public_id, name').eq('id', userId).single()
      .then(({ data, error: err }) => {
        if (err || !data) fromCache(err?.message)
        else { cacheSet('profile', data); setProfile(data as Profile) }
      }, fromCache)
  }, [userId])

  if (error) {
    return (
      <main className="screen">
        <p className="msg error" role="alert">{error}</p>
        <button className="link" onClick={() => supabase.auth.signOut()}>Salir</button>
      </main>
    )
  }
  if (!profile) return <Loading />

  const trainer = profile.role === 'trainer'
  const tabs: [Tab, string][] = trainer
    ? [['clientes', 'Clientes'], ['yo', 'Yo'], ['perfil', 'Perfil']]
    : [['entrenos', 'Entrenos'], ['perfil', 'Perfil']]
  const active: Tab = tab ?? tabs[0][0]

  return (
    <>
      <main className="screen with-tabs">
        {sub ? (
          <SubScreen back="Perfil" onBack={() => setSub(null)}>
            {sub === 'ejercicios' && <ExercisesScreen />}
            {sub === 'pagos' && <PaymentsScreen />}
            {sub === 'datos' && (<><MyDataScreen userId={profile.id} /><MeasuresScreen userId={profile.id} /></>)}
            {sub === 'progreso' && (<><h1 className="brand">Mi progreso</h1><ChartsPanel clientId={null} /></>)}
          </SubScreen>
        ) : (
          <div key={active + (program ? 'p' : '')} className={program ? 'slide' : 'fade'}>
            {active === 'perfil' && <ProfileScreen profile={profile} onOpen={setSub} onNews={() => setNews(true)} />}
            {active === 'clientes' && !program && <ClientsScreen onOpen={setProgram} />}
            {active === 'clientes' && program && <ClientScreen row={program} onBack={() => setProgram(null)} />}
            {active === 'entrenos' && <TrainingScreen />}
            {active === 'yo' && <SelfScreen profile={profile} />}
          </div>
        )}
      </main>
      <nav className="tabbar" aria-label="Secciones">
        {tabs.map(([key, label]) => (
          <button key={key} aria-current={active === key ? 'page' : undefined} onClick={() => { setTab(key); setProgram(null); setSub(null) }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[key]} /></svg>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {news && <WhatsNew role={profile.role} onClose={closeNews} />}
    </>
  )
}
