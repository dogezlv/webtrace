<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ZoomIn, ZoomOut, LocateFixed, GitBranch, PanelLeftClose, LayoutGrid } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { VERSION_KINDS } from '@/lib/tasks.js'
import { layoutTree, CARD_W, CARD_H } from '@/lib/treeLayout.js'
import VersionCard from '@/components/studio/VersionCard.vue'

const project = useProject()
const ui = useUi()
const scroller = ref(null)
const zoom = ref(1)

const layout = computed(() => layoutTree(project.versions))
const path = computed(() => new Set(project.path(project.currentId).map((v) => v.id)))

const sourceIds = computed(() => {
  if (!ui.combine) return new Set()
  return new Set(ui.combine.rows.map((r) => r.versionId))
})

function kindTask(v) {
  return VERSION_KINDS[v.kind]?.task || 1
}

function setZoom(z) {
  zoom.value = Math.min(1.4, Math.max(0.45, Math.round(z * 100) / 100))
}

async function centerCurrent(smooth = true) {
  await nextTick()
  const node = layout.value.nodes.find((n) => n.version.id === project.currentId)
  const el = scroller.value
  if (!node || !el) return
  el.scrollTo({
    left: Math.max(0, (node.x + CARD_W / 2) * zoom.value - el.clientWidth / 2),
    top: Math.max(0, (node.y + CARD_H / 2) * zoom.value - el.clientHeight / 2),
    behavior: smooth ? 'smooth' : 'auto',
  })
}

const hasManual = computed(() => layout.value.nodes.some((n) => n.manual))
const showOffPath = computed(() => project.versions.length > 2)

// ---------- arrastrar tarjetas y desplazar el lienzo ----------
const dragId = ref(null)
let drag = null

function onPointerDown(e) {
  if (e.button !== 0) return
  if (e.target.closest('.star, input, .rename')) return
  const card = e.target.closest('.vcard')
  if (card) {
    const node = layout.value.nodes.find((n) => n.version.id === card.dataset.vid)
    if (!node) return
    drag = { kind: 'card', id: node.version.id, sx: e.clientX, sy: e.clientY, ox: node.x, oy: node.y, moved: false }
  } else {
    const el = scroller.value
    drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, ox: el.scrollLeft, oy: el.scrollTop, moved: false }
  }
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp, { once: true })
}

function onPointerMove(e) {
  if (!drag) return
  const dx = e.clientX - drag.sx
  const dy = e.clientY - drag.sy
  if (!drag.moved && Math.hypot(dx, dy) < 5) return
  drag.moved = true
  if (drag.kind === 'card') {
    dragId.value = drag.id
    project.moveVersion(drag.id, Math.max(8, drag.ox + dx / zoom.value), Math.max(8, drag.oy + dy / zoom.value))
  } else {
    scroller.value.scrollLeft = drag.ox - dx
    scroller.value.scrollTop = drag.oy - dy
  }
}

function onPointerUp() {
  window.removeEventListener('pointermove', onPointerMove)
  if (drag?.moved) {
    // Un arrastre no debe contar como clic sobre la tarjeta.
    const stop = (ev) => {
      ev.stopPropagation()
      ev.preventDefault()
    }
    window.addEventListener('click', stop, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0)
  }
  drag = null
  dragId.value = null
}

onBeforeUnmount(() => window.removeEventListener('pointermove', onPointerMove))

onMounted(() => centerCurrent(false))
watch(() => project.currentId, () => centerCurrent())
watch(() => project.versions.length, () => centerCurrent())
</script>

<template>
  <section class="tree" aria-labelledby="tree-title">
    <div class="tree-bar">
      <div class="title">
        <GitBranch :size="16" aria-hidden="true" />
        <h2 id="tree-title">Árbol de versiones</h2>
        <span class="count">{{ project.versions.length }} {{ project.versions.length === 1 ? 'versión' : 'versiones' }}</span>
      </div>
      <div class="zoom" role="group" aria-label="Zoom del árbol">
        <button class="btn btn-ghost icon-btn" aria-label="Alejar" title="Alejar" @click="setZoom(zoom - 0.15)"><ZoomOut :size="16" /></button>
        <button class="btn btn-ghost btn-sm zoom-val" title="Restablecer al 100 %" @click="setZoom(1)">{{ Math.round(zoom * 100) }} %</button>
        <button class="btn btn-ghost icon-btn" aria-label="Acercar" title="Acercar" @click="setZoom(zoom + 0.15)"><ZoomIn :size="16" /></button>
        <button class="btn btn-ghost icon-btn" aria-label="Ir a la versión actual" title="Ir a la versión actual" :disabled="!project.current" @click="centerCurrent()"><LocateFixed :size="16" /></button>
        <button v-if="hasManual" class="btn btn-ghost icon-btn" aria-label="Reordenar el árbol" title="Reordenar" @click="project.resetPositions()"><LayoutGrid :size="16" /></button>
        <button class="btn btn-ghost icon-btn" aria-label="Plegar el árbol" title="Plegar el árbol" @click="ui.treeCollapsed = true"><PanelLeftClose :size="16" /></button>
      </div>
    </div>
    <p class="legend">
      <span class="dir">→ evolución</span><span class="dir">↓ alternativas</span>
      <span v-for="(k, id) in VERSION_KINDS" :key="id" class="lg" :data-task="k.task"><i></i>{{ k.label }}</span>
    </p>

    <div ref="scroller" class="canvas scroll" @pointerdown="onPointerDown">
      <div v-if="project.versions.length === 0" class="empty" aria-hidden="true">
        <div class="ghost-card"><span class="vtag">V1</span><i></i><i></i></div>
      </div>
      <div v-else class="sizer" :style="{ width: layout.width * zoom + 'px', height: layout.height * zoom + 'px' }">
        <div class="world" :style="{ width: layout.width + 'px', height: layout.height + 'px', transform: `scale(${zoom})` }">
          <svg class="edges" :width="layout.width" :height="layout.height" aria-hidden="true">
            <defs>
              <marker id="wt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" class="arrow" />
              </marker>
              <marker id="wt-arrow-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" class="arrow on" />
              </marker>
            </defs>
            <path
              v-for="e in layout.edges"
              :key="e.id"
              :d="e.d"
              :class="['edge', e.kind, { 'on-path': path.has(e.to.id) && e.kind === 'parent' }]"
              :data-task="kindTask(e.to)"
              :marker-end="e.kind === 'parent' ? (path.has(e.to.id) ? 'url(#wt-arrow-on)' : 'url(#wt-arrow)') : undefined"
            />
          </svg>
          <VersionCard
            v-for="n in layout.nodes"
            :key="n.version.id"
            :version="n.version"
            :style="{ left: n.x + 'px', top: n.y + 'px' }"
            :on-path="path.has(n.version.id)"
            :off-path="showOffPath && !path.has(n.version.id) && !project.children(project.currentId).some((c) => c.id === n.version.id)"
            :dragging="dragId === n.version.id"
            :is-source="sourceIds.has(n.version.id) && n.version.id !== ui.combine?.baseId"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.tree {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  background: var(--canvas);
  border-right: 1px solid var(--line);
}
.tree-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px 8px;
  padding: 8px 10px 4px 14px;
}
.title {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.title h2 {
  font-size: 14px;
  white-space: nowrap;
}
.count {
  font-size: 12px;
  color: var(--ink-3);
  white-space: nowrap;
}
.zoom {
  display: flex;
  align-items: center;
  margin-left: auto;
}
.zoom-val {
  min-width: 54px;
  font-variant-numeric: tabular-nums;
}
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  padding: 0 14px 8px;
  font-size: 11px;
  color: var(--ink-2);
}
.lg {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.lg i {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  background: var(--task);
}
.canvas {
  position: relative;
  cursor: grab;
  background-color: var(--canvas);
  background-image: radial-gradient(var(--canvas-dot) 1px, transparent 1px);
  background-size: 16px 16px;
  border-top: 1px solid var(--line);
}
.sizer {
  position: relative;
}
.world {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
}
.canvas:active {
  cursor: grabbing;
}
.edges {
  position: absolute;
  pointer-events: none;
  inset: 0;
  overflow: visible;
}
.edge {
  fill: none;
  stroke: #b3bdc7;
  stroke-width: 2;
}
.arrow {
  fill: #b3bdc7;
}
.arrow.on {
  fill: var(--ink);
}
.edge.on-path {
  stroke: var(--ink);
  stroke-width: 2.5;
}
.edge.source {
  stroke: var(--t5);
  stroke-dasharray: 5 5;
  stroke-width: 2;
}
.empty {
  padding: 28px;
}
.ghost-card {
  width: 228px;
  height: 150px;
  padding: 12px;
  display: grid;
  align-content: start;
  gap: 10px;
  border: 2px dashed var(--line-strong);
  border-radius: var(--radius);
  background: rgba(255, 255, 255, 0.6);
}
.ghost-card .vtag {
  justify-self: start;
  opacity: 0.4;
}
.ghost-card i {
  display: block;
  height: 40px;
  border-radius: 6px;
  background: var(--paper-3);
}
.ghost-card i:last-child {
  height: 12px;
  width: 60%;
}
</style>
