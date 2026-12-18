import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { emptyBrief } from '@/lib/brief.js'
import { DEFAULT_TOKENS } from '@/lib/presets.js'
import { sanitizeSectionHtml } from '@/lib/pageBuilder.js'

/**
 * Proyecto: árbol de versiones. Ninguna acción sobrescribe una versión:
 * cada cambio crea una versión hija de la que estás viendo (exploración no lineal).
 *
 * Versión = { id, label, title, parentId, sources, kind, instruction, summary, createdAt,
 *             starred, status, sections[], tokens{}, changes{sections[], tokens[]} }
 * Bloque  = { sid, type, name, html, variant, origin{versionId,label,kind,instruction} }
 *   sid es estable entre versiones: permite saber qué bloque cambió y de dónde viene.
 */
const rid = () => Math.random().toString(36).slice(2, 8)

export const useProject = defineStore('project', () => {
  const name = ref('Proyecto sin título')
  const versions = ref([])
  const currentId = ref(null)
  const brief = ref(emptyBrief())
  const counter = ref(0)
  const storageKey = ref(null)

  const byId = computed(() => new Map(versions.value.map((v) => [v.id, v])))
  const current = computed(() => byId.value.get(currentId.value) || null)
  const roots = computed(() => versions.value.filter((v) => !v.parentId))
  const readyVersions = computed(() => versions.value.filter((v) => v.status !== 'generating'))

  function get(id) {
    return byId.value.get(id) || null
  }

  function children(id) {
    return versions.value.filter((v) => v.parentId === id)
  }

  /** Ruta desde la raíz hasta la versión (miga de pan). */
  function path(id) {
    const out = []
    let v = get(id)
    while (v) {
      out.unshift(v)
      v = v.parentId ? get(v.parentId) : null
    }
    return out
  }

  function isLeaf(id) {
    return children(id).length === 0
  }

  function nextLabel() {
    counter.value += 1
    return { id: `v${counter.value}-${rid()}`, label: `V${counter.value}` }
  }

  function makeSection(raw, origin) {
    return {
      sid: raw.sid || `s-${rid()}${rid()}`,
      type: raw.type,
      name: raw.name || raw.type,
      html: sanitizeSectionHtml(raw.html),
      variant: raw.variant ?? 0,
      origin,
    }
  }

  function createRoot({ prompt, tokens, title, briefSnapshot }) {
    const { id, label } = nextLabel()
    const v = {
      id,
      label,
      title: title || 'Encargo',
      parentId: null,
      sources: [],
      kind: 'encargo',
      instruction: prompt,
      summary: '',
      createdAt: Date.now(),
      starred: false,
      status: 'generating',
      sections: [],
      tokens: { ...DEFAULT_TOKENS, ...tokens },
      changes: { sections: [], tokens: [] },
      brief: briefSnapshot,
    }
    versions.value.push(v)
    currentId.value = id
    return get(id)
  }

  function addStreamSection(vid, raw) {
    const v = get(vid)
    if (!v) return
    const s = makeSection(raw, { versionId: v.id, label: v.label, kind: 'encargo', instruction: 'Encargo inicial' })
    v.sections.push(s)
    v.changes.sections.push(s.sid)
  }

  function finishVersion(vid, { model, partial = false, error = '' } = {}) {
    const v = get(vid)
    if (!v) return
    v.status = partial ? 'partial' : 'ready'
    v.model = model || ''
    v.error = error
  }

  /** Crea una versión hija (nunca sobrescribe la base). */
  function createChild({ baseId, kind, title, instruction, summary = '', sections, tokens, changes, sources = [] }) {
    const base = get(baseId)
    const { id, label } = nextLabel()
    const v = {
      id,
      label,
      title,
      parentId: baseId,
      sources,
      kind,
      instruction,
      summary,
      createdAt: Date.now(),
      starred: false,
      status: 'ready',
      sections: sections.map((s) => ({ ...s, html: sanitizeSectionHtml(s.html) })),
      tokens: { ...(tokens || base?.tokens || DEFAULT_TOKENS) },
      changes: changes || { sections: [], tokens: [] },
      brief: base?.brief,
    }
    // los bloques cambiados registran esta versión como su nuevo origen
    v.sections.forEach((s) => {
      if (v.changes.sections.includes(s.sid) && kind !== 'combinacion')
        s.origin = { versionId: id, label, kind, instruction }
    })
    versions.value.push(v)
    currentId.value = id
    return get(id)
  }

  function select(id) {
    if (get(id)) currentId.value = id
  }

  function rename(id, title) {
    const v = get(id)
    if (v && title.trim()) v.title = title.trim()
  }

  function toggleStar(id) {
    const v = get(id)
    if (v) v.starred = !v.starred
  }

  /** Posición elegida a mano en el árbol (null = la calcula la disposición automática). */
  function moveVersion(id, x, y) {
    const v = get(id)
    if (v) v.pos = { x: Math.round(x), y: Math.round(y) }
  }

  function resetPositions() {
    versions.value.forEach((v) => delete v.pos)
  }

  /** Solo se pueden borrar hojas: así nunca se pierde una rama entera por accidente. */
  function removeVersion(id) {
    const v = get(id)
    if (!v || !isLeaf(id)) return null
    const index = versions.value.indexOf(v)
    const snapshot = { version: JSON.parse(JSON.stringify(v)), index, wasCurrent: currentId.value === id }
    versions.value.splice(index, 1)
    if (snapshot.wasCurrent) currentId.value = v.parentId || versions.value.at(-1)?.id || null
    return snapshot
  }

  function restoreVersion(snapshot) {
    versions.value.splice(snapshot.index, 0, snapshot.version)
    if (snapshot.wasCurrent) currentId.value = snapshot.version.id
  }

  /** Bloques que tuvo un sid a lo largo de la rama hasta la versión dada. */
  function sectionHistory(versionId, sid) {
    const out = []
    let prevHtml = null
    for (const v of path(versionId)) {
      const s = v.sections.find((x) => x.sid === sid)
      if (!s) continue
      if (s.html !== prevHtml) out.push({ version: v, section: s })
      prevHtml = s.html
    }
    return out
  }

  // ---- persistencia local ----
  function snapshot() {
    return {
      app: 'webtrace',
      schema: 1,
      name: name.value,
      versions: versions.value,
      currentId: currentId.value,
      brief: brief.value,
      counter: counter.value,
    }
  }

  function hydrate(data) {
    name.value = data?.name || 'Proyecto sin título'
    versions.value = (data?.versions || []).map((v) => (v.status === 'generating' ? { ...v, status: 'partial' } : v))
    currentId.value = data?.currentId || versions.value.at(-1)?.id || null
    brief.value = { ...emptyBrief(), ...(data?.brief || {}) }
    counter.value = data?.counter || versions.value.length
  }

  function load(key) {
    storageKey.value = key
    try {
      hydrate(JSON.parse(localStorage.getItem(key) || 'null'))
    } catch {
      hydrate(null)
    }
  }

  function reset(data = null) {
    hydrate(data)
  }

  let saveTimer = null
  watch(
    [name, versions, currentId, brief],
    () => {
      if (!storageKey.value) return
      clearTimeout(saveTimer)
      saveTimer = setTimeout(() => {
        try {
          localStorage.setItem(storageKey.value, JSON.stringify(snapshot()))
        } catch (err) {
          console.warn('No se pudo guardar el proyecto', err)
        }
      }, 300)
    },
    { deep: true },
  )

  return {
    name,
    versions,
    currentId,
    brief,
    current,
    roots,
    readyVersions,
    storageKey,
    get,
    children,
    moveVersion,
    resetPositions,
    path,
    isLeaf,
    makeSection,
    createRoot,
    addStreamSection,
    finishVersion,
    createChild,
    select,
    rename,
    toggleStar,
    removeVersion,
    restoreVersion,
    sectionHistory,
    snapshot,
    load,
    reset,
  }
})
