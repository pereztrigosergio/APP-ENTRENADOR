import { useState } from 'react'
import { supabase, type Profile } from '../lib/supabase'
import ClientLinks from './ClientLinks'
import { APP_VERSION } from '../version'
import { refreshApp } from '../lib/refresh'
import { downloadCsv } from '../lib/csv'
import { exportSets, myClients, myMeasures } from '../lib/api'
import { EXPORT_HEADER, exportRow, MEASURES, todayIso } from '../lib/helpers'

const ROLE_LABEL = { trainer: 'Entrenador', client: 'Cliente' } as const

export default function ProfileScreen({ profile, onOpen, onNews }: { profile: Profile; onOpen: (s: 'ejercicios' | 'datos' | 'progreso' | 'pagos') => void; onNews: () => void }) {
  const trainer = profile.role === 'trainer'
  const [exporting, setExporting] = useState(false)
  const [exportMsg, setExportMsg] = useState<string | null>(null)

  async function exportData(kind: 'sets' | 'measures') {
    setExporting(true); setExportMsg(null)
    try {
      if (kind === 'measures') {
        const rows = await myMeasures()
        await downloadCsv('mis-medidas-' + todayIso() + '.csv', [['Fecha', ...MEASURES.map(m => m.label + ' (' + m.unit + ')')], ...rows.map(r => [r.measured_on, ...MEASURES.map(m => r[m.key])])])
      } else if (trainer) {
        const clients = (await myClients()).filter(c => c.status === 'accepted')
        const out: (string | number | boolean | null)[][] = [['Cliente', ...EXPORT_HEADER]]
        for (const c of clients) for (const r of await exportSets(c.client_id)) out.push([c.name, ...exportRow(r)])
        await downloadCsv('datos-clientes-' + todayIso() + '.csv', out)
      } else {
        const rows = await exportSets(null)
        await downloadCsv('mis-entrenos-' + todayIso() + '.csv', [EXPORT_HEADER, ...rows.map(exportRow)])
      }
      setExportMsg('Listo. Ábrelo con Excel o Numbers.')
    } catch (e) {
      setExportMsg('No se pudo descargar: ' + (e as Error).message)
    } finally {
      setExporting(false)
    }
  }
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
          <span><b>{trainer ? 'Mis ejercicios' : 'Mis datos y medidas'}</b><small>{trainer ? 'Tu biblioteca de ejercicios' : 'Tu ficha, privacidad y medidas corporales'}</small></span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
        {trainer && (
          <button className="menurow" onClick={() => onOpen('pagos')}>
            <span><b>Pagos</b><small>Quién te ha pagado, con fecha y cantidad</small></span>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        )}
        <button className="menurow" disabled={exporting} onClick={() => exportData('sets')}>
          <span><b>{trainer ? 'Descargar datos de mis clientes' : 'Descargar mis entrenos'}</b><small>Archivo para Excel, con todo el historial</small></span>
        </button>
        {!trainer && (
          <button className="menurow" disabled={exporting} onClick={() => exportData('measures')}>
            <span><b>Descargar mis medidas</b><small>Archivo para Excel</small></span>
          </button>
        )}
        <button className="menurow" onClick={() => void refreshApp()}><b>Actualizar la app</b> (no borra nada)</button>
        <button className="menurow out" onClick={() => supabase.auth.signOut()}><b>Salir</b></button>
      </div>
      {exportMsg && <p className="msg info" role="status" style={{ marginTop: 12 }}>{exportMsg}</p>}
      <p className="hint" style={{ textAlign: 'center', marginTop: 24 }}>
        Fotos de ejercicios: <a href="https://github.com/yuhonas/free-exercise-db" rel="nofollow noreferrer" target="_blank">free-exercise-db</a> y datos de ejercicios por <a href="https://repdb.co" rel="nofollow noreferrer" target="_blank">RepDB (repdb.co)</a>.<br />
        Versión {APP_VERSION} · <button className="link" style={{ margin: 0 }} onClick={onNews}>Ver novedades</button>
      </p>
    </>
  )
}
