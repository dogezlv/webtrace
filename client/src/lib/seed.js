/**
 * Estado de partida para la evaluación: un pequeño árbol de Lumen Atelier construido con el
 * generador local, para que las tareas 2–5 se puedan probar aunque la tarea anterior falle.
 */
import { exampleBrief } from '@/lib/brief.js'
import { localSection } from '@/lib/localGenerator.js'
import { paletteById } from '@/lib/presets.js'

export function seedProject(project) {
  const brief = exampleBrief()
  project.reset({ name: 'Lumen Atelier (prueba)', brief })
  project.brief = brief

  const v1 = project.createRoot({
    prompt: 'Encargo de ejemplo: Lumen Atelier, estudio de lámparas artesanales.',
    title: 'Encargo · Lumen Atelier',
    tokens: { paletteId: 'papel', ...paletteById('papel').colors, fontHeading: 'fraunces', fontBody: 'dm-sans' },
    briefSnapshot: brief,
  })
  brief.sections.forEach((type) => project.addStreamSection(v1.id, localSection(type, brief, 0)))
  project.finishVersion(v1.id, { model: 'generador local' })
  const root = project.get(v1.id)

  const v2 = project.createChild({
    baseId: root.id,
    kind: 'estilo',
    title: 'Estilo · Tinta nocturna',
    instruction: 'Paleta: Tinta nocturna',
    summary: 'Ajuste de estilo directo, sin IA.',
    sections: root.sections,
    tokens: { ...root.tokens, ...paletteById('tinta').colors, paletteId: 'tinta' },
    changes: { sections: [], tokens: ['bg', 'surface', 'ink', 'muted', 'accent', 'accentInk'] },
  })

  const hero = v2.sections.find((s) => s.type === 'hero')
  const catalog = v2.sections.find((s) => s.type === 'catalog')
  const heroB = localSection('hero', brief, 1)
  project.createChild({
    baseId: v2.id,
    kind: 'bloque',
    title: 'Portada · dividida con imagen',
    instruction: 'Pon la portada en dos columnas con una imagen a la derecha',
    summary: 'Cambié la portada a dos columnas con una composición visual a la derecha.',
    sections: v2.sections.map((s) => (s.sid === hero.sid ? { ...s, html: heroB.html, variant: 1 } : s)),
    tokens: v2.tokens,
    changes: { sections: [hero.sid], tokens: [] },
  })

  const catB = localSection('catalog', brief, 1)
  project.createChild({
    baseId: root.id,
    kind: 'bloque',
    title: 'Catálogo · lista con precios',
    instruction: 'Muestra el catálogo como una lista con precios alineados',
    summary: 'Cambié el catálogo a una lista con los precios alineados a la derecha.',
    sections: root.sections.map((s) => (s.sid === catalog.sid ? { ...s, html: catB.html, variant: 1 } : s)),
    tokens: root.tokens,
    changes: { sections: [catalog.sid], tokens: [] },
  })
  return project.versions.length
}
