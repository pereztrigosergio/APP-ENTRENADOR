// Ejercicios de core añadidos aparte de la biblioteca principal (free-exercise-db).
// Fotos: RepDB (repdb.co, uso gratuito en apps con atribución) y free-exercise-db (dominio público).
// Mismo formato que REFLIB: [id, nombre, grupo principal, grupos secundarios, nº de fotos]
const REPDB = 'https://raw.githubusercontent.com/RepDB/exercise-dataset/main/images/flat/'
const FREE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'

export const REFLIB_EXTRA: [string, string, string, string[], number][] = [
  ['extra_mcgill_curl_up', 'McGill Curl-Up', 'core', [], 0],
  ['extra_bird_dog', 'Bird-Dog', 'core', ['lumbares', 'gluteos'], 3],
  ['extra_kettlebell_halo', 'Halos con kettlebell', 'hombros', ['core'], 2],
  ['extra_woodchoppers', 'Leñadores (woodchoppers)', 'core', ['hombros'], 2],
  ['extra_suitcase_carry', 'Paseo del granjero unilateral (suitcase carry)', 'antebrazo', ['trapecio', 'core'], 1],
  ['extra_captains_chair', 'Elevaciones de pelvis en paralelas (silla del capitán)', 'core', ['antebrazo'], 2],
  ['extra_hanging_knee_raise', 'Crunch colgado en barra (elevación de rodillas)', 'core', ['antebrazo'], 2]
]

/** Fotos de las entradas anteriores (direcciones completas). */
export const EXTRA_IMGS: Record<string, string[]> = {
  extra_bird_dog: ['bird-dog-start', 'bird-dog-peak', 'bird-dog-hold-main'].map(x => REPDB + x + '.webp'),
  extra_kettlebell_halo: ['kettlebell-halo-start', 'kettlebell-halo-peak'].map(x => REPDB + x + '.webp'),
  extra_woodchoppers: [0, 1].map(n => FREE + 'Standing_Cable_Wood_Chop/' + n + '.jpg'),
  extra_suitcase_carry: [REPDB + 'suitcase-carry-main.webp'],
  extra_captains_chair: ['captains-chair-knee-raise-start', 'captains-chair-knee-raise-peak'].map(x => REPDB + x + '.webp'),
  extra_hanging_knee_raise: ['hanging-knee-raise-start', 'hanging-knee-raise-peak'].map(x => REPDB + x + '.webp')
}

/** Otros nombres que usan la foto de un ejercicio que ya está en la biblioteca principal. */
export const EXTRA_ALIASES: [string, string][] = [
  ['Plancha lateral (side plank)', 'Side_Bridge'],
  ['Side plank', 'Side_Bridge']
]
