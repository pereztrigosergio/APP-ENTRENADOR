// Al publicar una actualización: sube APP_VERSION y añade una entrada ARRIBA en CHANGELOG.
// El aviso de novedades sale una sola vez por dispositivo y versión.
export const APP_VERSION = '1.37'

export type Note = { text: string; for?: 'trainer' | 'client' }
export type Release = { version: string; date: string; notes: Note[] }

export const CHANGELOG: Release[] = [
  {
    version: '1.37',
    date: '23 dic 2026',
    notes: [
      { text: 'Nuevo apartado «Pagos» (en tu Perfil): apuntas cada pago con fecha, cantidad y el mes que cubre, y ves de un vistazo quién ha pagado y quién no. Las parejas y tríos con oferta se juntan y se apunta un solo pago.', for: 'trainer' }
    ]
  },
  {
    version: '1.36',
    date: '23 dic 2026',
    notes: [
      { text: 'Nueva pestaña «Yo»: te programas tus semanas y sesiones (con bloques, plantillas y todo) y entrenas como un cliente, con tu progreso. No cuenta como cliente y no aparece en tu lista de clientes.', for: 'trainer' }
    ]
  },
  {
    version: '1.35',
    date: '22 dic 2026',
    notes: [
      { text: 'Programar por bloques: en cada sesión, «+ Añadir bloque». Eliges la pauta una vez (series o rondas, tiempo o repeticiones, carga) y los ejercicios del bloque la comparten. Puedes editar la pauta de todo el bloque a la vez, añadir ejercicios y deshacerlo.', for: 'trainer' },
      { text: 'Las sesiones con bloques muestran al cliente cada bloque con su pauta.', for: 'client' }
    ]
  },
  {
    version: '1.34',
    date: '22 dic 2026',
    notes: [
      { text: 'Biblioteca con fotos: añadidos McGill Curl-Up, Bird-Dog, halos con kettlebell, leñadores, paseo del granjero unilateral, elevaciones de pelvis en paralelas y crunch colgado. Plancha lateral y paseo del granjero ya estaban.', for: 'trainer' }
    ]
  },
  {
    version: '1.33',
    date: '20 dic 2026',
    notes: [
      { text: '«Ver como cliente» ahora muestra la pantalla real del cliente: sus semanas y sesiones, los kilos, y al abrir una sesión, cómo la ve y cómo empieza. Puedes elegir la semana. No guarda nada.', for: 'trainer' }
    ]
  },
  {
    version: '1.32',
    date: '20 dic 2026',
    notes: [
      { text: 'Las semanas que repites y las sesiones que duplicas quedan marcadas para siempre como copia. Se ve si siguen «sin cambios» o «modificadas», en el calendario y dentro de la semana.', for: 'trainer' }
    ]
  },
  {
    version: '1.31',
    date: '20 dic 2026',
    notes: [
      { text: 'Toca la foto de un ejercicio (en tu biblioteca, al elegir o dentro de una sesión) para ampliarla y ver cómo se hace.', for: 'trainer' },
      { text: 'Al editar un ejercicio, si tocas fuera de la ventana se guardan los cambios y se cierra (si no has cambiado nada, solo se cierra).', for: 'trainer' },
      { text: 'En el calendario, cada semana que es copia de otra anterior lo indica: «Duplicada de la semana N».', for: 'trainer' }
    ]
  },
  {
    version: '1.30',
    date: '20 dic 2026',
    notes: [
      { text: 'Fotos de los ejercicios en tu biblioteca, al elegir ejercicios y dentro de cada sesión. Toca la foto grande al editar un ejercicio para ver todas.', for: 'trainer' },
      { text: 'Se ve cuál es la última semana programada (con botón para ir a ella) y si hay semanas después de la que tienes abierta.', for: 'trainer' },
      { text: 'Las sesiones duplicadas llevan la marca «Duplicada de…».', for: 'trainer' },
      { text: 'Si cambias un ejercicio, el historial de lo que hizo el cliente se mantiene con el ejercicio que de verdad hizo.', for: 'trainer' }
    ]
  },
  {
    version: '1.29',
    date: '20 dic 2026',
    notes: [
      { text: 'Al editar un ejercicio de una sesión, nuevo botón «Cambiar ejercicio»: cambias el ejercicio sin quitarlo y añadir otro; se mantienen series, repeticiones, kilos y nota.', for: 'trainer' }
    ]
  },
  {
    version: '1.28',
    date: '20 dic 2026',
    notes: [
      { text: 'Nuevo en cada cliente: botón «Ver como cliente». Muestra las semanas, sesiones y ejercicios que realmente le llegan (solo lectura).', for: 'trainer' },
      { text: 'Botón «Actualizar (no borra nada)» para recargar la app sin perder entrenos ni datos.' }
    ]
  },
  {
    version: '1.27',
    date: '20 dic 2026',
    notes: [
      { text: 'Arreglado: una sesión sin fecha se abría en blanco. Ahora siempre sale la lista de ejercicios y el botón «Empezar entrenamiento».', for: 'client' },
      { text: 'Si hay internet pero el servidor rechaza guardar, ahora se muestra el motivo real en vez de parecer un fallo de conexión.', for: 'client' }
    ]
  },
  {
    version: '1.26',
    date: '18 dic 2026',
    notes: [
      { text: 'El cliente recibe todas las semanas que le has mostrado, sin filtros de fechas. Arriba de su pantalla de entrenos se ve cuántas semanas y sesiones le han llegado.', for: 'client' },
      { text: 'Las sesiones son semanales y se pueden hacer cualquier día: ya no se habla de «hoy toca».', for: 'client' }
    ]
  },
  {
    version: '1.25',
    date: '18 dic 2026',
    notes: [
      { text: 'Ahora ves siempre todas tus sesiones pendientes en una lista, estén en el mes que estén, y las sesiones se ordenan por la semana en que están programadas.', for: 'client' },
      { text: 'Si un ejercicio tiene algún dato raro, ya no deja la pantalla en blanco: solo ese ejercicio avisa y el resto funciona.', for: 'client' },
      { text: 'La app se actualiza sola cuando hay una versión nueva.', for: 'client' }
    ]
  },
  {
    version: '1.24',
    date: '18 dic 2026',
    notes: [
      { text: 'Si algo falla, ya no se queda la pantalla en blanco: sale qué ha pasado y un botón «Actualizar la app». También puedes deslizar hacia abajo para actualizar.', for: 'client' },
      { text: 'Quitada la pantalla de «clientes que han entrenado hoy».', for: 'trainer' },
      { text: 'Puedes cambiar la fecha de una sesión. Editar una sesión ya hecha no cambia su fecha ni cuenta como entrenamiento de hoy.', for: 'trainer' },
      { text: 'Los errores muestran el motivo real, no «comprueba tu conexión». Lo de la semana anterior se ve como 12x50kg.', for: 'trainer' }
    ]
  },
  {
    version: '1.23',
    date: '17 dic 2026',
    notes: [
      { text: 'Los ejercicios cambiados se ven de un vistazo: el original tachado y el que hizo el cliente al lado, y en la lista de sesiones aparece «Cambiado: original → hecho».', for: 'trainer' }
    ]
  },
  {
    version: '1.22',
    date: '17 dic 2026',
    notes: [
      { text: 'Si el cliente cambia un ejercicio, lo ves marcado como «CAMBIADO» con el ejercicio programado, y en la lista de sesiones aparece cuántos ha cambiado.', for: 'trainer' },
      { text: 'Al editar una sesión puedes cambiar el ejercicio que hizo el cliente o volver al programado. El original se conserva.', for: 'trainer' },
      { text: 'Si cambias un ejercicio, la sesión te lo recuerda y puedes volver al programado con un toque.', for: 'client' }
    ]
  },
  {
    version: '1.21',
    date: '17 dic 2026',
    notes: [
      { text: 'Puedes corregir las repeticiones y los kilos de una sesión ya hecha: en el detalle de la sesión, «Editar repeticiones y kilos».', for: 'trainer' },
      { text: 'Puedes corregir una sesión ya terminada: pulsa «Hecha · editar», cambia repeticiones o kilos y vuelve atrás para guardar.', for: 'client' },
      { text: 'La versión de la app aparece también en la pantalla de acceso y en Perfil.', for: 'trainer' },
      { text: 'La versión de la app aparece también en la pantalla de acceso y en Perfil.', for: 'client' }
    ]
  },
  {
    version: '1.20',
    date: '17 dic 2026',
    notes: [
      { text: 'En sesiones antiguas donde el cliente marcó la serie pero no anotó kilos, ahora ves «sin kilos anotados» junto a los kilos que programaste.', for: 'trainer' }
    ]
  },
  {
    version: '1.19',
    date: '17 dic 2026',
    notes: [
      { text: 'Ejercicios por tiempo (plancha 30 s) y por intervalos (30 s de trabajo / 15 s de descanso, en rondas). El cliente tiene un cronómetro con sonido y vibración que marca las series solo.', for: 'trainer' },
      { text: 'Superseries (A1, A2…), serie descendente, rest-pause y hasta el fallo, con su explicación para el cliente.', for: 'trainer' },
      { text: 'Cada ejercicio puede ser con kilos, peso corporal, peso corporal + kilos extra o goma.', for: 'trainer' },
      { text: 'Verás las superseries, los métodos y los ejercicios por tiempo con su cronómetro, y no te pedirá kilos en peso corporal o goma.', for: 'client' }
    ]
  },
  {
    version: '1.18',
    date: '16 dic 2026',
    notes: [
      { text: 'Las sesiones se mueven de orden agarrándolas por las tres rayitas, como los ejercicios. Mientras arrastras, se pliegan todas para verlas juntas.', for: 'trainer' },
      { text: 'Nuevo «Borrar varios» en Ejercicios: marca los que quieras, o «los que no tienen foto», y bórralos de una vez. Los que estén en uso se conservan.', for: 'trainer' },
      { text: 'Quitado el botón «Biblioteca básica»: ahora se usa la biblioteca con fotos.', for: 'trainer' },
      { text: 'Al marcar una serie vacía, se rellena con lo programado o con lo de la última vez, para que siempre haya kilos. Al terminar, te avisa si hay series hechas sin kilos.', for: 'client' }
    ]
  },
  {
    version: '1.17',
    date: '16 dic 2026',
    notes: [
      { text: 'Al programar, bajo cada ejercicio ves la pauta de la semana anterior y lo que hizo el cliente (kilos y repeticiones).', for: 'trainer' },
      { text: 'Las sesiones tienen un botón claro «Plegar / Desplegar» y arriba «Plegar todas / Desplegar todas». Plegadas, se ven los ejercicios que llevan.', for: 'trainer' },
      { text: 'Nuevo botón en Ejercicios: «Añadir toda la biblioteca con fotos».', for: 'trainer' },
      { text: 'Al escribir repeticiones o kilos en una serie, se marca sola como hecha.', for: 'client' }
    ]
  },
  {
    version: '1.16',
    date: '16 dic 2026',
    notes: [
      { text: 'Progreso más sencillo: una sola pantalla con la semana o el mes, con sesiones hechas, series y kilos movidos, la lista de sesiones y el reparto por músculo.', for: 'trainer' },
      { text: 'Ahora ves los kilos y repeticiones de cada serie aunque el cliente olvidara marcar el ✓. Al terminar la sesión, lo que ha escrito cuenta como hecho.', for: 'trainer' }
    ]
  },
  {
    version: '1.15',
    date: '16 dic 2026',
    notes: [
      { text: 'Nueva «Biblioteca con fotos»: más de 450 ejercicios en español, con fotos de cómo se hacen. Añádelos a tu lista con un toque.', for: 'trainer' },
      { text: 'En tus ejercicios, «Ver cómo se hace» enseña las fotos y busca el vídeo en YouTube.', for: 'trainer' },
      { text: 'Dentro de cada ejercicio del entrenamiento hay un botón «Ver cómo se hace» con fotos y vídeos.', for: 'client' }
    ]
  },
  {
    version: '1.14',
    date: '15 dic 2026',
    notes: [
      { text: 'La app ya abre y funciona sin conexión: puedes entrenar, terminar la sesión y se envía sola cuando vuelva la señal.', for: 'client' },
      { text: 'Puedes hacer varias sesiones el mismo día. Al entrenar una sesión, queda registrada con el día de hoy aunque la tuvieras apuntada para otro día.', for: 'client' },
      { text: 'Todas las sesiones tienen el botón «Entrenar», sin tener que elegir día antes.', for: 'client' }
    ]
  },
  {
    version: '1.13',
    date: '15 dic 2026',
    notes: [
      { text: 'En cada sesión, el resumen de series muestra todos los grupos musculares (antes solo salían tres y se quedaba fuera, por ejemplo, el core).', for: 'trainer' }
    ]
  },
  {
    version: '1.12',
    date: '15 dic 2026',
    notes: [
      { text: 'Al borrar una sesión, quitar un ejercicio o guardar cambios ya no te saca a la pantalla anterior. El botón «atrás» del móvil cierra solo la ventana que tienes encima.', for: 'trainer' }
    ]
  },
  {
    version: '1.11',
    date: '15 dic 2026',
    notes: [
      { text: 'Ahora puedes terminar y guardar el entrenamiento aunque no haya conexión: se guarda en el móvil y se envía solo cuando vuelva la señal.', for: 'client' },
      { text: 'Si has hecho otro ejercicio distinto al programado, elígelo de la lista completa.', for: 'client' },
      { text: 'Cada ejercicio muestra de qué grupo muscular es.', for: 'client' },
      { text: 'Cada ejercicio muestra de qué grupo muscular es.', for: 'trainer' },
      { text: 'Puedes mover las sesiones de orden con las flechas ▲ ▼ y la pantalla se queda donde estabas.', for: 'trainer' }
    ]
  },
  {
    version: '1.10',
    date: '14 dic 2026',
    notes: [
      { text: 'En el Resumen del progreso ves el volumen total (series y kilos) de la semana y del mes.', for: 'trainer' }
    ]
  },
  {
    version: '1.9',
    date: '14 dic 2026',
    notes: [
      { text: 'El Calendario del progreso sigue ahí: ves de un vistazo qué días ha entrenado cada cliente y, al tocar un día, lo que hizo.', for: 'trainer' }
    ]
  },
  {
    version: '1.8',
    date: '14 dic 2026',
    notes: [
      { text: 'En Clientes, una tarjeta «Hoy» te dice quién ha entrenado hoy y quién va retrasado esta semana.', for: 'trainer' },
      { text: 'Plantillas: guarda una sesión como plantilla y añádela a cualquier semana o cliente con un toque.', for: 'trainer' },
      { text: 'Las semanas en borrador se ven con un aviso claro arriba.', for: 'trainer' },
      { text: '«Mis datos» y «Medidas corporales» están ahora en una sola pantalla.', for: 'client' },
      { text: 'Si te quedas sin conexión mientras entrenas, un aviso te dice que tus series se guardan en el móvil.', for: 'client' }
    ]
  },
  {
    version: '1.7',
    date: '14 dic 2026',
    notes: [
      { text: 'Si se corta la señal mientras entrenas, tus series se guardan en el móvil y no se pierden. Se envían al entrenador cuando vuelvas a entrar.', for: 'client' }
    ]
  },
  {
    version: '1.6',
    date: '14 dic 2026',
    notes: [
      { text: 'Al guardar un ejercicio, te quedas en la semana que estabas programando: ya no vuelve a la pantalla anterior.', for: 'trainer' }
    ]
  },
  {
    version: '1.5',
    date: '10 dic 2026',
    notes: [
      { text: 'Volver atrás es igual en toda la app: arriba a la izquierda, con el nombre de dónde vuelves, y una línea que te dice dónde estás.' },
      { text: 'En las ventanas de edición, Cancelar y Guardar están siempre arriba, y te avisa si cierras con cambios sin guardar.', for: 'trainer' },
      { text: 'Aparece «Guardado ✓» cuando se guarda un cambio, y «Cargando…» mientras llegan los datos.' },
      { text: 'En Entrenos, una tarjeta «Hoy toca» con un botón para empezar la sesión.', for: 'client' },
      { text: 'La app recuerda en qué pestaña y mes estabas dentro de cada cliente.', for: 'trainer' }
    ]
  },
  {
    version: '1.4',
    date: '9 dic 2026',
    notes: [
      { text: 'Programar por meses: cada semana tiene sus fechas (7 – 13 dic), con su estado y un resumen. Ya no hay «S1, S2…».', for: 'trainer' },
      { text: 'Repite una semana en las próximas 1, 2, 3 o 4 de un toque, y duplica sesiones dentro de la misma semana.', for: 'trainer' },
      { text: 'Reordena los ejercicios arrastrándolos desde las tres rayitas.', for: 'trainer' },
      { text: 'Tus sesiones se organizan por semanas con fechas, y eliges el día de cada una dentro de su semana.', for: 'client' }
    ]
  },
  {
    version: '1.3',
    date: '8 dic 2026',
    notes: [
      { text: 'Al programar ves las series de cada sesión y el volumen por músculo de la semana, que se actualiza según añades ejercicios.', for: 'trainer' },
      { text: 'Cambia series, repeticiones y kilos directamente en cada ejercicio, sin abrirlo.', for: 'trainer' },
      { text: 'Al añadir un ejercicio sale con lo último que le pusiste a ese cliente (series, repeticiones y kilos), o con las series y repeticiones habituales de ese ejercicio.', for: 'trainer' }
    ]
  },
  {
    version: '1.2',
    date: '8 dic 2026',
    notes: [
      { text: 'Ya puedes usar la app desde el ordenador: menú a la izquierda, pantallas más anchas y la tecla Esc para volver atrás.' }
    ]
  },
  {
    version: '1.1',
    date: '6 dic 2026',
    notes: [
      { text: '¿Has olvidado tu contraseña? Ahora puedes cambiarla desde la pantalla de entrar: te llega un enlace al correo.' },
      { text: 'En Perfil puedes descargar tus datos en un archivo para Excel.' }
    ]
  },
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
