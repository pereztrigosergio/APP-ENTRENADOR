import { Component, type ReactNode } from 'react'

/** Si un ejercicio falla al mostrarse, el resto de la sesión sigue funcionando. */
export default class ItemBoundary extends Component<{ name: string; children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return <section className="ex"><p className="msg error" style={{ margin: 12 }}>No se ha podido mostrar «{this.props.name}» ({this.state.error.message}). Avisa a tu entrenador.</p></section>
  }
}
