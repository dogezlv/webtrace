<script setup>
import { computed } from 'vue'
import { Monitor, Tablet, Smartphone, Eye, Code, MousePointerClick, Play, Star, ChevronRight, LoaderCircle, PanelRightClose } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useTelemetry } from '@/stores/telemetry.js'
import { useStudio } from '@/composables/useStudio.js'
import { VERSION_KINDS } from '@/lib/tasks.js'
import PageFrame from '@/components/studio/PageFrame.vue'
import CodeView from '@/components/studio/CodeView.vue'

const project = useProject()
const ui = useUi()
const telemetry = useTelemetry()
const studio = useStudio()

const model = computed(() => studio.previewModel.value)
const current = computed(() => project.current)
const crumbs = computed(() => project.path(project.currentId))
const canSelect = computed(() => [2, 3, 5].includes(ui.activeTask) && !(ui.activeTask === 3 && ui.refineMode === 'estilo'))

const mode = computed(() => {
  if (!canSelect.value) return 'none'
  if (ui.proposal?.kind === 'texto') return 'edit-text'
  if (ui.interactMode === 'try') return 'none'
  if (ui.activeTask === 3) return 'block'
  return 'inspect'
})

const locked = computed(() => {
  if (mode.value !== 'block' || !ui.selectedSid) return []
  return model.value.sections.filter((s) => s.sid !== ui.selectedSid).map((s) => s.sid)
})

/** Estado del borrador visible en la vista previa: describe qué se está viendo, no qué hacer. */
const banner = computed(() => {
  const m = model.value
  if (!m) return null
  if (ui.generation?.vid === current.value?.id) return { tone: 'task1', text: `Generando · ${ui.generation.done}/${ui.generation.total} bloques` }
  if (m.banner === 'draft') return { tone: 'task3', text: 'Borrador de estilo · sin guardar' }
  if (m.banner === 'proposal') return { tone: 'task3', text: ui.proposal?.showBefore ? 'Antes de la propuesta' : 'Propuesta de la IA · sin guardar' }
  if (ui.proposal?.kind === 'texto') return { tone: 'task3', text: 'Edición de textos' }
  if (m.banner === 'combine' && ui.combine?.dirty) return { tone: 'task5', text: 'Combinación · sin guardar' }
  return null
})

const viewports = [
  { id: 'desktop', label: 'Escritorio', icon: Monitor },
  { id: 'tablet', label: 'Tableta', icon: Tablet },
  { id: 'mobile', label: 'Móvil', icon: Smartphone },
]

function setViewport(id) {
  ui.viewport = id
  telemetry.log('viewport.changed', { viewport: id })
}

function setTab(tab) {
  ui.previewTab = tab
  if (tab === 'codigo') telemetry.log('inspect.code', { scope: 'page' })
}

function onSelect(sid) {
  if (ui.proposal && ui.proposal.sid !== sid && ui.proposal.status !== 'error') return
  ui.selectedSid = sid
  telemetry.log('inspect.select', { source: 'preview', task: ui.activeTask })
}

function onText(sid, html) {
  studio.updateTextEdit(sid, html)
}

function kindLabel(v) {
  return VERSION_KINDS[v.kind]?.label || v.kind
}
</script>

<template>
  <section class="preview" aria-labelledby="preview-title">
    <div class="pbar">
      <nav v-if="crumbs.length" class="crumbs" aria-label="Ruta de la versión">
        <template v-for="(v, i) in crumbs" :key="v.id">
          <ChevronRight v-if="i > 0" :size="13" aria-hidden="true" />
          <button :class="{ last: i === crumbs.length - 1 }" :aria-current="i === crumbs.length - 1 ? 'page' : undefined" @click="studio.selectVersion(v.id, 'breadcrumb')">
            {{ v.label }} <span>{{ v.title }}</span>
          </button>
        </template>
      </nav>
      <div class="titlerow">
        <h2 id="preview-title">
          <span v-if="current" class="vtag">{{ current.label }}</span>
          {{ current ? current.title : 'Vista previa' }}
          <span v-if="current" class="kind">{{ kindLabel(current) }}</span>
        </h2>
        <button
          v-if="current"
          class="btn btn-sm"
          :class="{ starred: current.starred }"
          :aria-pressed="current.starred"
          title="Destacar esta versión"
          @click="project.toggleStar(current.id)"
        >
          <Star :size="14" /> {{ current.starred ? 'Destacada' : 'Destacar' }}
        </button>
        <button class="btn btn-ghost icon-btn" aria-label="Plegar la vista previa" title="Plegar la vista previa" @click="ui.previewCollapsed = true"><PanelRightClose :size="16" /></button>
      </div>
      <div class="controls">
        <div class="segmented" role="group" aria-label="Qué ver">
          <button :aria-pressed="ui.previewTab === 'vista'" @click="setTab('vista')"><Eye :size="14" /> Vista</button>
          <button :aria-pressed="ui.previewTab === 'codigo'" @click="setTab('codigo')"><Code :size="14" /> Código</button>
        </div>
        <div v-if="canSelect && ui.previewTab === 'vista'" class="segmented" role="group" aria-label="Interacción con la página">
          <button :aria-pressed="ui.interactMode === 'select'" title="Clic en la página = elegir bloque" @click="ui.interactMode = 'select'"><MousePointerClick :size="14" /> Elegir bloques</button>
          <button :aria-pressed="ui.interactMode === 'try'" title="Clic en la página = usarla como visitante" @click="ui.interactMode = 'try'"><Play :size="14" /> Probar página</button>
        </div>
        <div class="segmented" role="group" aria-label="Tamaño de pantalla">
          <button v-for="vp in viewports" :key="vp.id" :aria-pressed="ui.viewport === vp.id" :title="vp.label" @click="setViewport(vp.id)">
            <component :is="vp.icon" :size="14" /><span class="vp-label">{{ vp.label }}</span>
          </button>
        </div>
      </div>
    </div>

    <p v-if="banner" class="banner" :class="banner.tone" role="status">
      <LoaderCircle v-if="ui.generation?.vid === current?.id" :size="15" class="spin" />
      {{ banner.text }}
    </p>

    <div class="stage">
      <div v-if="!model || model.sections.length === 0" class="empty" :class="{ loading: model }" aria-hidden="true">
        <div class="skeleton">
          <span class="sk-nav"></span>
          <span class="sk-hero"></span>
          <span class="sk-row"><i></i><i></i><i></i></span>
          <span class="sk-foot"></span>
        </div>
      </div>
      <CodeView v-else-if="ui.previewTab === 'codigo'" :sections="model.sections" :tokens="model.tokens" :selected="ui.selectedSid" :changed="model.changed" />
      <PageFrame
        v-else
        :sections="model.sections"
        :tokens="model.tokens"
        :mode="mode"
        :selected="ui.selectedSid"
        :locked="locked"
        :changed="model.changed"
        :scroll-to="ui.scrollTo"
        :viewport="ui.viewport"
        @select="onSelect"
        @text="onText"
      />
    </div>
  </section>
</template>

<style scoped>
.preview {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  overflow: hidden;
  background: var(--paper);
}
.pbar {
  padding: 8px 14px 10px;
  border-bottom: 1px solid var(--line);
  display: grid;
  gap: 6px;
}
.crumbs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  font-size: 12px;
  color: var(--ink-3);
}
.crumbs button {
  border: 0;
  background: none;
  padding: 2px 4px;
  border-radius: 4px;
  color: var(--ink-2);
  cursor: pointer;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}
.crumbs button span {
  font-weight: 400;
}
.crumbs button:hover {
  background: var(--paper-3);
}
.crumbs button.last {
  color: var(--ink);
}
.titlerow h2 {
  flex: 1;
  min-width: 0;
}
.titlerow {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kind {
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-3);
}
.btn.starred {
  border-color: #d9a21b;
  background: #fff7e0;
}
.btn.starred svg {
  fill: #f2b72f;
  color: #b77900;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  font-size: 13px;
  font-weight: 600;
  border-bottom: 1px solid var(--line);
}
.banner.task1 {
  background: color-mix(in srgb, var(--t1) 10%, white);
  color: color-mix(in srgb, var(--t1) 80%, black);
}
.banner.task2 {
  background: color-mix(in srgb, var(--t2) 10%, white);
  color: color-mix(in srgb, var(--t2) 80%, black);
}
.banner.task3 {
  background: color-mix(in srgb, var(--t3) 10%, white);
  color: color-mix(in srgb, var(--t3) 80%, black);
}
.banner.task5 {
  background: color-mix(in srgb, var(--t5) 10%, white);
  color: color-mix(in srgb, var(--t5) 80%, black);
}
.stage {
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  position: relative;
}
.empty {
  height: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-items: center;
  gap: 8px;
  padding: 30px;
  text-align: center;
  color: var(--ink-2);
  background: var(--paper-2);
  max-width: none;
}
.skeleton {
  width: min(420px, 80%);
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 2px dashed var(--line-strong);
  border-radius: var(--radius);
  background: var(--paper);
}
.skeleton span,
.skeleton i {
  display: block;
  border-radius: 6px;
  background: var(--paper-3);
}
.sk-nav {
  height: 14px;
}
.sk-hero {
  height: 110px;
}
.sk-row {
  display: grid !important;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  background: none !important;
}
.sk-row i {
  height: 56px;
}
.sk-foot {
  height: 18px;
  width: 50%;
}
.empty.loading .skeleton span,
.empty.loading .skeleton i {
  animation: pulse 1.2s ease-in-out infinite;
}
@keyframes pulse {
  50% {
    opacity: 0.45;
  }
}
@media (prefers-reduced-motion: reduce) {
  .empty.loading .skeleton span,
  .empty.loading .skeleton i {
    animation: none;
  }
}
.spin {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@media (max-width: 1440px) {
  .vp-label {
    display: none;
  }
}
</style>
