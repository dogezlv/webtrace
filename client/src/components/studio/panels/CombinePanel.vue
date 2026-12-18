<script setup>
/**
 * Tarea 5 · Combinar. Sustituye el "copiar y pegar JSX entre respuestas" del análisis:
 * se eligen bloques de otras versiones y heredan el estilo de la base, sin reconciliar CSS a mano.
 */
import { computed, onMounted, watch } from 'vue'
import { ArrowUp, ArrowDown, X, Plus, Save, RotateCcw, LoaderCircle } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useTelemetry } from '@/stores/telemetry.js'
import { useStudio } from '@/composables/useStudio.js'
import NoVersion from '@/components/studio/panels/NoVersion.vue'

const project = useProject()
const ui = useUi()
const telemetry = useTelemetry()
const studio = useStudio()
const current = computed(() => project.current)
const active = computed(() => ui.combine && ui.combine.baseId === current.value?.id)

/** La combinación empieza sola sobre la versión actual; cambiar de versión en el árbol cambia la base. */
function ensureStarted() {
  const cur = project.current
  if (!cur || cur.status !== 'ready') return
  if (ui.combine && (ui.combine.dirty || ui.combine.baseId === cur.id)) return
  studio.startCombine()
}
onMounted(ensureStarted)
watch(() => [project.currentId, project.current?.status], ensureStarted)

function sectionOf(versionId, sid) {
  return project.get(versionId)?.sections.find((s) => s.sid === sid)
}

const rows = computed(() =>
  (ui.combine?.rows || []).map((r) => ({ ...r, section: sectionOf(r.versionId, r.sid), version: project.get(r.versionId) })).filter((r) => r.section),
)

/** Bloques del mismo tipo en todas las versiones, sin repetir los idénticos. */
function candidates(row) {
  const seen = new Map()
  const out = []
  project.readyVersions.forEach((v) =>
    v.sections
      .filter((s) => s.type === row.section.type)
      .forEach((s) => {
        const key = `${v.id}:${s.sid}`
        const dupOf = seen.get(s.html)
        if (dupOf && key !== `${row.versionId}:${row.sid}`) return
        if (!dupOf) seen.set(s.html, v.label)
        const notes = [v.id === ui.combine.baseId && 'base', dupOf && `igual que en ${dupOf}`].filter(Boolean)
        out.push({ key, versionId: v.id, sid: s.sid, label: `${v.label} · ${s.name}${notes.length ? ` (${notes.join(', ')})` : ''}` })
      }),
  )
  return out
}

const addable = computed(() =>
  project.readyVersions.map((v) => ({ version: v, sections: v.sections })).filter((g) => g.sections.length),
)

function markDirty() {
  ui.combine.dirty = true
}

function choose(index, key) {
  const [versionId, sid] = key.split(':')
  const row = ui.combine.rows[index]
  row.versionId = versionId
  row.sid = sid
  markDirty()
  telemetry.log('combine.pick', { foreign: versionId !== ui.combine.baseId })
  const target = studio.combinedSections()[index]
  if (target) ui.focusSection(target.sid)
}

function move(i, dir) {
  const list = ui.combine.rows
  const j = i + dir
  if (j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j], list[i]]
  markDirty()
}

function remove(i) {
  ui.combine.rows.splice(i, 1)
  markDirty()
}

function add(key) {
  if (!key) return
  const [versionId, sid] = key.split(':')
  const list = ui.combine.rows
  const footerIndex = list.findIndex((r) => sectionOf(r.versionId, r.sid)?.type === 'footer')
  const row = { key: `add-${Date.now()}`, versionId, sid }
  if (footerIndex >= 0 && sectionOf(versionId, sid)?.type !== 'footer') list.splice(footerIndex, 0, row)
  else list.push(row)
  markDirty()
  telemetry.log('combine.pick', { foreign: versionId !== ui.combine.baseId, added: true })
}

function reset() {
  studio.startCombine()
  telemetry.log('combine.reset')
}
</script>

<template>
  <NoVersion v-if="!current" />
  <div v-else class="combine">
    <p v-if="!active" class="wait"><LoaderCircle :size="15" class="spin" /></p>
    <template v-if="active">
      <p class="base"><span class="label">Base</span> <span class="vtag">{{ current.label }}</span> {{ current.title }}</p>

      <section>
        <h3 class="section-title">Bloques</h3>
        <ol class="rows">
          <li v-for="(r, i) in rows" :key="r.key" :class="{ foreign: r.versionId !== ui.combine.baseId }">
            <div class="rhead">
              <span class="pos">{{ i + 1 }}</span>
              <strong>{{ r.section.name }}</strong>
              <span class="vtag" :class="{ ext: r.versionId !== ui.combine.baseId }">{{ r.version.label }}</span>
              <span class="tools">
                <button class="btn btn-ghost icon-btn" :disabled="i === 0" :aria-label="`Subir ${r.section.name}`" @click="move(i, -1)"><ArrowUp :size="14" /></button>
                <button class="btn btn-ghost icon-btn" :disabled="i === rows.length - 1" :aria-label="`Bajar ${r.section.name}`" @click="move(i, 1)"><ArrowDown :size="14" /></button>
                <button class="btn btn-ghost icon-btn" :aria-label="`Quitar ${r.section.name}`" @click="remove(i)"><X :size="14" /></button>
              </span>
            </div>
            <label class="pick">
              <span class="sr-only">Tomar {{ r.section.name }} de</span>
              <span aria-hidden="true">Tomar de</span>
              <select class="select" :value="`${r.versionId}:${r.sid}`" @change="choose(i, $event.target.value)">
                <option v-for="c in candidates(r)" :key="c.key" :value="c.key">{{ c.label }}</option>
              </select>
            </label>
          </li>
        </ol>
      </section>

      <label class="field">
        <span><Plus :size="13" /> Añadir bloque</span>
        <select class="select" value="" @change="add($event.target.value), ($event.target.value = '')">
          <option value="" disabled>—</option>
          <optgroup v-for="g in addable" :key="g.version.id" :label="`${g.version.label} · ${g.version.title}`">
            <option v-for="s in g.sections" :key="s.sid" :value="`${g.version.id}:${s.sid}`">{{ s.name }}</option>
          </optgroup>
        </select>
      </label>

      <div class="go">
        <button class="btn btn-task btn-block" :disabled="!ui.combine.dirty" @click="studio.createCombined()"><Save :size="15" /> Crear versión combinada</button>
        <button class="btn btn-block" :disabled="!ui.combine.dirty" @click="reset"><RotateCcw :size="15" /> Restablecer</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.combine {
  display: grid;
  gap: 14px;
}
.rows {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}
.rows li {
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
  padding: 6px 8px 8px;
  display: grid;
  gap: 6px;
  background: var(--paper);
}
.rows li.foreign {
  border-color: color-mix(in srgb, var(--t5) 50%, white);
  box-shadow: inset 3px 0 0 var(--t5);
  background: color-mix(in srgb, var(--t5) 4%, white);
}
.rhead {
  display: flex;
  align-items: center;
  gap: 6px;
}
.rhead strong {
  flex: 1;
  font-size: 13px;
}
.pos {
  font-weight: 700;
  color: var(--ink-3);
  width: 16px;
}
.vtag.ext {
  background: var(--t5);
}
.tools {
  display: flex;
}
.tools .icon-btn {
  width: 26px;
  min-height: 26px;
}
.pick {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--ink-2);
}
.pick .select {
  padding: 4px 6px;
  font-size: 12px;
}
.field > span {
  display: flex;
  align-items: center;
  gap: 4px;
}
.go {
  display: grid;
  gap: 6px;
  position: sticky;
  bottom: -24px;
  background: var(--paper);
  padding: 10px 0;
  border-top: 3px solid var(--task);
}
.base {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  min-width: 0;
}
.base .label {
  font-size: 11px;
  font-weight: 700;
  color: var(--ink-3);
  text-transform: none;
}
.wait {
  color: var(--ink-3);
}
</style>
