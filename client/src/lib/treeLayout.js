/**
 * Disposición del árbol de versiones (storyboard, panel 2):
 * hacia la derecha continúa la evolución del diseño; hacia abajo se abren las alternativas.
 * Cada versión puede tener una posición elegida a mano (`version.pos`), que manda sobre la automática.
 */
export const CARD_W = 220
export const CARD_H = 172
export const GAP_X = 64
export const GAP_Y = 36
export const PAD = 28

function autoPositions(versions) {
  const ids = new Set(versions.map((v) => v.id))
  const kids = new Map()
  const roots = []
  versions.forEach((v) => {
    if (v.parentId && ids.has(v.parentId)) {
      if (!kids.has(v.parentId)) kids.set(v.parentId, [])
      kids.get(v.parentId).push(v)
    } else roots.push(v)
  })

  const pos = new Map()
  function place(v, col, row) {
    pos.set(v.id, { col, row })
    const children = kids.get(v.id) || []
    let used = 0
    children.forEach((c) => {
      used += place(c, col + 1, row + used)
    })
    return Math.max(1, used)
  }
  let rows = 0
  roots.forEach((r) => {
    rows += place(r, 0, rows)
  })
  return pos
}

/** Curva suave entre dos puntos, saliendo y entrando en horizontal. */
function hCurve(x1, y1, x2, y2) {
  const dx = Math.max(32, Math.abs(x2 - x1) / 2)
  return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`
}

export function layoutTree(versions) {
  const auto = autoPositions(versions)
  const nodes = versions.map((v) => {
    const p = auto.get(v.id)
    const autoX = PAD + p.col * (CARD_W + GAP_X)
    const autoY = PAD + p.row * (CARD_H + GAP_Y)
    return { version: v, x: v.pos?.x ?? autoX, y: v.pos?.y ?? autoY, manual: !!v.pos }
  })
  const at = new Map(nodes.map((n) => [n.version.id, n]))

  const edges = []
  nodes.forEach((n) => {
    const parent = n.version.parentId && at.get(n.version.parentId)
    if (parent) {
      const backwards = n.x < parent.x + CARD_W
      // Si el hijo quedó a la izquierda (movido a mano), la línea sale por abajo para no cruzar la tarjeta.
      const d = backwards
        ? `M${parent.x + CARD_W / 2},${parent.y + CARD_H} C${parent.x + CARD_W / 2},${parent.y + CARD_H + 40} ${n.x - 40},${n.y + CARD_H / 2} ${n.x},${n.y + CARD_H / 2}`
        : hCurve(parent.x + CARD_W, parent.y + CARD_H / 2, n.x, n.y + CARD_H / 2)
      edges.push({ id: `${parent.version.id}-${n.version.id}`, kind: 'parent', to: n.version, d })
    }
    ;(n.version.sources || []).forEach((sid) => {
      const src = at.get(sid)
      if (!src || src.version.id === n.version.parentId) return
      const id = `src-${sid}-${n.version.id}`
      if (Math.abs(src.x - n.x) < CARD_W) {
        // Casi en la misma columna: un arco por la derecha, para no atravesar las tarjetas.
        const xr = Math.max(n.x, src.x) + CARD_W
        const ya = src.y + CARD_H / 2
        const yb = n.y + CARD_H / 2
        const bulge = xr + GAP_X * 0.7
        edges.push({ id, kind: 'source', to: n.version, d: `M${xr},${ya} C${bulge},${ya} ${bulge},${yb} ${xr},${yb}` })
        return
      }
      const left = src.x < n.x ? src : n
      const right = left === src ? n : src
      edges.push({ id, kind: 'source', to: n.version, d: hCurve(left.x + CARD_W, left.y + CARD_H / 2 + 24, right.x, right.y + CARD_H / 2 + 24) })
    })
  })

  const maxX = nodes.reduce((m, n) => Math.max(m, n.x + CARD_W), 0)
  const maxY = nodes.reduce((m, n) => Math.max(m, n.y + CARD_H), 0)
  return {
    nodes,
    edges,
    width: maxX + PAD + GAP_X,
    height: maxY + PAD + 30,
  }
}
