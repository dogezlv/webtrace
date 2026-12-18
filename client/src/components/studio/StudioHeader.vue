<script setup>
import { computed, ref } from 'vue'
import { House, FlaskConical, CircleHelp, Download, Wifi, WifiOff, LoaderCircle } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useTelemetry } from '@/stores/telemetry.js'
import { useStudio } from '@/composables/useStudio.js'
import { TASKS } from '@/lib/tasks.js'
import TaskIcon from '@/components/common/TaskIcon.vue'

defineProps({ embedded: Boolean })
const emit = defineEmits(['retry-ai'])

const project = useProject()
const ui = useUi()
const telemetry = useTelemetry()
const studio = useStudio()
const editingName = ref(false)

const aiLabel = computed(() => {
  if (ui.aiMode === 'demo') return 'IA: modo demo (local)'
  if (ui.aiStatus === 'checking') return 'IA: comprobando…'
  if (ui.aiStatus === 'offline') return 'IA sin conexión: usando modo demo'
  return 'IA: Gemini conectada'
})

function onTaskKey(e, index) {
  const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!dir) return
  e.preventDefault()
  const next = TASKS[(index + dir + TASKS.length) % TASKS.length]
  studio.setTask(next.id)
  e.currentTarget.parentElement.children[TASKS.indexOf(next)]?.focus()
}

function openHelp() {
  ui.shortcutsOpen = true
  telemetry.log('help.opened', { from: 'header' })
}

function toggleAi() {
  ui.setAiMode(ui.aiMode === 'demo' ? 'gemini' : 'demo')
  if (ui.aiMode === 'gemini') emit('retry-ai')
}
</script>

<template>
  <header class="header">
    <div class="brand">
      <a v-if="!embedded" href="#/" class="btn btn-ghost icon-btn" aria-label="Ir al inicio" title="Inicio"><House :size="18" /></a>
      <div class="brand-text">
        <span class="logo">WebTrace</span>
        <input
          v-if="editingName"
          v-model="project.name"
          class="input name-input"
          aria-label="Nombre del proyecto"
          @blur="editingName = false"
          @keydown.enter="editingName = false"
        />
        <button v-else class="name" title="Renombrar proyecto" @click="editingName = true">{{ project.name }}</button>
      </div>
    </div>

    <nav class="tasks" aria-label="Tareas">
      <div role="tablist" aria-label="Tareas del flujo de trabajo" class="tablist">
        <button
          v-for="(t, i) in TASKS"
          :key="t.id"
          role="tab"
          class="task-tab"
          :data-task="t.id"
          :aria-selected="ui.activeTask === t.id"
          :tabindex="ui.activeTask === t.id ? 0 : -1"
          :title="`Tarea ${t.id}: ${t.title} (tecla ${t.id})`"
          @click="studio.setTask(t.id)"
          @keydown="onTaskKey($event, i)"
        >
          <span class="task-badge">{{ t.id }}</span>
          <TaskIcon :task="t.id" :size="15" />
          <span class="task-name">{{ t.short }}</span>
        </button>
      </div>
    </nav>

    <div class="tools">
      <button
        class="ai-pill"
        :class="ui.aiMode === 'demo' || ui.aiStatus === 'offline' ? 'is-demo' : ui.aiStatus"
        :title="'Cambiar entre Gemini y modo demo. Estado: ' + aiLabel"
        @click="toggleAi"
      >
        <LoaderCircle v-if="ui.aiStatus === 'checking' && ui.aiMode !== 'demo'" :size="14" class="spin" />
        <WifiOff v-else-if="ui.aiMode === 'demo' || ui.aiStatus === 'offline'" :size="14" />
        <Wifi v-else :size="14" />
        <span class="ai-label">{{ aiLabel }}</span>
      </button>
      <button class="btn btn-sm" :disabled="!project.current || project.current.status === 'generating'" title="Descargar el HTML de la versión que estás viendo" @click="studio.downloadHtml()">
        <Download :size="15" /> <span class="tool-label">HTML</span>
      </button>
      <a v-if="!embedded" href="#/evaluacion" class="btn btn-sm" title="Abrir la página de evaluación de tareas"><FlaskConical :size="15" /> <span class="tool-label">Evaluar</span></a>
      <button class="btn btn-ghost icon-btn" aria-label="Ayuda y atajos de teclado" title="Ayuda y atajos (?)" @click="openHelp"><CircleHelp :size="18" /></button>
    </div>
  </header>
</template>

<style scoped>
.header {
  display: grid;
  grid-template-columns: minmax(120px, 1fr) auto minmax(120px, 1fr);
  align-items: center;
  gap: 16px;
  padding: 8px 14px;
  background: var(--paper);
  border-bottom: 1px solid var(--line);
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.brand-text {
  display: grid;
  min-width: 0;
}
.logo {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 15px;
  letter-spacing: -0.01em;
}
.name {
  border: 0;
  background: none;
  padding: 0;
  text-align: left;
  color: var(--ink-3);
  font-size: 12px;
  cursor: text;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.name:hover {
  color: var(--ink);
  text-decoration: underline dotted;
}
.name-input {
  padding: 2px 6px;
  font-size: 12px;
}
.tablist {
  display: flex;
  gap: 4px;
  padding: 4px;
  background: var(--paper-2);
  border: 1px solid var(--line);
  border-radius: 12px;
}
.task-tab {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px 6px 6px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--ink-2);
  font-weight: 600;
  cursor: pointer;
  position: relative;
}
.task-tab .task-badge {
  background: color-mix(in srgb, var(--task) 16%, white);
  color: var(--task);
}
.task-tab:hover {
  background: var(--paper);
  color: var(--ink);
}
.task-tab[aria-selected='true'] {
  background: var(--task);
  color: #fff;
  box-shadow: 0 2px 8px color-mix(in srgb, var(--task) 40%, transparent);
}
.task-tab[aria-selected='true'] .task-badge {
  background: #fff;
  color: var(--task);
}
.tools {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 6px;
}
.ai-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  border: 1px solid var(--line);
  background: var(--paper-2);
  color: var(--ink-2);
  cursor: pointer;
  white-space: nowrap;
}
.ai-pill.online {
  background: var(--ok-tint);
  color: var(--ok);
  border-color: color-mix(in srgb, var(--ok) 30%, white);
}
.ai-pill.is-demo {
  background: var(--warn-tint);
  color: var(--warn);
  border-color: color-mix(in srgb, var(--warn) 30%, white);
}
.spin {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@media (max-width: 1360px) {
  .task-name {
    font-size: 12px;
  }
  .ai-pill {
    max-width: 150px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
/* En pantallas estrechas las tareas conservan su nombre; ceden espacio las herramientas secundarias. */
@media (max-width: 1240px) {
  .ai-label,
  .tool-label {
    display: none;
  }
  .header {
    gap: 8px;
  }
}
</style>
