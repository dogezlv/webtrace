/**
 * Las 5 tareas del análisis (Etapa A, sección 2.1.2) y cómo las resuelve WebTrace.
 * Cada tarea tiene número, color, ícono y verbo propios: se usan en la barra de tareas,
 * en el panel izquierdo, en el aviso del visor y en las versiones que crea en el árbol.
 */

export const NEEDS = {
  1: 'Descubrir de inmediato si la IA traduce los requisitos sin ambigüedades.',
  2: 'Inspeccionar la estructura real y jerárquica del código generado.',
  3: 'Verificar y contrastar qué cambió la IA, en diseño y en código.',
  4: 'Recibir retroalimentación continua del progreso durante la síntesis.',
  5: 'Aislar y modificar secciones sin que la IA altere las aprobadas.',
  6: 'Corregir de forma directa e inmediata un resultado que no coincide.',
  7: 'Visualizar, comparar y restaurar estados anteriores sin perder trabajo.',
  8: 'Conservar y consultar la instrucción que originó cada bloque.',
  9: 'Validar la interpretación de la IA antes de aplicar cambios.',
}

export const TASKS = [
  {
    id: 1,
    key: 'crear',
    short: 'Crear',
    title: 'Crear la página',
    pdf: 'Formulación del prompt inicial y especificación de requisitos',
    goal: 'Convierte tu idea en un encargo claro, revisa cómo lo entendió la IA y genera la primera versión.',
    steps: [
      'Escribe el nombre y el propósito del sitio.',
      'Marca y ordena los bloques que necesitas.',
      'Elige paleta y tipografía.',
      'Revisa lo que entendió la IA y pulsa Generar.',
    ],
    icon: 'FilePenLine',
    needs: [1, 4, 9],
  },
  {
    id: 2,
    key: 'inspeccionar',
    short: 'Inspeccionar',
    title: 'Inspeccionar y validar',
    pdf: 'Inspección visual y validación funcional del resultado',
    goal: 'Comprueba que están los bloques pedidos y descubre, bloque por bloque, su código y la instrucción que lo creó.',
    steps: [
      'Revisa la lista de requisitos: cada bloque pedido debe estar.',
      'Haz clic en un bloque, en la lista o en la vista previa.',
      'Mira su origen y su código.',
      'Prueba la página en móvil y tableta.',
    ],
    icon: 'ScanSearch',
    needs: [2, 8, 1],
  },
  {
    id: 3,
    key: 'refinar',
    short: 'Refinar',
    title: 'Refinar sin romper',
    pdf: 'Solicitud de modificaciones iterativas y ajustes visuales',
    goal: 'Cambia el estilo al instante sin IA, o pide a la IA que cambie un solo bloque mientras el resto queda protegido.',
    steps: [
      'Estilo: mueve colores, fuentes o espaciado y mira el cambio en vivo.',
      'Bloque: elige un bloque; los demás quedan protegidos.',
      'Revisa la propuesta: antes, después y código.',
      'Guárdala como versión nueva o descártala.',
    ],
    icon: 'SlidersHorizontal',
    needs: [5, 6, 9, 3],
  },
  {
    id: 4,
    key: 'recuperar',
    short: 'Recuperar',
    title: 'Comparar y recuperar',
    pdf: 'Recuperación y restauración de versiones previas',
    goal: 'Encuentra cualquier versión anterior por su miniatura o su instrucción, compárala y sigue desde ahí sin perder la actual.',
    steps: [
      'Busca la versión en la lista o en el árbol.',
      'Elige dos versiones y compáralas.',
      'Pulsa Continuar desde aquí: lo nuevo saldrá como rama.',
    ],
    icon: 'History',
    needs: [7, 3, 8],
  },
  {
    id: 5,
    key: 'combinar',
    short: 'Combinar',
    title: 'Combinar bloques',
    pdf: 'Extracción y recombinación de componentes entre variantes',
    goal: 'Arma una versión nueva tomando los mejores bloques de distintas versiones, sin copiar código a mano.',
    steps: [
      'Parte de la versión que estás viendo.',
      'En cada bloque, elige de qué versión tomarlo.',
      'Añade, ordena o quita bloques si hace falta.',
      'Crea la versión combinada.',
    ],
    icon: 'Combine',
    needs: [5, 7, 8],
  },
]

export function taskById(id) {
  return TASKS.find((t) => t.id === Number(id)) || TASKS[0]
}

/** Tipo de versión → tarea que la crea, para colorear el árbol. */
export const VERSION_KINDS = {
  encargo: { label: 'Encargo', task: 1 },
  estilo: { label: 'Estilo', task: 3 },
  bloque: { label: 'Bloque con IA', task: 3 },
  texto: { label: 'Edición directa', task: 3 },
  combinacion: { label: 'Combinación', task: 5 },
}
