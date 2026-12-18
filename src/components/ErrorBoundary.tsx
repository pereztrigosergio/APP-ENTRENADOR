import { Component, type ReactNode } from 'react'
import { APP_VERSION } from '../version'
import { refreshApp } from '../lib/refresh'

/** Si algo falla al dibujar la app, en vez de pantalla en blanco se ve qué ha pasado y se puede actualizar. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <main style={{ padding: 24, maxWidth: 480, margin: '0 auto' }}>
        <h1 className="brand">Entrenos</h1>
        <p className="msg error" role="alert">Algo ha fallado al mostrar esta pantalla.</p>
        <p className="muted small-text">Detalle: {this.state.error.message}</p>
        <p className="muted small-text">Versión {APP_VERSION}. Si has hecho un entrenamiento, no se pierde: está guardado en el móvil.</p>
        <div className="actions">
          <button className="btn btn-main" onClick={() => void refreshApp()}>Actualizar la app</button>
          <button className="btn" onClick={() => location.reload()}>Volver a intentar</button>
        </div>
      </main>
    )
  }
}
