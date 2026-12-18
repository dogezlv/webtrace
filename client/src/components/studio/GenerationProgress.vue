<script setup>
/** Retroalimentación continua durante la síntesis (Necesidad #4): etapa, bloques que llegan y tiempo. */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Check, LoaderCircle, Square } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useStudio } from '@/composables/useStudio.js'
import { sectionMeta } from '@/lib/presets.js'

const project = useProject()
const ui = useUi()
const studio = useStudio()
const now = ref(Date.now())
let timer
onMounted(() => (timer = setInterval(() => (now.value = Date.now()), 500)))
onBeforeUnmount(() => clearInterval(timer))

const gen = computed(() => ui.generation)
const version = computed(() => project.get(gen.value?.vid))
const elapsed = computed(() => Math.max(0, Math.round((now.value - (gen.value?.startedAt || now.value)) / 1000)))
const expected = computed(() => version.value?.brief?.sections || [])
const stages = computed(() => {
  const s = gen.value?.stage
  return [
    { id: 'sending', label: 'Enviando el encargo', state: s === 'sending' ? 'active' : 'done' },
    { id: 'writing', label: `Escribiendo bloques (${gen.value?.done || 0} de ${gen.value?.total || 0})`, state: s === 'writing' ? 'active' : s === 'sending' ? 'todo' : 'done' },
    { id: 'ready', label: 'Página lista en el árbol', state: 'todo' },
  ]
})
</script>

<template>
  <div v-if="gen" class="progress" role="status" aria-live="polite">
    <div class="top">
      <strong>Generando {{ version?.label }}</strong>
      <span class="time">{{ elapsed }} s</span>
    </div>
    <div class="bar" aria-hidden="true"><i :style="{ width: ((gen.done + (gen.stage === 'writing' ? 0.5 : 0)) / gen.total) * 100 + '%' }"></i></div>
    <ol class="stages">
      <li v-for="s in stages" :key="s.id" :class="s.state">
        <Check v-if="s.state === 'done'" :size="14" />
        <LoaderCircle v-else-if="s.state === 'active'" :size="14" class="spin" />
        <span v-else class="dot"></span>
        {{ s.label }}
      </li>
    </ol>
    <ul class="blocks">
      <li v-for="(type, i) in expected" :key="type + i" :class="{ ok: i < gen.done, now: i === gen.done && gen.stage === 'writing' }">
        <Check v-if="i < gen.done" :size="12" />
        <LoaderCircle v-else-if="i === gen.done && gen.stage === 'writing'" :size="12" class="spin" />
        {{ sectionMeta(type).name }}
      </li>
    </ul>
    <button class="btn btn-danger btn-block" @click="studio.cancelGeneration()"><Square :size="13" /> Cancelar generación</button>
  </div>
</template>

<style scoped>
.progress {
  border: 1px solid color-mix(in srgb, var(--t1) 35%, white);
  background: color-mix(in srgb, var(--t1) 5%, white);
  border-radius: var(--radius);
  padding: 12px;
  display: grid;
  gap: 10px;
}
.top {
  display: flex;
  justify-content: space-between;
}
.time {
  font-variant-numeric: tabular-nums;
  color: var(--ink-2);
}
.bar {
  height: 8px;
  border-radius: 4px;
  background: var(--paper-3);
  overflow: hidden;
}
.bar i {
  display: block;
  height: 100%;
  background: var(--t1);
  transition: width 0.4s;
}
.stages {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 4px;
  font-size: 13px;
}
.stages li {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--ink-3);
}
.stages li.done {
  color: var(--ok);
}
.stages li.active {
  color: var(--ink);
  font-weight: 600;
}
.dot {
  width: 14px;
  height: 14px;
  border: 2px solid var(--line-strong);
  border-radius: 50%;
}
.blocks {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.blocks li {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--paper-3);
  color: var(--ink-3);
}
.blocks li.ok {
  background: var(--ok-tint);
  color: var(--ok);
}
.blocks li.now {
  background: color-mix(in srgb, var(--t1) 14%, white);
  color: var(--t1);
  font-weight: 600;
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
