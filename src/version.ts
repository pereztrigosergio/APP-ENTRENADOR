// Al publicar una actualización: sube APP_VERSION y añade una entrada ARRIBA en CHANGELOG.
// El aviso de novedades sale una sola vez por dispositivo y versión.
export const APP_VERSION = '1.0'

export type Note = { text: string; for?: 'trainer' | 'client' }
export type Release = { version: string; date: string; notes: Note[] }

export const CHANGELOG: Release[] = [
  {
    version: '1.0',
    date: '5 dic 2026',
    notes: [
      { text: 'Tus entrenos y registros ahora se ordenan por meses y, dentro de cada mes, por semanas con sus fechas.' },
      { text: 'Medidas corporales: apunta tu peso y medidas, con una explicación de cómo medirte. Tú decides si las ve tu entrenador.', for: 'client' },
      { text: 'Gráficas de tu evolución por ejercicio y de tus series por semana, en Perfil → Mi progreso.', for: 'client' },
      { text: 'Las series extra salen con los kilos que ya has puesto, y al terminar un ejercicio se abre el siguiente.', for: 'client' },
      { text: 'Programar es más rápido: buscador de ejercicios, botones − / + y las variantes se recuerdan para cada ejercicio.', for: 'trainer' },
      { text: 'Pestaña Resumen y Gráficas de cada cliente, con volumen por músculo, mejoras de fuerza y sus medidas corporales.', for: 'trainer' },
      { text: 'Biblioteca básica de ejercicios con dorsales, espalda alta y grupos secundarios.', for: 'trainer' }
    ]
  }
]
