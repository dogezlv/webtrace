<script setup>
import { computed } from 'vue'
import { Download, Plus } from 'lucide-vue-next'
import { useEvaluation } from '@/stores/evaluation.js'
import { SCENARIOS } from '@/lib/evaluationPlan.js'
import { taskById } from '@/lib/tasks.js'

const evaluation = useEvaluation()
const session = computed(() => evaluation.active)
const sum = computed(() => evaluation.summary(session.value))

function fmt(s) {
  if (s == null) return '—'
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function criteriaOf(task) {
  return SCENARIOS.find((s) => s.task === task).criteria
}

function download(kind) {
  const s = session.value
  const name = `webtrace-${s.participant}-${new Date(s.createdAt).toISOString().slice(0, 10)}`
  const text = kind === 'csv' ? evaluation.toCsv([s]) : JSON.stringify(s, null, 2)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: kind === 'csv' ? 'text/csv' : 'application/json' }))
  a.download = `${name}.${kind}`
  a.click()
  URL.revokeObjectURL(a.href)
}
</script>

<template>
  <div v-if="session" class="results">
    <div class="head">
      <div>
        <h1>Resultados · {{ session.participant }}</h1>
        <p class="hint">Perfil {{ session.profile }} · experiencia {{ session.experience }} · IA {{ session.aiMode }}</p>
      </div>
      <div class="row">
        <button class="btn" @click="download('csv')"><Download :size="15" /> CSV</button>
        <button class="btn" @click="download('json')"><Download :size="15" /> JSON</button>
        <button class="btn btn-primary" @click="evaluation.close()"><Plus :size="15" /> Nueva sesión</button>
      </div>
    </div>

    <div class="kpis">
      <div><span class="k">{{ sum.completion == null ? '—' : Math.round(sum.completion * 100) + ' %' }}</span><span>tareas con todos los criterios cumplidos</span></div>
      <div><span class="k">{{ sum.meanSeq?.toFixed(1) ?? '—' }}</span><span>facilidad media (SEQ, de 1 a 7)</span></div>
      <div><span class="k">{{ fmt(sum.totalSeconds) }}</span><span>tiempo total en tareas</span></div>
    </div>

    <h2>Por tarea</h2>
    <table class="table">
      <thead>
        <tr><th>Tarea</th><th>Tiempo</th><th>Criterios</th><th>Éxito</th><th>Según la persona</th><th>SEQ</th><th>Errores</th><th>Ayudas</th></tr>
      </thead>
      <tbody>
        <tr v-for="t in sum.tasks" :key="t.task" :data-task="t.task">
          <td><span class="task-badge">{{ t.task }}</span> {{ taskById(t.task).short }}</td>
          <td>{{ fmt(t.seconds) }}</td>
          <td>
            <ul class="crit">
              <li v-for="c in criteriaOf(t.task)" :key="c.id" :class="{ ok: t.criteria?.[c.id] }">{{ t.criteria?.[c.id] ? '✓' : '✗' }} {{ c.label }}</li>
            </ul>
          </td>
          <td><strong :class="t.success ? 'yes' : 'no'">{{ t.success == null ? '—' : t.success ? 'Sí' : 'No' }}</strong></td>
          <td>{{ t.selfReport ?? '—' }}</td>
          <td>{{ t.seq ?? '—' }}</td>
          <td>{{ t.errors }}</td>
          <td>{{ t.helps }}</td>
        </tr>
      </tbody>
    </table>
    <p class="hint">Errores: propuestas o estilos descartados, generaciones canceladas y fallos. Ayudas: veces que abrió «Cómo se hace» o la ayuda.</p>

    <h2>Cuestionario (1 a 5)</h2>
    <div class="dims">
      <div v-for="d in sum.dims" :key="d.dimension" class="dim">
        <span class="dn">{{ d.dimension }}</span>
        <span class="bar"><i :style="{ width: d.mean ? (d.mean / 5) * 100 + '%' : '0' }"></i></span>
        <span class="dv">{{ d.mean?.toFixed(2) ?? '—' }}</span>
      </div>
    </div>
    <p v-if="session.comments" class="comment">«{{ session.comments }}»</p>

    <h2 v-if="sum.tasks.some((t) => t.notes)">Observaciones</h2>
    <ul class="notes">
      <template v-for="t in sum.tasks" :key="t.task">
        <li v-if="t.notes"><strong>Tarea {{ t.task }}:</strong> {{ t.notes }}</li>
      </template>
    </ul>
  </div>
</template>

<style scoped>
.results {
  display: grid;
  gap: 16px;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}
h1 {
  font-size: 26px;
}
h2 {
  font-size: 18px;
  margin-top: 12px;
}
.row {
  display: flex;
  gap: 6px;
}
.kpis {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.kpis div {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 14px;
  display: grid;
  gap: 4px;
  color: var(--ink-2);
}
.k {
  font-size: 28px;
  font-weight: 800;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
.table {
  width: 100%;
  border-collapse: collapse;
  background: var(--paper);
  border: 1px solid var(--line);
}
.table th,
.table td {
  text-align: left;
  vertical-align: top;
  padding: 8px 10px;
  border-bottom: 1px solid var(--line);
}
.table th {
  font-size: 12px;
  color: var(--ink-2);
  background: var(--paper-2);
}
.crit {
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 12px;
  color: var(--danger);
}
.crit li.ok {
  color: var(--ok);
}
.yes {
  color: var(--ok);
}
.no {
  color: var(--danger);
}
.dims {
  display: grid;
  gap: 8px;
  max-width: 720px;
}
.dim {
  display: grid;
  grid-template-columns: 240px 1fr 50px;
  gap: 10px;
  align-items: center;
}
.bar {
  height: 12px;
  background: var(--paper-3);
  border-radius: 6px;
  overflow: hidden;
}
.bar i {
  display: block;
  height: 100%;
  background: var(--primary);
}
.dv {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.comment {
  font-style: italic;
  color: var(--ink-2);
}
.notes {
  margin: 0;
  padding-left: 18px;
}
</style>
