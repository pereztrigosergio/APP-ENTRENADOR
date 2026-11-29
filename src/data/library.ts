import { fold } from '../lib/helpers'

// Biblioteca básica: [nombre, grupo principal, grupos secundarios, nombre anterior (para renombrar)]
export const LIBRARY: [string, string, string[], string?][] = [
  // Pecho
  ['Press de banca con barra', 'pecho', ['triceps', 'hombros']],
  ['Press de banca inclinado con barra', 'pecho', ['hombros', 'triceps']],
  ['Press de banca declinado con barra', 'pecho', ['triceps']],
  ['Press de banca con mancuernas', 'pecho', ['triceps', 'hombros']],
  ['Press inclinado con mancuernas', 'pecho', ['hombros', 'triceps']],
  ['Press de pecho en máquina', 'pecho', ['triceps', 'hombros']],
  ['Aperturas con mancuernas', 'pecho', ['hombros']],
  ['Aperturas en polea (cruces)', 'pecho', ['hombros']],
  ['Aperturas en máquina (peck deck)', 'pecho', ['hombros']],
  ['Fondos en paralelas (pecho)', 'pecho', ['triceps', 'hombros']],
  ['Flexiones', 'pecho', ['triceps', 'hombros', 'core']],
  ['Pullover con mancuerna', 'pecho', ['dorsales', 'triceps']],
  // Dorsales (codos pegados al cuerpo)
  ['Dominadas', 'dorsales', ['espalda_alta', 'biceps']],
  ['Dominadas supinas (codos pegados)', 'dorsales', ['biceps'], 'Dominadas supinas'],
  ['Dominadas agarre neutro (codos pegados)', 'dorsales', ['biceps']],
  ['Jalón al pecho', 'dorsales', ['espalda_alta', 'biceps']],
  ['Jalón agarre cerrado (codos pegados)', 'dorsales', ['biceps'], 'Jalón con agarre neutro'],
  ['Jalón supino (codos pegados)', 'dorsales', ['biceps']],
  ['Remo en polea baja agarre neutro (codos pegados)', 'dorsales', ['biceps', 'espalda_alta'], 'Remo en polea baja'],
  ['Remo con mancuerna a una mano (codo pegado)', 'dorsales', ['biceps', 'espalda_alta'], 'Remo con mancuerna a una mano'],
  ['Remo con barra agarre supino (codos pegados)', 'dorsales', ['biceps', 'lumbares']],
  ['Remo en máquina agarre neutro (codos pegados)', 'dorsales', ['biceps', 'espalda_alta']],
  ['Pullover en polea', 'dorsales', ['triceps']],
  // Espalda alta (codos a 45°)
  ['Remo con barra (codos a 45°)', 'espalda_alta', ['dorsales', 'biceps', 'lumbares', 'trapecio'], 'Remo con barra'],
  ['Remo Pendlay (codos a 45°)', 'espalda_alta', ['dorsales', 'biceps', 'lumbares'], 'Remo Pendlay'],
  ['Remo en barra T (codos a 45°)', 'espalda_alta', ['dorsales', 'biceps', 'trapecio'], 'Remo en barra T'],
  ['Remo en máquina (codos a 45°)', 'espalda_alta', ['dorsales', 'biceps', 'trapecio'], 'Remo en máquina'],
  ['Remo en polea baja agarre ancho (codos a 45°)', 'espalda_alta', ['dorsales', 'biceps']],
  ['Remo invertido (codos a 45°)', 'espalda_alta', ['dorsales', 'biceps']],
  ['Remo con mancuernas inclinado (codos a 45°)', 'espalda_alta', ['dorsales', 'biceps', 'trapecio']],
  ['Face pull', 'espalda_alta', ['hombros', 'trapecio']],
  // Trapecios
  ['Encogimientos con barra', 'trapecio', ['antebrazo']],
  ['Encogimientos con mancuernas', 'trapecio', ['antebrazo']],
  // Lumbares y cadena posterior
  ['Hiperextensiones', 'lumbares', ['gluteos', 'isquios']],
  ['Superman', 'lumbares', ['gluteos']],
  ['Buenos días', 'isquios', ['gluteos', 'lumbares']],
  ['Peso muerto convencional', 'gluteos', ['isquios', 'lumbares', 'espalda_alta', 'trapecio']],
  ['Peso muerto sumo', 'gluteos', ['aductores', 'isquios', 'cuadriceps', 'lumbares']],
  ['Peso muerto con barra hexagonal', 'cuadriceps', ['gluteos', 'isquios', 'trapecio']],
  // Hombros
  ['Press militar con barra', 'hombros', ['triceps', 'trapecio', 'core']],
  ['Press militar con mancuernas', 'hombros', ['triceps']],
  ['Press Arnold', 'hombros', ['triceps']],
  ['Press de hombros en máquina', 'hombros', ['triceps']],
  ['Elevaciones laterales con mancuernas', 'hombros', []],
  ['Elevaciones laterales en polea', 'hombros', []],
  ['Elevaciones frontales', 'hombros', ['pecho']],
  ['Pájaros con mancuernas', 'hombros', ['espalda_alta', 'trapecio']],
  ['Pájaros en máquina', 'hombros', ['espalda_alta', 'trapecio']],
  ['Remo al mentón', 'hombros', ['trapecio', 'biceps']],
  // Bíceps
  ['Curl con barra', 'biceps', ['antebrazo']],
  ['Curl con barra Z', 'biceps', ['antebrazo']],
  ['Curl con mancuernas alterno', 'biceps', ['antebrazo']],
  ['Curl martillo', 'biceps', ['antebrazo']],
  ['Curl en banco inclinado', 'biceps', []],
  ['Curl predicador', 'biceps', []],
  ['Curl en polea', 'biceps', []],
  ['Curl concentrado', 'biceps', []],
  // Tríceps
  ['Press francés', 'triceps', []],
  ['Extensión de tríceps en polea', 'triceps', []],
  ['Extensión de tríceps con cuerda', 'triceps', []],
  ['Extensión de tríceps sobre la cabeza con mancuerna', 'triceps', []],
  ['Extensión de tríceps sobre la cabeza en polea', 'triceps', []],
  ['Fondos en paralelas (tríceps)', 'triceps', ['pecho', 'hombros']],
  ['Fondos en banco', 'triceps', ['pecho', 'hombros']],
  ['Press de banca agarre cerrado', 'triceps', ['pecho', 'hombros']],
  ['Patada de tríceps', 'triceps', []],
  // Cuádriceps
  ['Sentadilla con barra', 'cuadriceps', ['gluteos', 'aductores', 'core']],
  ['Sentadilla frontal', 'cuadriceps', ['gluteos', 'core']],
  ['Sentadilla en máquina Smith', 'cuadriceps', ['gluteos']],
  ['Sentadilla goblet', 'cuadriceps', ['gluteos', 'core']],
  ['Sentadilla búlgara', 'cuadriceps', ['gluteos', 'aductores']],
  ['Sentadilla hack', 'cuadriceps', ['gluteos']],
  ['Sentadilla con salto', 'cuadriceps', ['gluteos', 'gemelos']],
  ['Prensa de piernas', 'cuadriceps', ['gluteos', 'aductores']],
  ['Extensión de cuádriceps', 'cuadriceps', []],
  ['Zancadas con mancuernas', 'cuadriceps', ['gluteos']],
  ['Zancadas caminando', 'cuadriceps', ['gluteos']],
  ['Subida al cajón', 'cuadriceps', ['gluteos']],
  // Isquiotibiales
  ['Curl femoral tumbado', 'isquios', ['gemelos']],
  ['Curl femoral sentado', 'isquios', ['gemelos']],
  ['Curl femoral de pie', 'isquios', []],
  ['Curl nórdico', 'isquios', ['gluteos']],
  ['Peso muerto rumano', 'isquios', ['gluteos', 'lumbares']],
  ['Peso muerto con piernas rígidas', 'isquios', ['gluteos', 'lumbares']],
  ['Peso muerto a una pierna', 'isquios', ['gluteos', 'core']],
  // Glúteos
  ['Hip thrust con barra', 'gluteos', ['isquios', 'aductores']],
  ['Hip thrust en máquina', 'gluteos', ['isquios']],
  ['Puente de glúteo', 'gluteos', ['isquios']],
  ['Patada de glúteo en polea', 'gluteos', ['isquios']],
  ['Patada de glúteo en máquina', 'gluteos', []],
  ['Abducción de cadera en máquina', 'gluteos', []],
  ['Abducción de cadera con banda', 'gluteos', []],
  ['Sentadilla sumo con mancuerna', 'gluteos', ['aductores', 'cuadriceps']],
  // Aductores
  ['Aducción de cadera en máquina', 'aductores', []],
  // Gemelos
  ['Elevación de gemelos de pie', 'gemelos', []],
  ['Elevación de gemelos sentado', 'gemelos', []],
  ['Elevación de gemelos en prensa', 'gemelos', []],
  ['Elevación de gemelos a una pierna', 'gemelos', []],
  // Core
  ['Plancha', 'core', ['hombros']],
  ['Plancha lateral', 'core', []],
  ['Crunch', 'core', []],
  ['Crunch en polea', 'core', []],
  ['Elevación de piernas colgado', 'core', ['antebrazo']],
  ['Elevación de piernas tumbado', 'core', []],
  ['Rueda abdominal', 'core', ['hombros', 'dorsales']],
  ['Russian twist', 'core', []],
  ['Bicicleta abdominal', 'core', []],
  ['Pallof press', 'core', []],
  ['Dead bug', 'core', []],
  ['Escaladores', 'core', ['hombros']],
  // Antebrazo
  ['Curl de muñeca', 'antebrazo', []],
  ['Curl de muñeca inverso', 'antebrazo', []],
  ['Curl inverso con barra', 'antebrazo', ['biceps']],
  ['Paseo del granjero', 'antebrazo', ['trapecio', 'core']],
  ['Colgarse de la barra', 'antebrazo', ['dorsales']],
  // Cardio
  ['Cinta de correr', 'cardio', []],
  ['Caminata', 'cardio', []],
  ['Bicicleta estática', 'cardio', ['cuadriceps']],
  ['Elíptica', 'cardio', []],
  ['Remo ergómetro', 'cardio', ['dorsales']],
  ['Comba', 'cardio', ['gemelos']],
  ['Escaladora', 'cardio', ['gluteos']],
  // Cuerpo completo
  ['Swing con kettlebell', 'gluteos', ['isquios', 'lumbares', 'core']],
  ['Burpees', 'cuerpo', []],
  ['Thruster', 'cuerpo', []],
  ['Cargada de potencia', 'cuerpo', []],
  ['Arrancada', 'cuerpo', []]
]

type ExerciseLike = { id: string; name: string; muscle_group: string | null; secondary_groups: string[] }
type Fields = { name: string; muscle_group: string; secondary_groups: string[] }

/** Qué hay que añadir y qué hay que actualizar (renombrar o cambiar grupos) para igualar la biblioteca. */
export function planSync(list: ExerciseLike[]): { add: Fields[]; update: { id: string; patch: Fields }[] } {
  const byName = new Map(list.map(x => [fold(x.name), x]))
  const add: Fields[] = []
  const update: { id: string; patch: Fields }[] = []
  for (const [name, g, s, was] of LIBRARY) {
    const patch = { name, muscle_group: g, secondary_groups: s }
    const ex = byName.get(fold(name)) ?? (was ? byName.get(fold(was)) : undefined)
    if (!ex) add.push(patch)
    else if (ex.name !== name || ex.muscle_group !== g || ex.secondary_groups.join() !== s.join()) update.push({ id: ex.id, patch })
  }
  return { add, update }
}
