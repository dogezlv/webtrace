/** Encargo (Tarea 1): del formulario estructurado al texto que recibe la IA, y revisión de ambigüedades. */
import { SECTION_TYPES, SITE_KINDS, TONES, sectionMeta, paletteById, fontLabel } from '@/lib/presets.js'

export function emptyBrief() {
  return {
    siteName: '',
    kind: 'estudio',
    description: '',
    sections: ['nav', 'hero', 'catalog', 'testimonials', 'footer'],
    paletteId: 'papel',
    fontHeading: 'fraunces',
    fontBody: 'dm-sans',
    tone: 'calido',
    extra: '',
  }
}

/** Ejemplo del storyboard (Etapa A): Lumen Atelier. */
/** Encargos de ejemplo, uno por tipo de sitio, para empezar sin escribir desde cero. */
export const EXAMPLES = [
  {
    id: 'lumen',
    label: 'Lumen Atelier',
    kindLabel: 'Lámparas artesanales',
    siteName: 'Lumen Atelier',
    kind: 'estudio',
    description:
      'Estudio de lámparas artesanales hechas a mano en Lima. Queremos mostrar tres piezas (Sombra, Nido y Linaje) con su precio, contar que cada lámpara tarda tres semanas y que la gente pueda reservar una visita al taller.',
    sections: ['nav', 'hero', 'catalog', 'testimonials', 'booking', 'footer'],
    paletteId: 'papel',
    fontHeading: 'fraunces',
    fontBody: 'dm-sans',
    tone: 'calido',
    extra: 'El titular debe ser corto. El botón principal dice "Ver piezas".',
  },
  {
    id: 'grano',
    label: 'Grano Norte',
    kindLabel: 'Cafetería de especialidad',
    siteName: 'Grano Norte',
    kind: 'cafeteria',
    description:
      'Cafetería de especialidad en Barranco con café de Cajamarca tostado en casa. Mostrar la carta con precios (espresso, filtrados, postres), el horario y permitir reservar mesa para grupos.',
    sections: ['nav', 'hero', 'about', 'catalog', 'gallery', 'booking', 'footer'],
    paletteId: 'arcilla',
    fontHeading: 'cormorant',
    fontBody: 'inter',
    tone: 'calido',
    extra: 'Incluir que abrimos de 7:00 a 21:00 de lunes a sábado.',
  },
  {
    id: 'trama',
    label: 'Trama',
    kindLabel: 'Tienda de ropa',
    siteName: 'Trama',
    kind: 'tienda',
    description:
      'Tienda en línea de ropa de algodón pima hecha en Perú. Mostrar 6 prendas con precio y talla, envíos gratis desde S/ 150 y un botón claro para comprar.',
    sections: ['nav', 'hero', 'catalog', 'features', 'testimonials', 'cta', 'footer'],
    paletteId: 'bosque',
    fontHeading: 'space',
    fontBody: 'dm-sans',
    tone: 'sobrio',
    extra: 'El botón principal dice "Ver colección".',
  },
  {
    id: 'valeria',
    label: 'Valeria Ríos',
    kindLabel: 'Portafolio de diseño',
    siteName: 'Valeria Ríos · Diseño UX',
    kind: 'portafolio',
    description:
      'Portafolio de una diseñadora UX junior. Mostrar 4 proyectos con imagen y una frase de resultado, una breve biografía y un formulario para contactarla por trabajos freelance.',
    sections: ['nav', 'hero', 'gallery', 'about', 'testimonials', 'cta', 'footer'],
    paletteId: 'tinta',
    fontHeading: 'plex-serif',
    fontBody: 'inter',
    tone: 'sobrio',
    extra: 'Que se note que está disponible para proyectos desde marzo.',
  },
  {
    id: 'hackathon',
    label: 'Hack Lima 2026',
    kindLabel: 'Evento universitario',
    siteName: 'Hack Lima 2026',
    kind: 'evento',
    description:
      'Hackathon universitario de 36 horas el 14 y 15 de marzo. Mostrar fecha, lugar, premios, agenda por bloques, patrocinadores y un formulario de inscripción por equipos de 3 a 5 personas.',
    sections: ['nav', 'hero', 'features', 'gallery', 'booking', 'footer'],
    paletteId: 'violeta',
    fontHeading: 'space',
    fontBody: 'inter',
    tone: 'energico',
    extra: 'Cuenta regresiva o fecha muy visible en la portada.',
  },
  {
    id: 'notaflow',
    label: 'NotaFlow',
    kindLabel: 'App para estudiantes',
    siteName: 'NotaFlow',
    kind: 'producto',
    description:
      'App que convierte los apuntes de clase en tarjetas de repaso. Explicar 3 funciones principales, mostrar el plan gratis y el plan Pro (S/ 12 al mes) y un botón para descargarla.',
    sections: ['nav', 'hero', 'features', 'testimonials', 'cta', 'footer'],
    paletteId: 'oceano',
    fontHeading: 'dm-sans',
    fontBody: 'inter',
    tone: 'energico',
    extra: 'El botón principal dice "Probar gratis".',
  },
]

export function exampleBrief(id = 'lumen') {
  const { id: _id, label, kindLabel, ...brief } = EXAMPLES.find((e) => e.id === id) || EXAMPLES[0]
  return { ...brief, sections: [...brief.sections] }
}

export function composePrompt(brief) {
  const kind = SITE_KINDS.find((k) => k.id === brief.kind)?.label || brief.kind
  const tone = TONES.find((t) => t.id === brief.tone)
  const blocks = brief.sections
    .map((type, i) => `${i + 1}. ${type} (${sectionMeta(type).name}: ${sectionMeta(type).hint})`)
    .join('\n')
  const lines = [
    `Sitio: ${brief.siteName || 'Sin nombre'} — ${kind}.`,
    `Propósito: ${brief.description || 'Sin descripción.'}`,
    `Bloques, en este orden exacto:\n${blocks}`,
    `Tono de los textos: ${tone ? `${tone.label} (${tone.hint})` : brief.tone}.`,
    `Estilo visual elegido (se aplica con variables): paleta ${paletteById(brief.paletteId).name}, títulos en ${fontLabel(brief.fontHeading)}, cuerpo en ${fontLabel(brief.fontBody)}.`,
  ]
  if (brief.extra?.trim()) lines.push(`Indicaciones adicionales: ${brief.extra.trim()}`)
  return lines.join('\n\n')
}

/** Revisión local inmediata (sin IA): avisa de lo que la IA tendría que adivinar. */
export function reviewBrief(brief) {
  const issues = []
  if (!brief.siteName.trim()) issues.push({ level: 'error', field: 'siteName', text: 'Sin nombre del sitio.' })
  if (brief.description.trim().length < 40)
    issues.push({ level: 'warn', field: 'description', text: 'Descripción muy breve.' })
  if (brief.sections.length === 0) issues.push({ level: 'error', field: 'sections', text: 'Sin bloques.' })
  if (brief.sections.length > 0 && !brief.sections.includes('hero'))
    issues.push({ level: 'warn', field: 'sections', text: 'Sin portada.' })
  if (brief.sections.includes('catalog') && !/\d|precio|pieza|producto|plato|menú|menu/i.test(brief.description))
    issues.push({ level: 'warn', field: 'description', text: 'Catálogo sin productos ni precios en la descripción.' })
  if (brief.sections.includes('booking') && !/reserv|contact|cita|visita|formulario/i.test(brief.description + brief.extra))
    issues.push({ level: 'warn', field: 'description', text: 'Reservas sin indicar qué se reserva.' })
  const navIndex = brief.sections.indexOf('nav')
  if (navIndex > 0) issues.push({ level: 'warn', field: 'sections', text: 'Navegación fuera del primer lugar.' })
  const footIndex = brief.sections.indexOf('footer')
  if (footIndex >= 0 && footIndex !== brief.sections.length - 1)
    issues.push({ level: 'warn', field: 'sections', text: 'Pie de página fuera del final.' })
  return issues
}

/** Interpretación local (modo demo o si la IA no responde): lo que se generará, tal cual. */
export function localPlan(brief) {
  return {
    summary: `Una página de una sola columna para ${brief.siteName || 'tu sitio'} (${SITE_KINDS.find((k) => k.id === brief.kind)?.label.toLowerCase()}).`,
    sections: brief.sections.map((type) => ({ type, name: sectionMeta(type).name, purpose: sectionMeta(type).hint })),
    style: `Paleta ${paletteById(brief.paletteId).name}, títulos en ${fontLabel(brief.fontHeading)}.`,
    ambiguities: reviewBrief(brief).map((i) => i.text),
    source: 'local',
  }
}

export const ALL_SECTION_TYPES = SECTION_TYPES.map((s) => s.type)
