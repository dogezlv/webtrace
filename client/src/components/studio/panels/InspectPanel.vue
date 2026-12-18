<script setup>
/**
 * Tarea 2 · Inspeccionar y validar. Mapea cada bloque visual con su código y con la instrucción que lo originó
 * (Necesidades #2 y #8) y contrasta lo pedido con lo generado (Necesidad #1).
 */
import { computed, ref, watch } from 'vue'
import { CircleCheck, CircleX, Copy, Code } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useTelemetry } from '@/stores/telemetry.js'
import { useStudio } from '@/composables/useStudio.js'
import { VERSION_KINDS } from '@/lib/tasks.js'
import { sectionMeta } from '@/lib/presets.js'
import NoVersion from '@/components/studio/panels/NoVersion.vue'

const project = useProject()
const ui = useUi()
const telemetry = useTelemetry()
const studio = useStudio()
const current = computed(() => project.current)
const selected = computed(() => current.value?.sections.find((s) => s.sid === ui.selectedSid) || null)
const codeOpen = ref(false)

watch(selected, () => (codeOpen.value = false))

const requirements = computed(() => {
  const v = current.value
  const asked = v?.brief?.sections || []
  const present = v?.sections.map((s) => s.type) || []
  return asked.map((type) => ({ type, name: sectionMeta(type).name, ok: present.includes(type) }))
})
const reqOk = computed(() => requirements.value.filter((r) => r.ok).length)
const askedTypes = computed(() => new Set(requirements.value.map((r) => r.type)))
const missing = computed(() => requirements.value.filter((r) => !r.ok))

const history = computed(() => (selected.value ? project.sectionHistory(current.value.id, selected.value.sid) : []))

function pick(s) {
  ui.focusSection(s.sid)
  ui.interactMode = 'select'
  telemetry.log('inspect.select', { source: 'panel', type: s.type })
}

function toggleCode() {
  codeOpen.value = !codeOpen.value
  if (codeOpen.value) telemetry.log('inspect.code', { scope: 'block' })
}

async function copy() {
  try {
    await navigator.clipboard.writeText(selected.value.html)
    ui.toast(`Código de ${selected.value.name} copiado.`, { tone: 'success' })
  } catch {
    ui.toast('El navegador no permitió copiar.', { tone: 'warn' })
  }
}

function kindLabel(kind) {
  return VERSION_KINDS[kind]?.label || kind
}

</script>

<template>
  <NoVersion v-if="!current" />
  <div v-else class="inspect">
    <section>
      <h3 class="section-title">
        Bloques de {{ current.label }}
        <span v-if="requirements.length" class="req" :class="{ ok: reqOk === requirements.length }">{{ reqOk }}/{{ requirements.length }} pedidos</span>
      </h3>
      <ol class="outline">
        <li v-for="(s, i) in current.sections" :key="s.sid">
          <button :class="{ on: s.sid === ui.selectedSid }" :aria-pressed="s.sid === ui.selectedSid" @click="pick(s)">
            <span class="pos">{{ i + 1 }}</span>
            <span class="nm">{{ s.name }}<small>.s-{{ s.type }}</small></span>
            <CircleCheck v-if="askedTypes.has(s.type)" :size="14" class="asked" aria-label="Pedido en el encargo" />
            <span class="origin" :data-task="VERSION_KINDS[s.origin?.kind]?.task || 1" :title="'Último cambio en ' + s.origin?.label">{{ s.origin?.label }}</span>
          </button>
        </li>
        <li v-for="r in missing" :key="'miss-' + r.type" class="missing">
          <span class="pos"><CircleX :size="14" /></span>
          <span class="nm">{{ r.name }}<small>pedido · falta</small></span>
        </li>
      </ol>
    </section>

    <section v-if="selected" class="detail" aria-live="polite">
      <h3>{{ selected.name }}</h3>
      <div class="trace">
        <p class="label">De dónde viene</p>
        <p>
          Último cambio en <button class="vlink" @click="studio.selectVersion(selected.origin.versionId, 'trace')"><span class="vtag">{{ selected.origin.label }}</span></button>
          · {{ kindLabel(selected.origin.kind) }}
        </p>
        <blockquote>{{ selected.origin.instruction === 'Encargo inicial' ? project.get(selected.origin.versionId)?.instruction?.split('\n')[0] || 'Encargo inicial' : selected.origin.instruction }}</blockquote>
      </div>
      <div v-if="history.length > 1" class="trace">
        <p class="label">Cambios anteriores</p>
        <ol class="hist">
          <li v-for="h in history" :key="h.version.id">
            <button class="vlink" @click="studio.selectVersion(h.version.id, 'trace')"><span class="vtag">{{ h.version.label }}</span></button>
            {{ h.version.kind === 'encargo' ? 'Creado con el encargo' : h.version.instruction }}
          </li>
        </ol>
      </div>
      <div class="row">
        <button class="btn btn-sm" :aria-expanded="codeOpen" @click="toggleCode"><Code :size="14" /> Código</button>
        <button class="btn btn-sm" @click="copy"><Copy :size="14" /> Copiar</button>
      </div>
      <pre v-if="codeOpen" class="code">{{ selected.html }}</pre>
    </section>
  </div>
</template>

<style scoped>
.inspect {
  display: grid;
  gap: 18px;
}
.outline {
  list-style: none;
  margin: 0 0 6px;
  padding: 0;
  display: grid;
  gap: 4px;
}
.outline button {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
  background: var(--paper);
  cursor: pointer;
  text-align: left;
}
.outline button:hover {
  border-color: var(--ink-3);
}
.outline button.on {
  border-color: var(--task);
  background: color-mix(in srgb, var(--task) 8%, white);
  box-shadow: inset 3px 0 0 var(--task);
}
.pos {
  font-weight: 700;
  color: var(--ink-3);
  width: 16px;
}
.nm {
  flex: 1;
  display: grid;
  font-weight: 600;
}
.nm small {
  font-family: var(--mono);
  font-weight: 400;
  font-size: 11px;
  color: var(--ink-3);
}
.origin {
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--task) 14%, white);
  color: color-mix(in srgb, var(--task) 85%, black);
}
.hint {
  display: flex;
  align-items: center;
  gap: 4px;
}
.detail {
  border: 1px solid color-mix(in srgb, var(--task) 40%, white);
  border-left: 4px solid var(--task);
  border-radius: var(--radius);
  padding: 12px;
  display: grid;
  gap: 10px;
}
.detail h3 {
  font-size: 15px;
}
.trace {
  display: grid;
  gap: 4px;
}
.label {
  font-weight: 700;
  font-size: 12px;
  color: var(--ink-2);
}
blockquote {
  margin: 0;
  padding: 6px 10px;
  border-left: 3px solid var(--line-strong);
  background: var(--paper-2);
  color: var(--ink-2);
  font-size: 13px;
  white-space: pre-wrap;
}
.vlink {
  border: 0;
  background: none;
  padding: 0;
  cursor: pointer;
}
.hist {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 4px;
  font-size: 13px;
}
.row {
  display: flex;
  gap: 6px;
}

.code {
  max-height: 300px;
}
.req {
  margin-left: 6px;
  font-size: 11px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--warn-tint);
  color: var(--warn);
}
.req.ok {
  background: var(--ok-tint);
  color: var(--ok);
}
.asked {
  color: var(--ok);
  flex: none;
}
.missing {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: 1px dashed var(--danger);
  border-radius: var(--radius-s);
  color: var(--danger);
}
.missing .nm small {
  color: var(--danger);
}
</style>
