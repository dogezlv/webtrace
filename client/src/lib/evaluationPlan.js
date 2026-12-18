/**
 * Plan de la prueba con usuarios: un escenario por tarea, criterios de éxito que se comprueban
 * solos a partir de la telemetría, y el cuestionario Likert del anexo 4.1 (Etapa A).
 */

const has = (events, type, pred = () => true) => events.some((e) => e.type === type && pred(e.data || {}))

export const SCENARIOS = [
  {
    task: 1,
    title: 'Crear la primera versión',
    scenario:
      'Eres estudiante y un cliente te pide la página de «Lumen Atelier», un estudio de lámparas artesanales. Debe tener navegación, portada, catálogo de piezas, testimonios y pie de página. No quieres gastar tiempo en una página que no se parezca a lo que pidió.',
    criteria: [
      { id: 'review', label: 'Revisó el encargo o la interpretación antes de generar', test: (ev) => has(ev, 'brief.reviewed') || has(ev, 'brief.prompt.viewed') },
      { id: 'generate', label: 'Generó una página con 4 bloques o más', test: (ev) => has(ev, 'generation.done', (d) => d.sections >= 4) },
    ],
    needsVersions: 0,
  },
  {
    task: 2,
    title: 'Revisar lo que generó la IA',
    scenario:
      'Antes de enseñársela al cliente quieres asegurarte de que la página tiene todo lo pedido, saber de dónde salió el catálogo y cómo está hecho, y que funcione en un celular.',
    criteria: [
      { id: 'select', label: 'Seleccionó un bloque para inspeccionarlo', test: (ev) => has(ev, 'inspect.select') },
      { id: 'code', label: 'Consultó el código de la página o de un bloque', test: (ev) => has(ev, 'inspect.code') },
      { id: 'mobile', label: 'Revisó la vista de móvil o tableta', test: (ev) => has(ev, 'viewport.changed', (d) => d.viewport !== 'desktop') },
    ],
    needsVersions: 1,
  },
  {
    task: 3,
    title: 'Ajustar sin romper',
    scenario:
      'Cambia la paleta a tonos cálidos y la fuente de los títulos a Cormorant Garamond, sin alterar el contenido. Después pide a la IA que el titular de la portada sea más corto, sin tocar los demás bloques.',
    criteria: [
      { id: 'style', label: 'Guardó un cambio de estilo como versión nueva', test: (ev) => has(ev, 'style.saved') },
      { id: 'font', label: 'Usó Cormorant Garamond en los títulos', test: (ev) => has(ev, 'style.saved', (d) => d.fontHeading === 'cormorant') },
      { id: 'block', label: 'Guardó un cambio en un solo bloque', test: (ev) => has(ev, 'block.applied') || has(ev, 'text.saved') },
    ],
    needsVersions: 1,
  },
  {
    task: 4,
    title: 'Volver a una versión anterior',
    scenario:
      'La última versión no te convence. Quieres entender en qué se diferencia de una anterior y retomar el trabajo desde esa, sin perder la actual.',
    criteria: [
      { id: 'compare', label: 'Comparó dos versiones', test: (ev) => has(ev, 'compare.opened') },
      {
        id: 'restore',
        label: 'Volvió a una versión anterior para continuar desde ella',
        test: (ev) => has(ev, 'version.continued', (d) => !d.isLeaf) || has(ev, 'version.selected', (d) => !d.isLeaf),
      },
    ],
    needsVersions: 3,
  },
  {
    task: 5,
    title: 'Combinar lo mejor de cada versión',
    scenario:
      'Te gusta la portada de una versión y el catálogo de otra. Crea una versión nueva que combine bloques de al menos dos versiones distintas.',
    criteria: [
      { id: 'pick', label: 'Tomó un bloque de otra versión', test: (ev) => has(ev, 'combine.pick', (d) => d.foreign) },
      { id: 'create', label: 'Creó la versión combinada', test: (ev) => has(ev, 'combine.created', (d) => d.foreign >= 1) },
    ],
    needsVersions: 3,
  },
]

export const ERROR_EVENTS = ['error', 'proposal.discarded', 'style.discarded', 'generation.cancelled']

export const PROFILES = [
  { id: 'primario', label: 'Primario · estudiante de Computación o frontend junior' },
  { id: 'secundario', label: 'Secundario · desarrollador full-stack que usa IA' },
  { id: 'terciario', label: 'Terciario · creador o diseñador sin formación técnica' },
]

export const EXPERIENCE = [
  { id: 'ninguna', label: 'Nunca ha usado IA para crear páginas' },
  { id: 'ocasional', label: 'La ha usado algunas veces' },
  { id: 'frecuente', label: 'La usa con frecuencia (v0, Bolt, ChatGPT…)' },
]

/** Single Ease Question (escala 1–7) tras cada tarea. */
export const SEQ_QUESTION = 'En general, ¿qué tan fácil o difícil fue esta tarea?'

/** Cuestionario del anexo 4.1 · escala de 1 (muy en desacuerdo) a 5 (muy de acuerdo). */
export const LIKERT = [
  {
    dimension: 'Sensación de control',
    items: [
      'Sentí que tenía el control directo sobre los cambios y la evolución del diseño de la página.',
      'Fue sencillo predecir qué elementos de la página cambiarían tras realizar una acción.',
      'Pude evitar que se alteraran componentes que ya consideraba terminados o aprobados.',
      'Sentí autonomía para decidir qué dirección visual o estructural tomar en cada momento.',
    ],
  },
  {
    dimension: 'Comprensión del proceso',
    items: [
      'Fue fácil comprender cómo y por qué se generó o modificó cada sección de la página.',
      'La interfaz me ayudó a tener una visión general clara del estado actual y de las variantes creadas.',
      'Me resultó sencillo identificar las diferencias entre una versión de la página y sus alternativas anteriores.',
      'Entendí claramente el impacto de mis instrucciones sobre la estructura y el estilo visual del sitio.',
    ],
  },
  {
    dimension: 'Trazabilidad y memoria de trabajo',
    items: [
      'Pude identificar con facilidad la instrucción de origen que dio lugar a un bloque o sección.',
      'Me resultó cómodo recuperar y retomar una versión o idea previa sin tener que reconstruirla mentalmente.',
      'La estructura visual de la herramienta redujo la necesidad de recordar pasos o decisiones pasadas.',
      'Fue intuitivo ramificar hacia una nueva alternativa de diseño sin temor a perder el trabajo previo.',
    ],
  },
  {
    dimension: 'Confianza y satisfacción',
    items: [
      'Sentí confianza al iterar y explorar nuevas ideas estéticas o de composición en la herramienta.',
      'El flujo de trabajo facilitó obtener un resultado cercano a mi intención original.',
    ],
  },
]

export const LIKERT_SCALE = ['Muy en desacuerdo', 'En desacuerdo', 'Neutral', 'De acuerdo', 'Muy de acuerdo']

export function likertItems() {
  let n = 0
  return LIKERT.flatMap((d) => d.items.map((text) => ({ n: ++n, dimension: d.dimension, text })))
}
