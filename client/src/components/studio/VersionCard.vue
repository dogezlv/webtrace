<script setup>
import { computed, nextTick, ref } from 'vue'
import { Star, LoaderCircle, CircleAlert } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useStudio } from '@/composables/useStudio.js'
import { VERSION_KINDS } from '@/lib/tasks.js'
import { buildDocument } from '@/lib/pageBuilder.js'
import { TOKEN_LABELS } from '@/lib/presets.js'
import { CARD_W, CARD_H } from '@/lib/treeLayout.js'

const props = defineProps({
  version: { type: Object, required: true },
  onPath: Boolean,
  offPath: Boolean,
  isSource: Boolean,
  dragging: Boolean,
})

const project = useProject()
const ui = useUi()
const studio = useStudio()
const renaming = ref(false)
const draftTitle = ref('')
const input = ref(null)

const kind = computed(() => VERSION_KINDS[props.version.kind] || VERSION_KINDS.encargo)
const isCurrent = computed(() => project.currentId === props.version.id)
const generating = computed(() => ui.generation?.vid === props.version.id)
const compareRole = computed(() => {
  if (!ui.compare) return ''
  if (ui.compare.aId === props.version.id) return 'A'
  if (ui.compare.bId === props.version.id) return 'B'
  return ''
})

const THUMB_W = CARD_W - 16
const THUMB_H = 104
const PAGE_W = 1280
const scale = THUMB_W / PAGE_W
const thumbDoc = computed(() =>
  props.version.sections.length ? buildDocument({ sections: props.version.sections, tokens: props.version.tokens }) : '',
)

const changeText = computed(() => {
  const v = props.version
  const names = v.changes.sections.map((sid) => v.sections.find((s) => s.sid === sid)?.name).filter(Boolean)
  if (v.kind === 'encargo') return `${v.sections.length} bloques`
  if (v.kind === 'estilo') return v.changes.tokens.map((k) => TOKEN_LABELS[k]).slice(0, 2).join(', ') + (v.changes.tokens.length > 2 ? '…' : '')
  return names.length ? `Cambió: ${names.join(', ')}` : 'Sin cambios de bloque'
})

function select() {
  if (!renaming.value) studio.selectVersion(props.version.id)
}

async function startRename() {
  draftTitle.value = props.version.title
  renaming.value = true
  await nextTick()
  input.value?.select()
}

function commitRename() {
  project.rename(props.version.id, draftTitle.value)
  renaming.value = false
}
</script>

<template>
  <article
    class="vcard"
    :data-task="kind.task"
    :class="{ current: isCurrent, 'on-path': onPath && !isCurrent, 'off-path': offPath, source: isSource, generating, dragging }"
    :style="{ width: CARD_W + 'px', height: CARD_H + 'px' }"
    :data-vid="version.id"
  >
    <div class="vhead">
      <span class="vtag">{{ version.label }}</span>
      <input
        v-if="renaming"
        ref="input"
        v-model="draftTitle"
        class="rename"
        aria-label="Nombre de la versión"
        @blur="commitRename"
        @keydown.enter="commitRename"
        @keydown.esc="renaming = false"
      />
      <span v-else class="vtitle" :title="version.title + ' (doble clic para renombrar)'" @dblclick="startRename">{{ version.title }}</span>
      <button
        class="star"
        :class="{ on: version.starred }"
        :aria-pressed="version.starred"
        :aria-label="version.starred ? 'Quitar de destacadas' : 'Destacar'"
        :title="version.starred ? 'Destacada' : 'Destacar'"
        @click.stop="project.toggleStar(version.id)"
      >
        <Star :size="14" />
      </button>
    </div>

    <button class="vbody" :aria-current="isCurrent ? 'true' : undefined" :aria-label="`Ver ${version.label}: ${version.title}`" @click="select">
      <div class="thumb">
        <iframe
          v-if="thumbDoc"
          :srcdoc="thumbDoc"
          sandbox=""
          tabindex="-1"
          aria-hidden="true"
          loading="lazy"
          :style="{ width: PAGE_W + 'px', height: THUMB_H / scale + 'px', transform: `scale(${scale})` }"
        ></iframe>
        <div v-if="generating" class="gen">
          <LoaderCircle :size="18" class="spin" />
          <span>Generando {{ ui.generation.done }}/{{ ui.generation.total }}</span>
          <div class="bar"><i :style="{ width: (ui.generation.done / ui.generation.total) * 100 + '%' }"></i></div>
        </div>
        <div v-else-if="version.status === 'partial'" class="partial"><CircleAlert :size="14" /> Incompleta</div>
      </div>
      <div class="vfoot">
        <span class="kind"><i></i>{{ kind.label }}</span>
        <span class="change">{{ changeText }}</span>
      </div>
    </button>

    <span v-if="compareRole" class="cmp">{{ compareRole }}</span>
    <span v-if="isSource" class="src">Fuente</span>
  </article>
</template>

<style scoped>
.vcard {
  position: absolute;
  display: flex;
  flex-direction: column;
  background: var(--paper);
  transition: opacity 0.15s, box-shadow 0.15s;
  touch-action: none;
  user-select: none;
  border: 1px solid var(--line-strong);
  border-top: 4px solid var(--task);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}
.vcard.on-path {
  border-color: var(--ink-3);
  border-top-color: var(--task);
}
.vcard.current {
  outline: 3px solid var(--task);
  outline-offset: 3px;
  box-shadow: 0 10px 28px rgba(24, 34, 44, 0.22);
  z-index: 2;
}
.vcard.off-path {
  opacity: 0.62;
}
.vcard.off-path:hover {
  opacity: 1;
}
.vcard.dragging {
  opacity: 0.92;
  box-shadow: 0 16px 36px rgba(24, 34, 44, 0.3);
  z-index: 5;
  cursor: grabbing;
}
.vhead {
  cursor: grab;
}
.vcard.source {
  outline: 3px dashed var(--t5);
  outline-offset: 2px;
}
.vhead {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 6px 4px 8px;
  min-height: 34px;
}
.vtitle {
  flex: 1;
  min-width: 0;
  font-weight: 700;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rename {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  padding: 2px 4px;
  border: 1px solid var(--primary);
  border-radius: 4px;
}
.star {
  border: 0;
  background: none;
  padding: 3px;
  border-radius: 4px;
  color: var(--ink-3);
  cursor: pointer;
  display: grid;
}
.star:hover {
  background: var(--paper-3);
}
.star.on {
  color: #b77900;
}
.star.on svg {
  fill: #f2b72f;
}
.vbody {
  display: block;
  width: 100%;
  border: 0;
  background: none;
  padding: 0 8px 8px;
  text-align: left;
  cursor: pointer;
  border-radius: 0 0 var(--radius) var(--radius);
}
.thumb {
  position: relative;
  height: 104px;
  border-radius: 6px;
  overflow: hidden;
  background: var(--paper-3);
  border: 1px solid var(--line);
}
.thumb iframe {
  border: 0;
  transform-origin: 0 0;
  pointer-events: none;
  background: #fff;
}
.vbody:hover .thumb {
  border-color: var(--ink-3);
}
.gen {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  font-weight: 600;
}
.bar {
  width: 140px;
  height: 6px;
  border-radius: 3px;
  background: var(--paper-3);
  overflow: hidden;
}
.bar i {
  display: block;
  height: 100%;
  background: var(--t1);
  transition: width 0.3s;
}
.partial {
  position: absolute;
  left: 6px;
  bottom: 6px;
  display: flex;
  gap: 4px;
  align-items: center;
  font-size: 11px;
  font-weight: 600;
  background: var(--warn-tint);
  color: var(--warn);
  padding: 2px 6px;
  border-radius: 4px;
}
.vfoot {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  padding-top: 6px;
  font-size: 11px;
  color: var(--ink-2);
}
.kind {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 600;
  color: var(--task);
  white-space: nowrap;
}
.kind i {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: var(--task);
}
.change {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cmp,
.src {
  position: absolute;
  top: -14px;
  font-size: 11px;
  font-weight: 700;
  padding: 1px 8px;
  border-radius: 999px;
  color: #fff;
}
.cmp {
  right: 10px;
  background: var(--t4);
}
.src {
  right: 10px;
  background: var(--t5);
}
.spin {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
