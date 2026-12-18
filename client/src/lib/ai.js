/**
 * Cliente de IA. Modo "gemini" llama al backend Flask; modo "demo" usa el generador local
 * con pausas cortas, para que la retroalimentación de progreso sea la misma en ambos.
 */
import { BACKEND_URL } from '@/config.js'
import { localPlan } from '@/lib/brief.js'
import { localSection, localEditSection } from '@/lib/localGenerator.js'

const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(t)
      reject(new DOMException('Cancelado', 'AbortError'))
    })
  })

async function readError(response) {
  try {
    const data = await response.json()
    return data.error || `Error ${response.status}`
  } catch {
    return `Error ${response.status}`
  }
}

export async function checkHealth() {
  try {
    const controller = new AbortController()
    const t = setTimeout(() => controller.abort(), 4000)
    const r = await fetch(BACKEND_URL + '/api/health', { signal: controller.signal })
    clearTimeout(t)
    if (!r.ok) return { ok: false }
    return await r.json()
  } catch {
    return { ok: false }
  }
}

export async function planBrief({ brief, prompt, mode }) {
  if (mode === 'demo') {
    await wait(500)
    return localPlan(brief)
  }
  const r = await fetch(BACKEND_URL + '/api/plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  })
  if (!r.ok) throw new Error(await readError(r))
  return { ...(await r.json()), source: 'ia' }
}

/**
 * Genera una página bloque a bloque.
 * @param {object} p
 * @param {(stage:string)=>void} p.onStage
 * @param {(section:object)=>void} p.onSection
 */
export async function generatePage({ brief, prompt, mode, signal, onStage, onSection }) {
  if (mode === 'demo') {
    onStage('sending')
    await wait(400, signal)
    onStage('writing')
    for (const type of brief.sections) {
      await wait(450, signal)
      onSection(localSection(type, brief, 0))
    }
    return { model: 'generador local' }
  }

  const r = await fetch(BACKEND_URL + '/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
    signal,
  })
  if (!r.ok || !r.body) throw new Error(await readError(r))

  const reader = r.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let result = null
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let nl
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim()
      buffer = buffer.slice(nl + 1)
      if (!line) continue
      const event = JSON.parse(line)
      if (event.type === 'stage') onStage(event.stage, event.model)
      else if (event.type === 'section') onSection(event.section)
      else if (event.type === 'error') throw new Error(event.message)
      else if (event.type === 'done') result = event
    }
  }
  if (!result) throw new Error('La conexión se cortó antes de terminar la página.')
  return result
}

export async function editSection({ section, instruction, context, brief, mode, signal }) {
  if (mode === 'demo') {
    await wait(900, signal)
    return localEditSection(section, instruction, brief)
  }
  const r = await fetch(BACKEND_URL + '/api/edit-section', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ section: { type: section.type, name: section.name, html: section.html }, instruction, context }),
    signal,
  })
  if (!r.ok) throw new Error(await readError(r))
  return await r.json()
}
