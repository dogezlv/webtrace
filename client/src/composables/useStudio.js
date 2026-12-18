/**
 * Acciones del estudio. Reúnen proyecto, interfaz e IA en operaciones con nombre de tarea,
 * y registran cada una en la telemetría para la evaluación con usuarios.
 */
import { computed } from 'vue'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useTelemetry } from '@/stores/telemetry.js'
import { composePrompt } from '@/lib/brief.js'
import { generatePage, editSection, planBrief } from '@/lib/ai.js'
import { buildExportHtml } from '@/lib/pageBuilder.js'
import { TOKEN_LABELS, COLOR_KEYS, describeTokenValue, sectionMeta, paletteById } from '@/lib/presets.js'

let studio = null

export function useStudio() {
  if (studio) return studio
  const project = useProject()
  const ui = useUi()
  const telemetry = useTelemetry()

  /** Lo que muestra el visor: versión actual + borrador de estilo, propuesta o combinación. */
  const previewModel = computed(() => {
    const cur = project.current
    if (!cur) return null
    let sections = cur.sections
    let changed = []
    let banner = null
    const p = ui.proposal
    if (p && p.baseId === cur.id && p.section && !p.showBefore) {
      sections = cur.sections.map((s) => (s.sid === p.sid ? { ...s, html: p.section.html } : s))
      changed = [p.sid]
      banner = 'proposal'
    } else if (ui.combine && ui.combine.baseId === cur.id) {
      sections = combinedSections()
      changed = ui.combine.rows.filter((r) => r.versionId !== cur.id).map((r) => sections.find((s) => s.key === r.key)?.sid)
      banner = 'combine'
    }
    const tokens = ui.draft && ui.draft.baseId === cur.id ? ui.draft.tokens : cur.tokens
    if (ui.draft && ui.draft.baseId === cur.id) banner = 'draft'
    return { version: cur, sections, tokens, changed: changed.filter(Boolean), banner }
  })

  // ---------- guardas: nunca perder trabajo sin avisar ----------
  async function guardPending() {
    if (!ui.hasPending) return true
    const what = ui.draft ? 'un ajuste de estilo' : ui.proposal ? 'una propuesta de la IA' : 'una combinación'
    const choice = await ui.ask({
      title: 'Tienes un cambio sin guardar',
      body: `Hay ${what} que aún no es una versión. Si sigues sin guardarlo, se perderá.`,
      actions: [
        { id: 'save', label: 'Guardar como versión', tone: 'primary' },
        { id: 'discard', label: 'Descartar', tone: 'danger' },
        { id: 'cancel', label: 'Volver', tone: 'ghost' },
      ],
    })
    if (choice === 'cancel') return false
    if (choice === 'save') {
      if (ui.draft) saveDraft()
      else if (ui.proposal?.section) applyProposal()
      else if (ui.combine) createCombined()
    } else {
      if (ui.draft) telemetry.log('style.discarded')
      if (ui.proposal) telemetry.log('proposal.discarded')
      ui.draft = null
      ui.proposal = null
      ui.combine = null
    }
    return true
  }

  async function setTask(id) {
    if (ui.activeTask === id) return
    if (!(await guardPending())) return
    ui.activeTask = id
    ui.compare = null
    if (id !== 5) ui.combine = null
    ui.interactMode = 'select'
    telemetry.log('task.opened', { task: id })
  }

  async function selectVersion(id, source = 'tree') {
    if (id === project.currentId) return
    if (!(await guardPending())) return
    const v = project.get(id)
    project.select(id)
    if (ui.selectedSid && !v?.sections.some((s) => s.sid === ui.selectedSid)) ui.selectedSid = null
    telemetry.log('version.selected', { id, isLeaf: project.isLeaf(id), source })
  }

  // ---------- Tarea 1: describir y generar ----------
  async function reviewInterpretation() {
    const brief = project.brief
    telemetry.log('brief.reviewed')
    return planBrief({ brief, prompt: composePrompt(brief), mode: ui.effectiveAiMode })
  }

  async function generate(promptOverride) {
    if (ui.generation) return
    if (!(await guardPending())) return
    const brief = JSON.parse(JSON.stringify(project.brief))
    const prompt = promptOverride || composePrompt(brief)
    const v = project.createRoot({
      prompt,
      title: brief.siteName ? `Encargo · ${brief.siteName}` : 'Encargo',
      tokens: {
        paletteId: brief.paletteId,
        ...paletteById(brief.paletteId).colors,
        fontHeading: brief.fontHeading,
        fontBody: brief.fontBody,
      },
      briefSnapshot: brief,
    })
    if (!project.name || project.name === 'Proyecto sin título') project.name = brief.siteName || project.name
    const controller = new AbortController()
    ui.generation = { vid: v.id, startedAt: Date.now(), stage: 'sending', total: brief.sections.length, done: 0, error: null, controller }
    ui.selectedSid = null
    telemetry.log('generation.started', { sections: brief.sections.length, mode: ui.effectiveAiMode })
    try {
      const result = await generatePage({
        brief,
        prompt,
        mode: ui.effectiveAiMode,
        signal: controller.signal,
        onStage: (stage) => ui.generation && (ui.generation.stage = stage),
        onSection: (section) => {
          project.addStreamSection(v.id, section)
          if (ui.generation) ui.generation.done += 1
        },
      })
      project.finishVersion(v.id, { model: result.model })
      telemetry.log('generation.done', { sections: project.get(v.id).sections.length, seconds: (Date.now() - ui.generation.startedAt) / 1000 })
      ui.toast(`${v.label} creada · ${project.get(v.id).sections.length} bloques`, { tone: 'success' })
    } catch (err) {
      const cancelled = err.name === 'AbortError'
      const count = project.get(v.id)?.sections.length || 0
      telemetry.log(cancelled ? 'generation.cancelled' : 'error', { where: 'generate', message: err.message })
      if (count === 0) {
        project.removeVersion(v.id)
        ui.toast(cancelled ? 'Generación cancelada' : `No se pudo generar: ${err.message}`, { tone: cancelled ? 'info' : 'error' })
      } else {
        project.finishVersion(v.id, { partial: true, error: cancelled ? 'Cancelada' : err.message })
        ui.toast(`${v.label} incompleta · ${count} bloques`, { tone: 'warn' })
      }
    } finally {
      ui.generation = null
    }
  }

  function cancelGeneration() {
    ui.generation?.controller.abort()
  }

  // ---------- Tarea 3a: estilo sin IA ----------
  function startDraft() {
    const cur = project.current
    if (!cur) return
    if (!ui.draft || ui.draft.baseId !== cur.id) ui.draft = { baseId: cur.id, tokens: { ...cur.tokens } }
  }

  function setToken(key, value) {
    startDraft()
    if (ui.draft) ui.draft.tokens[key] = value
  }

  function draftChanges() {
    const cur = project.current
    if (!ui.draft || !cur) return []
    return Object.keys(TOKEN_LABELS).filter((k) => ui.draft.tokens[k] !== cur.tokens[k])
  }

  /** Nombre legible del cambio de estilo: la paleta y las fuentes pesan más que cada color suelto. */
  function styleTitle(keys, tokens, before) {
    const parts = []
    const colorKeys = keys.filter((k) => COLOR_KEYS.includes(k))
    if (colorKeys.length) {
      const pal = tokens.paletteId && tokens.paletteId !== before.paletteId ? paletteById(tokens.paletteId) : null
      parts.push(pal && colorKeys.every((k) => pal.colors[k] === tokens[k]) ? pal.name : colorKeys.length === 1 ? TOKEN_LABELS[colorKeys[0]] : 'Colores')
    }
    if (keys.includes('fontHeading')) parts.push(describeTokenValue('fontHeading', tokens.fontHeading))
    if (keys.includes('fontBody')) parts.push(`texto ${describeTokenValue('fontBody', tokens.fontBody)}`)
    if (keys.includes('radius')) parts.push('esquinas')
    if (keys.includes('space')) parts.push('espaciado')
    return parts.slice(0, 2).join(' + ') + (parts.length > 2 ? '…' : '')
  }

  function saveDraft() {
    const cur = project.get(ui.draft?.baseId)
    if (!cur) return
    const keys = draftChanges()
    if (keys.length === 0) {
      ui.draft = null
      return
    }
    const title = `Estilo · ${styleTitle(keys, ui.draft.tokens, cur.tokens)}`
    const instruction = keys.map((k) => `${TOKEN_LABELS[k]}: ${describeTokenValue(k, cur.tokens[k])} → ${describeTokenValue(k, ui.draft.tokens[k])}`).join('; ')
    const v = project.createChild({
      baseId: cur.id,
      kind: 'estilo',
      title,
      instruction,
      summary: 'Ajuste de estilo directo, sin IA: el contenido y la estructura de los bloques no cambiaron.',
      sections: cur.sections,
      tokens: ui.draft.tokens,
      changes: { sections: [], tokens: keys },
    })
    ui.draft = null
    telemetry.log('style.saved', { keys, fontHeading: v.tokens.fontHeading, paletteId: v.tokens.paletteId })
    ui.toast(`${v.label} guardada · ${cur.label} intacta`, { tone: 'success' })
  }

  function discardDraft() {
    ui.draft = null
    telemetry.log('style.discarded')
  }

  /** Variantes en paralelo: una versión hermana por paleta elegida. */
  function branchPalettes(palettes) {
    const base = project.current
    if (!base || palettes.length === 0) return
    palettes.forEach((p) => {
      project.createChild({
        baseId: base.id,
        kind: 'estilo',
        title: `Estilo · ${p.name}`,
        instruction: `Paleta: ${p.name}`,
        summary: 'Variante de paleta creada en paralelo, sin IA.',
        sections: base.sections,
        tokens: { ...base.tokens, ...p.colors, paletteId: p.id },
        changes: { sections: [], tokens: ['bg', 'surface', 'ink', 'muted', 'accent', 'accentInk'] },
      })
    })
    project.select(base.id)
    telemetry.log('style.branched', { count: palettes.length })
    ui.toast(`${palettes.length} variantes de ${base.label}`, { tone: 'success' })
  }

  // ---------- Tarea 3b: un bloque con IA, el resto protegido ----------
  async function requestBlockEdit(sid, instruction) {
    const cur = project.current
    const section = cur?.sections.find((s) => s.sid === sid)
    if (!section || !instruction.trim()) return
    const controller = new AbortController()
    ui.proposal = { baseId: cur.id, sid, kind: 'bloque', instruction, status: 'loading', section: null, summary: '', error: '', controller, startedAt: Date.now() }
    telemetry.log('block.requested', { type: section.type })
    try {
      const result = await editSection({
        section,
        instruction,
        brief: cur.brief || project.brief,
        context: { siteName: cur.brief?.siteName || project.name, others: cur.sections.filter((s) => s.sid !== sid).map((s) => s.name) },
        mode: ui.effectiveAiMode,
        signal: controller.signal,
      })
      if (ui.proposal?.baseId !== cur.id) return
      ui.proposal.section = { ...section, ...result.section, name: section.name, type: section.type, sid }
      ui.proposal.summary = result.summary || 'La IA no explicó el cambio.'
      ui.proposal.status = 'ready'
      telemetry.log('block.proposed', { type: section.type })
    } catch (err) {
      if (err.name === 'AbortError') {
        ui.proposal = null
        return
      }
      if (ui.proposal) {
        ui.proposal.status = 'error'
        ui.proposal.error = err.message
      }
      telemetry.log('error', { where: 'block', message: err.message })
    }
  }

  function startTextEdit(sid) {
    const cur = project.current
    const section = cur?.sections.find((s) => s.sid === sid)
    if (!section) return
    ui.proposal = { baseId: cur.id, sid, kind: 'texto', instruction: 'Edición directa de textos', status: 'editing', section: null, summary: '', original: section.html }
    ui.interactMode = 'select'
    telemetry.log('text.started', { type: section.type })
  }

  function updateTextEdit(sid, html) {
    if (ui.proposal?.kind !== 'texto' || ui.proposal.sid !== sid) return
    const cur = project.current
    const section = cur.sections.find((s) => s.sid === sid)
    // el visor no se recarga mientras escribes: el html se guarda aparte hasta que pulses Guardar
    ui.proposal.pendingHtml = html
    ui.proposal.summary = `Editaste a mano los textos de “${section.name}”. Nada más cambió.`
  }

  function applyProposal() {
    const p = ui.proposal
    const cur = project.get(p?.baseId)
    if (!p || !cur) return
    const html = p.kind === 'texto' ? p.pendingHtml : p.section?.html
    if (!html) {
      ui.proposal = null
      return
    }
    const section = cur.sections.find((s) => s.sid === p.sid)
    const v = project.createChild({
      baseId: cur.id,
      kind: p.kind,
      title: p.kind === 'texto' ? `Texto · ${section.name}` : `${section.name} · ${shorten(p.instruction, 28)}`,
      instruction: p.instruction,
      summary: p.summary,
      sections: cur.sections.map((s) => (s.sid === p.sid ? { ...s, html, variant: p.section?.variant ?? s.variant } : s)),
      tokens: cur.tokens,
      changes: { sections: [p.sid], tokens: [] },
    })
    ui.proposal = null
    telemetry.log(p.kind === 'texto' ? 'text.saved' : 'block.applied', { type: section.type })
    ui.toast(`${v.label} guardada · solo cambió «${section.name}»`, { tone: 'success' })
  }

  function discardProposal() {
    ui.proposal?.controller?.abort()
    if (ui.proposal) telemetry.log('proposal.discarded')
    ui.proposal = null
  }

  // ---------- Tarea 4: comparar y recuperar ----------
  function openCompare(aId, bId) {
    if (!aId || !bId || aId === bId) return
    ui.compare = { aId, bId }
    telemetry.log('compare.opened', { aId, bId })
  }

  async function continueFrom(id) {
    await selectVersion(id, 'continue')
    ui.compare = null
    telemetry.log('version.continued', { id, isLeaf: project.isLeaf(id) })
    const v = project.get(id)
    ui.toast(`Continuando desde ${v.label}`, { tone: 'success' })
  }

  async function deleteVersion(id) {
    const v = project.get(id)
    if (!v) return
    if (!project.isLeaf(id)) {
      ui.toast('Esta versión tiene ramas hijas', { tone: 'warn' })
      return
    }
    const snap = project.removeVersion(id)
    telemetry.log('version.deleted', { id })
    ui.toast(`${v.label} eliminada.`, {
      tone: 'info',
      action: { label: 'Deshacer', run: () => project.restoreVersion(snap) },
    })
  }

  // ---------- Tarea 5: combinar ----------
  function startCombine() {
    const cur = project.current
    if (!cur) return
    ui.combine = {
      baseId: cur.id,
      dirty: false,
      rows: cur.sections.map((s) => ({ key: `${cur.id}:${s.sid}`, versionId: cur.id, sid: s.sid })),
    }
  }

  function combinedSections() {
    const c = ui.combine
    if (!c) return []
    const used = new Set()
    return c.rows
      .map((r, index) => {
        const s = project.get(r.versionId)?.sections.find((x) => x.sid === r.sid)
        if (!s) return null
        // si el mismo bloque aparece dos veces, la copia recibe un sid propio (estable)
        const sid = used.has(s.sid) ? `${s.sid}-c${index}` : s.sid
        used.add(sid)
        return { ...s, sid, key: r.key, fromVersionId: r.versionId }
      })
      .filter(Boolean)
  }

  function createCombined() {
    const c = ui.combine
    const base = project.get(c?.baseId)
    if (!base) return
    const sections = combinedSections()
    const foreign = c.rows.filter((r) => r.versionId !== base.id)
    const sources = [...new Set(foreign.map((r) => r.versionId))]
    if (foreign.length === 0 && sections.length === base.sections.length && sections.every((s, i) => s.sid === base.sections[i].sid)) {
      ui.toast('Sin cambios respecto a la base', { tone: 'warn' })
      return
    }
    const changed = sections.filter((s) => s.fromVersionId !== base.id).map((s) => s.sid)
    const note = foreign
      .map((r) => {
        const v = project.get(r.versionId)
        const s = v?.sections.find((x) => x.sid === r.sid)
        return `${s?.name} de ${v?.label}`
      })
      .join(', ')
    const v = project.createChild({
      baseId: base.id,
      kind: 'combinacion',
      title: `Combinación · ${sources.map((id) => project.get(id)?.label).join(' + ') || 'orden'}`,
      instruction: note ? `Base ${base.label} con ${note}` : `Base ${base.label} con bloques reorganizados`,
      summary: 'Combinación directa de bloques: el estilo es el de la versión base, así que no hubo que reconciliar CSS a mano.',
      sections: sections.map(({ key, fromVersionId, ...s }) => s),
      tokens: base.tokens,
      changes: { sections: changed, tokens: [] },
      sources,
    })
    ui.combine = null
    telemetry.log('combine.created', { foreign: foreign.length, sources: sources.length })
    ui.toast(`${v.label} guardada · ${sources.length ? sources.length + 1 : 1} versiones combinadas`, { tone: 'success' })
  }

  // ---------- exportar ----------
  function downloadHtml(version = project.current) {
    if (!version) return
    const blob = new Blob([buildExportHtml(version)], { type: 'text/html' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${(version.brief?.siteName || 'pagina').toLowerCase().replace(/\s+/g, '-')}-${version.label}.html`
    a.click()
    URL.revokeObjectURL(a.href)
    telemetry.log('export.html', { id: version.id })
  }

  function shorten(text, n) {
    const t = String(text || '').trim()
    return t.length > n ? t.slice(0, n - 1) + '…' : t
  }

  function sectionLabel(s) {
    return s?.name || sectionMeta(s?.type).name
  }

  studio = {
    previewModel,
    guardPending,
    setTask,
    selectVersion,
    reviewInterpretation,
    generate,
    cancelGeneration,
    startDraft,
    setToken,
    draftChanges,
    saveDraft,
    discardDraft,
    branchPalettes,
    requestBlockEdit,
    startTextEdit,
    updateTextEdit,
    applyProposal,
    discardProposal,
    openCompare,
    continueFrom,
    deleteVersion,
    startCombine,
    combinedSections,
    createCombined,
    downloadHtml,
    shorten,
    sectionLabel,
  }
  return studio
}
