/**
 * Vocabulario compartido de WebTrace: tipos de bloque, paletas, tipografías y tipos de sitio.
 * Todo lo visual de una página vive en "tokens" (variables CSS), separado de su estructura (bloques).
 */

export const SECTION_TYPES = [
  { type: 'nav', name: 'Navegación', hint: 'Logo y enlaces principales' },
  { type: 'hero', name: 'Portada', hint: 'Titular, frase breve y botón principal' },
  { type: 'about', name: 'Sobre nosotros', hint: 'Historia o propuesta del negocio' },
  { type: 'features', name: 'Servicios', hint: 'Ventajas o servicios en columnas' },
  { type: 'catalog', name: 'Catálogo', hint: 'Productos, menú o piezas con precio' },
  { type: 'gallery', name: 'Galería', hint: 'Composición visual de trabajos' },
  { type: 'testimonials', name: 'Testimonios', hint: 'Opiniones de clientes' },
  { type: 'booking', name: 'Reservas', hint: 'Formulario de reserva o contacto' },
  { type: 'cta', name: 'Llamado a la acción', hint: 'Cierre con un botón claro' },
  { type: 'footer', name: 'Pie de página', hint: 'Contacto, horario y redes' },
]

export function sectionMeta(type) {
  return SECTION_TYPES.find((s) => s.type === type) || { type, name: type, hint: '' }
}

export const SITE_KINDS = [
  { id: 'estudio', label: 'Estudio creativo' },
  { id: 'cafeteria', label: 'Cafetería' },
  { id: 'tienda', label: 'Tienda en línea' },
  { id: 'portafolio', label: 'Portafolio' },
  { id: 'evento', label: 'Evento' },
  { id: 'producto', label: 'Producto digital' },
]

export const TONES = [
  { id: 'calido', label: 'Cálido', hint: 'cercano y artesanal' },
  { id: 'sobrio', label: 'Sobrio', hint: 'preciso y profesional' },
  { id: 'energico', label: 'Enérgico', hint: 'directo y con ritmo' },
]

export const PALETTES = [
  {
    id: 'papel',
    name: 'Papel cálido',
    colors: { bg: '#f4ede2', surface: '#fffaf3', ink: '#2b2118', muted: '#76675a', accent: '#a8492a', accentInk: '#ffffff' },
  },
  {
    id: 'tinta',
    name: 'Tinta nocturna',
    colors: { bg: '#13171d', surface: '#1d242d', ink: '#f1ece4', muted: '#a7adb5', accent: '#e2b56b', accentInk: '#13171d' },
  },
  {
    id: 'arcilla',
    name: 'Arcilla',
    colors: { bg: '#eed8ca', surface: '#f8ebe2', ink: '#3a2219', muted: '#7d5646', accent: '#8f3720', accentInk: '#ffffff' },
  },
  {
    id: 'bosque',
    name: 'Bosque',
    colors: { bg: '#edf1ea', surface: '#ffffff', ink: '#1d2a22', muted: '#56655b', accent: '#2f6b4f', accentInk: '#ffffff' },
  },
  {
    id: 'oceano',
    name: 'Océano',
    colors: { bg: '#f2f5fa', surface: '#ffffff', ink: '#14213d', muted: '#56627a', accent: '#2457a6', accentInk: '#ffffff' },
  },
  {
    id: 'violeta',
    name: 'Violeta eléctrico',
    colors: { bg: '#100f1c', surface: '#1b1a2e', ink: '#f4f3ff', muted: '#a5a3c6', accent: '#8b6cff', accentInk: '#ffffff' },
  },
]

export const FONTS = [
  { id: 'cormorant', label: 'Cormorant Garamond', stack: "'Cormorant Garamond', Georgia, serif", kind: 'Serif' },
  { id: 'fraunces', label: 'Fraunces', stack: "'Fraunces', Georgia, serif", kind: 'Serif' },
  { id: 'plex-serif', label: 'IBM Plex Serif', stack: "'IBM Plex Serif', Georgia, serif", kind: 'Serif' },
  { id: 'space', label: 'Space Grotesk', stack: "'Space Grotesk', 'Segoe UI', sans-serif", kind: 'Sans' },
  { id: 'dm-sans', label: 'DM Sans', stack: "'DM Sans', 'Segoe UI', sans-serif", kind: 'Sans' },
  { id: 'inter', label: 'Inter', stack: "'Inter', 'Segoe UI', sans-serif", kind: 'Sans' },
]

/** Una sola hoja de Google Fonts para todas las fuentes: cambiar de fuente no recarga la página. */
export const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,800&family=IBM+Plex+Serif:wght@400;600&family=Space+Grotesk:wght@400;600;700&family=DM+Sans:wght@400;600;700&family=Inter:wght@400;600;700&display=swap'

export function fontStack(id) {
  return (FONTS.find((f) => f.id === id) || FONTS[4]).stack
}

export function fontLabel(id) {
  return (FONTS.find((f) => f.id === id) || { label: id }).label
}

export function paletteById(id) {
  return PALETTES.find((p) => p.id === id) || PALETTES[0]
}

export function tokensFromPalette(paletteId, base = {}) {
  const p = paletteById(paletteId)
  return { ...DEFAULT_TOKENS, ...base, ...p.colors, paletteId: p.id }
}

export const DEFAULT_TOKENS = {
  paletteId: 'papel',
  ...PALETTES[0].colors,
  fontHeading: 'fraunces',
  fontBody: 'dm-sans',
  radius: 12,
  space: 1,
}

/** Nombres que entiende la persona, para listar cambios de estilo. */
export const TOKEN_LABELS = {
  bg: 'Fondo',
  surface: 'Superficie',
  ink: 'Texto',
  muted: 'Texto secundario',
  accent: 'Acento',
  accentInk: 'Texto sobre acento',
  fontHeading: 'Fuente de títulos',
  fontBody: 'Fuente del cuerpo',
  radius: 'Redondeo de esquinas',
  space: 'Espaciado',
}

export const COLOR_KEYS = ['bg', 'surface', 'ink', 'muted', 'accent', 'accentInk']

export function describeTokenValue(key, value) {
  if (key === 'fontHeading' || key === 'fontBody') return fontLabel(value)
  if (key === 'radius') return `${value} px`
  if (key === 'space') return `${Math.round(value * 100)} %`
  return value
}
