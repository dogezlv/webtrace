<script setup>
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { GitBranch, Eye } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useTelemetry } from '@/stores/telemetry.js'
import { useStudio } from '@/composables/useStudio.js'
import { checkHealth } from '@/lib/ai.js'
import StudioHeader from '@/components/studio/StudioHeader.vue'
import TaskPanel from '@/components/studio/TaskPanel.vue'
import VersionTree from '@/components/studio/VersionTree.vue'
import PreviewPanel from '@/components/studio/PreviewPanel.vue'
import ComparePane from '@/components/studio/ComparePane.vue'
import ShortcutsDialog from '@/components/studio/ShortcutsDialog.vue'
import CollapsedRail from '@/components/studio/CollapsedRail.vue'

const props = defineProps({
  initialTask: { type: Number, default: null },
  storageKey: { type: String, default: 'webtrace:proyecto' },
  embedded: { type: Boolean, default: false },
})

const project = useProject()
const ui = useUi()
const telemetry = useTelemetry()
const studio = useStudio()

function loadProject() {
  ui.clearWork()
  ui.selectedSid = null
  project.load(props.storageKey)
  ui.activeTask = props.initialTask || (project.versions.length ? 2 : 1)
}

watch(() => props.storageKey, loadProject)
watch(
  () => props.initialTask,
  (t) => t && studio.setTask(t),
)

/** Columnas: panel de tarea | árbol | vista previa. Árbol y vista previa se pliegan a una franja; al comparar, el árbol se oculta. */
const columns = computed(() => {
  const rail = '44px'
  if (ui.compare) return 'var(--panel-w) minmax(0, 1fr)'
  const tree = ui.treeCollapsed ? rail : 'minmax(220px, 1fr)'
  let preview = ui.previewCollapsed ? rail : ui.treeCollapsed ? 'minmax(420px, 1fr)' : 'minmax(400px, 46%)'
  const panel = ui.treeCollapsed && ui.previewCollapsed ? 'minmax(var(--panel-w), 1fr)' : 'var(--panel-w)'
  return `${panel} ${tree} ${preview}`
})

async function probeAi() {
  ui.aiStatus = 'checking'
  const health = await checkHealth()
  ui.aiStatus = health.ok ? 'online' : 'offline'
}

function onKey(e) {
  const el = document.activeElement
  const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
  if (ui.dialog) return
  if (e.key === 'Escape') {
    if (ui.shortcutsOpen) ui.shortcutsOpen = false
    else if (ui.compare) ui.compare = null
    return
  }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return
  if (/^[1-5]$/.test(e.key)) {
    e.preventDefault()
    studio.setTask(Number(e.key))
  } else if (e.key === '?') {
    ui.shortcutsOpen = true
    telemetry.log('help.opened', { from: 'shortcut' })
  }
}

onMounted(() => {
  loadProject()
  probeAi()
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="studio" :data-task="ui.activeTask">
    <StudioHeader :embedded="embedded" @retry-ai="probeAi" />
    <div class="studio-body" :class="{ comparing: ui.compare }" :style="{ gridTemplateColumns: columns }">
      <TaskPanel class="col-panel" />
      <template v-if="!ui.compare">
        <CollapsedRail
          v-if="ui.treeCollapsed"
          class="col-tree"
          label="Árbol de versiones"
          :detail="String(project.versions.length)"
          @expand="ui.treeCollapsed = false"
        >
          <template #icon><GitBranch :size="16" /></template>
        </CollapsedRail>
        <VersionTree v-else class="col-tree" />
      </template>
      <ComparePane v-if="ui.compare" class="col-preview" />
      <CollapsedRail
        v-else-if="ui.previewCollapsed"
        class="col-preview"
        label="Vista previa"
        :detail="project.current?.label || ''"
        @expand="ui.previewCollapsed = false"
      >
        <template #icon><Eye :size="16" /></template>
      </CollapsedRail>
      <PreviewPanel v-else class="col-preview" />
    </div>
    <ShortcutsDialog />
    <p class="narrow-note">WebTrace está pensado para pantallas de escritorio de al menos 1000 px de ancho. Amplía la ventana para ver las tres columnas.</p>
  </div>
</template>

<style scoped>
.studio {
  height: 100vh;
  overflow: hidden;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  background: var(--paper-2);
  --panel-w: 340px;
}
.studio-body {
  display: grid;
  grid-template-columns: 340px minmax(260px, 1fr) minmax(420px, 46%);
  min-height: 0;
}
.col-panel,
.col-tree,
.col-preview {
  min-width: 0;
  min-height: 0;
}
.narrow-note {
  display: none;
}
@media (max-width: 1280px) {
  .studio {
    --panel-w: 320px;
  }
}
@media (max-width: 999px) {
  .narrow-note {
    display: block;
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 5000;
    background: var(--warn-tint);
    padding: 8px 12px;
    text-align: center;
    font-weight: 600;
  }
}
</style>
