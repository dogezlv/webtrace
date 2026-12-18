<script setup>
/**
 * Tarea 4 · Comparar y recuperar. Reconocer en vez de recordar: cada versión se encuentra
 * por su miniatura, su nombre o la instrucción que la creó (Necesidades #7 y #8).
 */
import { computed, ref, watch } from 'vue'
import { Search, GitCompare, CornerDownRight, Trash2, Star } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useTelemetry } from '@/stores/telemetry.js'
import { useStudio } from '@/composables/useStudio.js'
import { VERSION_KINDS } from '@/lib/tasks.js'
import NoVersion from '@/components/studio/panels/NoVersion.vue'

const project = useProject()
const ui = useUi()
const telemetry = useTelemetry()
const studio = useStudio()

const query = ref('')
const filter = ref('todas')
const aId = ref(null)
const bId = ref(null)

function defaults() {
  const cur = project.current
  bId.value = cur?.id || null
  aId.value = cur?.parentId || project.readyVersions.find((v) => v.id !== cur?.id)?.id || null
}
defaults()
watch(() => project.currentId, () => !ui.compare && defaults())

const list = computed(() => {
  const q = query.value.trim().toLowerCase()
  return [...project.readyVersions]
    .reverse()
    .filter((v) => (filter.value === 'guardadas' ? v.starred : filter.value === 'todas' ? true : v.kind === filter.value))
    .filter((v) => !q || `${v.label} ${v.title} ${v.instruction} ${v.summary}`.toLowerCase().includes(q))
})

let searchLogged = false
watch(query, (q) => {
  if (q && !searchLogged) {
    telemetry.log('history.search')
    searchLogged = true
  }
})

function ago(ts) {
  const s = Math.round((Date.now() - ts) / 1000)
  if (s < 60) return 'hace un momento'
  if (s < 3600) return `hace ${Math.round(s / 60)} min`
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`
  return new Date(ts).toLocaleDateString('es')
}

function firstLine(text) {
  return String(text || '').split('\n')[0]
}

function compare() {
  studio.openCompare(aId.value, bId.value)
}

function compareWithParent() {
  const cur = project.current
  if (!cur?.parentId) return
  aId.value = cur.parentId
  bId.value = cur.id
  compare()
}
</script>

<template>
  <NoVersion v-if="!project.current" />
  <div v-else class="recover">
    <section class="cmp">
      <h3 class="section-title"><GitCompare :size="14" /> Comparar</h3>
      <div class="pair">
        <label class="field">
          <span>A</span>
          <select v-model="aId" class="select">
            <option v-for="v in project.readyVersions" :key="v.id" :value="v.id">{{ v.label }} · {{ v.title }}</option>
          </select>
        </label>
        <label class="field">
          <span>B</span>
          <select v-model="bId" class="select">
            <option v-for="v in project.readyVersions" :key="v.id" :value="v.id">{{ v.label }} · {{ v.title }}</option>
          </select>
        </label>
      </div>
      <div class="row">
        <button class="btn btn-task" :disabled="!aId || !bId || aId === bId" @click="compare"><GitCompare :size="15" /> A ↔ B</button>
        <button class="btn" :disabled="!project.current.parentId" @click="compareWithParent">Con la anterior</button>
      </div>
      <button v-if="ui.compare" class="btn btn-sm btn-ghost" @click="ui.compare = null">Cerrar comparación</button>
    </section>

    <section>
      <h3 class="section-title">Historial · {{ list.length }} de {{ project.readyVersions.length }}</h3>
      <label class="search">
        <Search :size="15" aria-hidden="true" />
        <input v-model="query" class="input" type="search" placeholder="Buscar" aria-label="Buscar versiones" />
      </label>
      <div class="chips" role="group" aria-label="Filtrar versiones">
        <button class="chip" :aria-pressed="filter === 'todas'" @click="filter = 'todas'">Todas</button>
        <button class="chip" :aria-pressed="filter === 'guardadas'" @click="filter = 'guardadas'"><Star :size="12" /> Destacadas</button>
        <button v-for="(k, id) in VERSION_KINDS" :key="id" class="chip" :aria-pressed="filter === id" @click="filter = id">{{ k.label }}</button>
      </div>

      <ul class="list">
        <li v-for="v in list" :key="v.id" :data-task="VERSION_KINDS[v.kind]?.task" :class="{ current: v.id === project.currentId }">
          <button class="main" :aria-current="v.id === project.currentId ? 'true' : undefined" @click="studio.selectVersion(v.id, 'history')">
            <span class="top">
              <span class="vtag">{{ v.label }}</span>
              <strong>{{ v.title }}</strong>
              <Star v-if="v.starred" :size="12" class="star" aria-label="Destacada" />
            </span>
            <span class="instr">{{ firstLine(v.instruction) }}</span>
            <span class="meta">
              <i></i>{{ VERSION_KINDS[v.kind]?.label }} · {{ ago(v.createdAt) }}
              <template v-if="v.parentId"> · sale de {{ project.get(v.parentId)?.label }}</template>
              <template v-if="project.children(v.id).length"> · {{ project.children(v.id).length }} {{ project.children(v.id).length === 1 ? 'rama' : 'ramas' }}</template>
            </span>
          </button>
          <div class="acts">
            <button class="btn btn-sm" :class="{ picked: aId === v.id }" :aria-pressed="aId === v.id" title="Usar como A en la comparación" @click="aId = v.id">A</button>
            <button class="btn btn-sm" :class="{ picked: bId === v.id }" :aria-pressed="bId === v.id" title="Usar como B en la comparación" @click="bId = v.id">B</button>
            <button class="btn btn-sm" :disabled="v.id === project.currentId && !ui.compare" title="Ir a esta versión y seguir trabajando desde ella" @click="studio.continueFrom(v.id)">
              <CornerDownRight :size="13" /> Continuar desde aquí
            </button>
            <button v-if="project.isLeaf(v.id)" class="btn btn-sm btn-ghost icon-btn" :aria-label="`Eliminar ${v.label}`" title="Eliminar (se puede deshacer)" @click="studio.deleteVersion(v.id)">
              <Trash2 :size="14" />
            </button>
          </div>
        </li>
      </ul>
      <p v-if="!list.length" class="hint">Ninguna versión coincide con la búsqueda.</p>
    </section>
  </div>
</template>

<style scoped>
.recover {
  display: grid;
  gap: 16px;
}
.cmp {
  display: grid;
  gap: 8px;
  padding: 12px;
  border-radius: var(--radius);
  background: var(--paper-2);
  border: 1px solid var(--line);
}
.cmp .section-title {
  display: flex;
  gap: 6px;
  align-items: center;
  margin: 0;
}
.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.row {
  display: flex;
  gap: 6px;
}
.search {
  position: relative;
  display: block;
  margin-bottom: 8px;
}
.search svg {
  position: absolute;
  left: 9px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--ink-3);
}
.search .input {
  padding-left: 30px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 10px;
}
.chip {
  min-height: 26px;
  font-size: 12px;
}
.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}
.list li {
  border: 1px solid var(--line);
  border-left: 4px solid var(--task);
  border-radius: var(--radius-s);
  background: var(--paper);
}
.list li.current {
  border-color: var(--ink);
  border-left-color: var(--task);
  box-shadow: 0 0 0 1px var(--ink);
}
.main {
  width: 100%;
  display: grid;
  gap: 3px;
  padding: 8px 10px 4px;
  border: 0;
  background: none;
  text-align: left;
  cursor: pointer;
}
.top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.top strong {
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.star {
  color: #b77900;
  fill: #f2b72f;
  flex: none;
}
.instr {
  font-size: 12px;
  color: var(--ink-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 11px;
  color: var(--ink-3);
}
.meta i {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: var(--task);
}
.here {
  margin-left: auto;
  background: var(--ink);
  color: #fff;
  padding: 0 6px;
  border-radius: 999px;
}
.acts {
  display: flex;
  gap: 4px;
  padding: 0 8px 8px 10px;
  align-items: center;
}
.acts .btn {
  min-height: 26px;
  font-size: 11px;
}
.acts .picked {
  background: var(--t4);
  border-color: var(--t4);
  color: #fff;
}
</style>
