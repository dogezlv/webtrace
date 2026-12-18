import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'

/** Estado de la interfaz del estudio: tarea activa, visor, borradores y avisos. */
export const useUi = defineStore('ui', () => {
  const activeTask = ref(1)
  const previewTab = ref('vista') // 'vista' | 'codigo'
  const viewport = ref('desktop') // 'desktop' | 'tablet' | 'mobile'
  const interactMode = ref('select') // en tareas 2, 3 y 5: 'select' (elegir bloques) | 'try' (probar la página)
  const selectedSid = ref(null)
  const scrollTo = ref(null) // { sid, at }
  const refineMode = ref('estilo') // 'estilo' | 'bloque'

  const draft = ref(null) // ajuste de estilo sin guardar: { baseId, tokens }
  const proposal = ref(null) // { baseId, sid, kind, instruction, status, section, summary, error }
  const compare = ref(null) // { aId, bId }
  const combine = ref(null) // { baseId, rows: [{ key, versionId, sid }] }
  const generation = ref(null) // { vid, startedAt, stage, total, done, error, controller }

  const aiMode = ref(localStorage.getItem('webtrace:aiMode') || 'gemini')

  // Columnas plegables del estudio (se recuerdan entre visitas).
  const savedLayout = JSON.parse(localStorage.getItem('webtrace:layout') || '{}')
  const treeCollapsed = ref(!!savedLayout.tree)
  const previewCollapsed = ref(!!savedLayout.preview)
  watch([treeCollapsed, previewCollapsed], ([tree, preview]) => localStorage.setItem('webtrace:layout', JSON.stringify({ tree, preview })))
  const aiStatus = ref('checking') // 'checking' | 'online' | 'offline'

  const toasts = ref([])
  const dialog = ref(null) // { title, body, actions: [{ id, label, tone }], resolve }
  const shortcutsOpen = ref(false)

  const effectiveAiMode = computed(() => (aiMode.value === 'demo' || aiStatus.value === 'offline' ? 'demo' : 'gemini'))

  const hasPending = computed(
    () => Boolean(draft.value) ||
      Boolean(proposal.value?.section || proposal.value?.pendingHtml) ||
      Boolean(combine.value?.dirty),
  )

  function setAiMode(mode) {
    aiMode.value = mode
    localStorage.setItem('webtrace:aiMode', mode)
  }

  function toast(message, options = {}) {
    const id = Math.random().toString(36).slice(2)
    toasts.value.push({ id, message, tone: options.tone || 'info', action: options.action || null })
    setTimeout(() => dismissToast(id), options.duration || (options.action ? 7000 : 3500))
    return id
  }

  function dismissToast(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  /** Diálogo de confirmación; devuelve el id de la acción elegida (o 'cancel'). */
  function ask({ title, body, actions }) {
    return new Promise((resolve) => {
      dialog.value = { title, body, actions, resolve }
    })
  }

  function answer(id) {
    const d = dialog.value
    dialog.value = null
    d?.resolve(id)
  }

  function focusSection(sid) {
    selectedSid.value = sid
    scrollTo.value = { sid, at: Date.now() }
  }

  function clearWork() {
    draft.value = null
    proposal.value = null
    combine.value = null
    compare.value = null
  }

  return {
    activeTask,
    previewTab,
    viewport,
    interactMode,
    selectedSid,
    scrollTo,
    refineMode,
    draft,
    proposal,
    compare,
    combine,
    generation,
    aiMode,
    aiStatus,
    treeCollapsed,
    previewCollapsed,
    effectiveAiMode,
    toasts,
    dialog,
    shortcutsOpen,
    hasPending,
    setAiMode,
    toast,
    dismissToast,
    ask,
    answer,
    focusSection,
    clearWork,
  }
})
