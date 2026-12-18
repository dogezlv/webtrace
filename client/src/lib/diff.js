/** Comparación de versiones: qué bloques cambiaron, qué tokens de estilo cambiaron y diferencias de código por líneas. */
import { TOKEN_LABELS, describeTokenValue } from '@/lib/presets.js'

export const STATUS_LABEL = {
  igual: 'Igual',
  modificado: 'Modificado',
  añadido: 'Añadido',
  eliminado: 'Eliminado',
  movido: 'Movido',
}

/** Bloques de A frente a B, en el orden de B (y los eliminados al final). */
export function diffSections(a, b) {
  const aBySid = new Map(a.sections.map((s, i) => [s.sid, { s, i }]))
  const bSids = new Set(b.sections.map((s) => s.sid))
  const rows = b.sections.map((s, i) => {
    const prev = aBySid.get(s.sid)
    let status = 'añadido'
    if (prev) status = prev.s.html !== s.html ? 'modificado' : prev.i !== i ? 'movido' : 'igual'
    return { sid: s.sid, name: s.name, type: s.type, status, before: prev?.s || null, after: s }
  })
  a.sections.forEach((s) => {
    if (!bSids.has(s.sid)) rows.push({ sid: s.sid, name: s.name, type: s.type, status: 'eliminado', before: s, after: null })
  })
  return rows
}

export function diffTokens(a, b) {
  return Object.keys(TOKEN_LABELS)
    .filter((k) => a.tokens[k] !== b.tokens[k])
    .map((k) => ({
      key: k,
      label: TOKEN_LABELS[k],
      before: describeTokenValue(k, a.tokens[k]),
      after: describeTokenValue(k, b.tokens[k]),
      isColor: typeof a.tokens[k] === 'string' && a.tokens[k].startsWith('#'),
    }))
}

function lines(text) {
  return String(text || '')
    .replace(/></g, '>\n<')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== '')
}

/** Diff por líneas (LCS). Devuelve [{op:'=', '+', '-', text}]. */
export function lineDiff(before, after, max = 600) {
  const A = lines(before).slice(0, max)
  const B = lines(after).slice(0, max)
  const n = A.length
  const m = B.length
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = A[i].trim() === B[j].trim() ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (A[i].trim() === B[j].trim()) {
      out.push({ op: '=', text: B[j] })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ op: '-', text: A[i++] })
    else out.push({ op: '+', text: B[j++] })
  }
  while (i < n) out.push({ op: '-', text: A[i++] })
  while (j < m) out.push({ op: '+', text: B[j++] })
  return out
}

export function diffStats(ops) {
  return {
    added: ops.filter((o) => o.op === '+').length,
    removed: ops.filter((o) => o.op === '-').length,
  }
}
