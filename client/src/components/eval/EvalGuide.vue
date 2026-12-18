<script setup>
/** Control flotante de la prueba: número de tarea, cronómetro y pregunta SEQ. No indica qué hacer: el escenario lo lee quien facilita. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Timer, ChevronDown, ChevronUp, Play, Flag, CircleX, Pause } from 'lucide-vue-next'
import { useEvaluation } from '@/stores/evaluation.js'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { SCENARIOS, SEQ_QUESTION } from '@/lib/evaluationPlan.js'
import { seedProject } from '@/lib/seed.js'

const evaluation = useEvaluation()
const project = useProject()
const ui = useUi()

const collapsed = ref(false)
const now = ref(Date.now())
const seq = ref(null)
const notes = ref('')
let timer
onMounted(() => (timer = setInterval(() => (now.value = Date.now()), 1000)))
onBeforeUnmount(() => clearInterval(timer))

const record = computed(() => evaluation.currentTask)
const scenario = computed(() => SCENARIOS.find((s) => s.task === record.value?.task))
const index = computed(() => (record.value ? record.value.task : 5))

const elapsed = computed(() => {
  const r = record.value
  if (!r?.startedAt) return '0:00'
  const s = Math.round(((r.endedAt || now.value) - r.startedAt) / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
})

watch(
  () => record.value?.status,
  (s) => {
    if (s === 'rating') {
      seq.value = null
      notes.value = ''
      collapsed.value = false
    }
  },
)

async function begin() {
  if (project.readyVersions.length < scenario.value.needsVersions) {
    ui.clearWork()
    seedProject(project)
    ui.selectedSid = null
  }
  evaluation.beginTask()
  collapsed.value = false
}

function rate() {
  evaluation.rateTask(seq.value, notes.value)
}
</script>

<template>
  <aside v-if="record" class="guide" :class="{ collapsed }" aria-label="Control de la prueba">
    <div class="ghead">
      <div class="gt">
        <strong>Tarea {{ index }} de 5</strong>
      </div>
      <span v-if="record.status !== 'pending'" class="time" :aria-label="`Tiempo ${elapsed}`"><Timer :size="14" /> {{ elapsed }}</span>
      <button class="btn btn-ghost icon-btn" :aria-expanded="!collapsed" :aria-label="collapsed ? 'Mostrar la guía' : 'Minimizar la guía'" @click="collapsed = !collapsed">
        <ChevronUp v-if="collapsed" :size="16" /><ChevronDown v-else :size="16" />
      </button>
    </div>

    <div v-show="!collapsed" class="gbody">
      <template v-if="record.status === 'pending'">
        <button class="btn btn-primary btn-block" @click="begin"><Play :size="15" /> Empezar</button>
      </template>

      <template v-else-if="record.status === 'running'">
        <div class="row">
          <button class="btn btn-primary" @click="evaluation.endTask('completada')"><Flag :size="15" /> La terminé</button>
          <button class="btn" @click="evaluation.endTask('no completada')"><CircleX :size="15" /> No pude terminarla</button>
        </div>
      </template>

      <template v-else-if="record.status === 'rating'">
        <fieldset class="seq">
          <legend>{{ SEQ_QUESTION }}</legend>
          <div class="scale">
            <label v-for="n in 7" :key="n" :class="{ on: seq === n }">
              <input v-model="seq" type="radio" name="seq" :value="n" />
              <span>{{ n }}</span>
            </label>
          </div>
          <div class="ends"><span>Muy difícil</span><span>Muy fácil</span></div>
        </fieldset>
        <label class="field">
          <span>Observaciones <small class="hint">(facilitador, opcional)</small></span>
          <textarea v-model="notes" class="textarea" rows="2" ></textarea>
        </label>
        <button class="btn btn-primary btn-block" :disabled="!seq" @click="rate">{{ record.task === 5 ? 'Guardar e ir al cuestionario' : 'Guardar y pasar a la siguiente tarea' }}</button>
      </template>

      <button class="link" @click="evaluation.close()"><Pause :size="12" /> Pausar la sesión</button>
    </div>
  </aside>
</template>

<style scoped>
.guide {
  position: fixed;
  left: 354px;
  bottom: 14px;
  width: 360px;
  max-height: calc(100vh - 120px);
  overflow: auto;
  z-index: 2500;
  background: var(--paper);
  border: 1px solid var(--line-strong);
  border-top: 5px solid var(--ink);
  border-radius: var(--radius-l);
  box-shadow: var(--shadow-pop);
}
.ghead {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 8px 8px 12px;
}
.gt {
  flex: 1;
  min-width: 0;
}
.small {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--primary);
  font-weight: 600;
}
.time {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--paper-3);
}
.gbody {
  padding: 0 12px 12px;
  display: grid;
  gap: 10px;
}
.scenario {
  padding: 10px;
  border-radius: var(--radius-s);
  background: color-mix(in srgb, var(--primary) 7%, white);
  font-size: 13px;
}
.criteria {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 4px;
  font-size: 13px;
}
.criteria li {
  display: flex;
  gap: 6px;
  align-items: flex-start;
  color: var(--ink-3);
}
.criteria li svg {
  flex: none;
  margin-top: 2px;
}
.criteria li.ok {
  color: var(--ok);
  font-weight: 600;
}
.row {
  display: flex;
  gap: 6px;
}
.seq {
  border: 0;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}
.seq legend {
  font-weight: 700;
  font-size: 13px;
  margin-bottom: 6px;
}
.scale {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}
.scale label {
  display: grid;
  place-items: center;
  height: 34px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-s);
  cursor: pointer;
  font-weight: 700;
}
.scale label.on {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}
.scale input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.scale label:focus-within {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
.ends {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ink-3);
}
.link {
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  background: none;
  padding: 0;
  color: var(--ink-3);
  font-size: 12px;
  text-decoration: underline;
  cursor: pointer;
}
</style>
