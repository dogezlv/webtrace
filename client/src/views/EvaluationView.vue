<script setup>
import { computed, ref } from 'vue'
import { FlaskConical, Play, Download, Trash2, FolderOpen, House, Printer } from 'lucide-vue-next'
import { useEvaluation } from '@/stores/evaluation.js'
import { useUi } from '@/stores/ui.js'
import { SCENARIOS, PROFILES, EXPERIENCE } from '@/lib/evaluationPlan.js'
import { taskById } from '@/lib/tasks.js'
import StudioView from '@/views/StudioView.vue'
import EvalGuide from '@/components/eval/EvalGuide.vue'
import EvalQuestionnaire from '@/components/eval/EvalQuestionnaire.vue'
import EvalResults from '@/components/eval/EvalResults.vue'
import TaskIcon from '@/components/common/TaskIcon.vue'

const evaluation = useEvaluation()
const ui = useUi()

const form = ref({ participant: '', profile: 'primario', experience: 'ocasional', aiMode: ui.aiMode, facilitator: '' })
const phase = computed(() => evaluation.active?.phase || 'setup')
const storageKey = computed(() => (evaluation.active ? `webtrace:eval:proyecto:${evaluation.active.id}` : ''))

function start() {
  ui.setAiMode(form.value.aiMode)
  evaluation.start(form.value)
}

function download(name, text, type) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

function exportAll(kind) {
  const date = new Date().toISOString().slice(0, 10)
  if (kind === 'csv') download(`webtrace-evaluacion-${date}.csv`, evaluation.toCsv(), 'text/csv')
  else download(`webtrace-evaluacion-${date}.json`, JSON.stringify(evaluation.sessions, null, 2), 'application/json')
}

async function removeSession(s) {
  const choice = await ui.ask({
    title: `¿Eliminar la sesión de ${s.participant}?`,
    body: 'Se borrarán sus mediciones, sus respuestas y su proyecto de prueba. Esta acción no se puede deshacer.',
    actions: [
      { id: 'delete', label: 'Eliminar sesión', tone: 'danger' },
      { id: 'cancel', label: 'Cancelar', tone: 'ghost' },
    ],
  })
  if (choice === 'delete') evaluation.remove(s.id)
}

function fmtDate(ts) {
  return new Date(ts).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' })
}
</script>

<template>
  <!-- Durante la prueba: el estudio real + la guía del participante -->
  <template v-if="phase === 'running'">
    <StudioView :storage-key="storageKey" embedded />
    <EvalGuide />
  </template>

  <div v-else class="eval-page">
    <header class="top">
      <a href="#/" class="btn btn-ghost btn-sm"><House :size="15" /> Inicio</a>
      <span class="logo"><FlaskConical :size="18" /> WebTrace · Evaluación con usuarios</span>
      <a href="#/estudio" class="btn btn-sm">Abrir el estudio</a>
    </header>

    <main>
      <EvalQuestionnaire v-if="phase === 'questionnaire'" />
      <EvalResults v-else-if="phase === 'results'" />

      <template v-else>
        <section class="setup">
          <div>
            <h1>Prueba de las 5 tareas</h1>
            <p class="lead">
              La persona participante realiza cada tarea en el estudio real. Una guía flotante le muestra el escenario, mide el tiempo y comprueba
              sola los criterios de éxito. Al terminar cada tarea responde una pregunta de facilidad (SEQ, 1–7) y, al final, el cuestionario de
              control, comprensión y trazabilidad del análisis.
            </p>
            <h2>Protocolo para quien facilita</h2>
            <ol class="protocol">
              <li>Lee en voz alta el escenario de cada tarea (o entrega la hoja impresa). La pantalla del participante no muestra instrucciones ni a qué pestaña ir.</li>
              <li>Pide que piense en voz alta mientras trabaja.</li>
              <li>No ayudes durante la tarea; anota en qué se detiene o duda.</li>
              <li>Si se bloquea más de 5 minutos, pulsa «No pude terminarla».</li>
              <li>Las tareas 2 a 5 parten de un proyecto preparado si hace falta, para que cada una se pueda evaluar por separado.</li>
            </ol>
          </div>

          <form class="card" @submit.prevent="start">
            <h2>Nueva sesión</h2>
            <label class="field">
              <span>Código de participante</span>
              <input v-model="form.participant" class="input" placeholder="Ej.: P1 (no uses nombres reales)" />
            </label>
            <label class="field">
              <span>Perfil</span>
              <select v-model="form.profile" class="select">
                <option v-for="p in PROFILES" :key="p.id" :value="p.id">{{ p.label }}</option>
              </select>
            </label>
            <label class="field">
              <span>Experiencia con IA para crear páginas</span>
              <select v-model="form.experience" class="select">
                <option v-for="e in EXPERIENCE" :key="e.id" :value="e.id">{{ e.label }}</option>
              </select>
            </label>
            <label class="field">
              <span>Motor de IA durante la prueba</span>
              <select v-model="form.aiMode" class="select">
                <option value="gemini">Gemini (real, con latencia variable)</option>
                <option value="demo">Modo demo (local, rápido y repetible)</option>
              </select>
            </label>
            <label class="field">
              <span>Facilitador/a <small class="hint">(opcional)</small></span>
              <input v-model="form.facilitator" class="input" />
            </label>
            <button class="btn btn-primary btn-lg" type="submit"><Play :size="16" /> Empezar la sesión</button>
          </form>
        </section>

        <section>
          <div class="sessions-head">
            <h2>Escenarios</h2>
            <button class="btn btn-sm" onclick="window.print()"><Printer :size="14" /> Imprimir hoja de escenarios</button>
          </div>
          <ol class="scenarios print-area">
            <li v-for="s in SCENARIOS" :key="s.task" :data-task="s.task">
              <p class="sh"><span class="task-badge">{{ s.task }}</span><TaskIcon :task="s.task" /> <strong>{{ taskById(s.task).title }}</strong></p>
              <p>{{ s.scenario }}</p>
              <ul>
                <li v-for="c in s.criteria" :key="c.id">{{ c.label }}</li>
              </ul>
            </li>
          </ol>
        </section>

        <section>
          <div class="sessions-head">
            <h2>Sesiones registradas · {{ evaluation.sessions.length }}</h2>
            <div class="row">
              <button class="btn btn-sm" :disabled="!evaluation.sessions.length" @click="exportAll('csv')"><Download :size="14" /> CSV</button>
              <button class="btn btn-sm" :disabled="!evaluation.sessions.length" @click="exportAll('json')"><Download :size="14" /> JSON</button>
            </div>
          </div>
          <p v-if="!evaluation.sessions.length" class="hint">Aún no hay sesiones. Los resultados se guardan en este navegador.</p>
          <table v-else class="table">
            <thead>
              <tr><th>Participante</th><th>Perfil</th><th>Fecha</th><th>Tareas con éxito</th><th>SEQ medio</th><th>Estado</th><th></th></tr>
            </thead>
            <tbody>
              <tr v-for="s in evaluation.sessions" :key="s.id">
                <td><strong>{{ s.participant }}</strong></td>
                <td>{{ s.profile }}</td>
                <td>{{ fmtDate(s.createdAt) }}</td>
                <td>{{ evaluation.summary(s).tasks.filter((t) => t.success).length }} de 5</td>
                <td>{{ evaluation.summary(s).meanSeq?.toFixed(1) ?? '—' }}</td>
                <td>{{ s.phase === 'results' ? 'Terminada' : s.phase === 'questionnaire' ? 'Falta cuestionario' : 'En curso' }}</td>
                <td class="acts">
                  <button class="btn btn-sm" @click="evaluation.open(s.id)"><FolderOpen :size="14" /> {{ s.phase === 'results' ? 'Ver' : 'Continuar' }}</button>
                  <button class="btn btn-sm btn-ghost icon-btn" :aria-label="`Eliminar sesión de ${s.participant}`" @click="removeSession(s)"><Trash2 :size="14" /></button>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </template>
    </main>
  </div>
</template>

<style scoped>
.eval-page {
  min-height: 100vh;
  overflow: auto;
  background: var(--paper-2);
}
.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 24px;
  background: var(--paper);
  border-bottom: 1px solid var(--line);
  position: sticky;
  top: 0;
  z-index: 2;
}
.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 800;
  font-family: var(--font-display);
}
main {
  max-width: 1120px;
  margin: 0 auto;
  padding: 32px 24px 80px;
  display: grid;
  gap: 40px;
}
.setup {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 32px;
  align-items: start;
}
h1 {
  font-size: 30px;
  margin-bottom: 12px;
}
h2 {
  font-size: 18px;
  margin: 18px 0 10px;
}
.lead {
  color: var(--ink-2);
  font-size: 15px;
  max-width: 62ch;
}
.protocol {
  margin: 0;
  padding-left: 20px;
  display: grid;
  gap: 4px;
  color: var(--ink-2);
}
.card {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
  padding: 20px;
  display: grid;
  gap: 12px;
  box-shadow: var(--shadow);
}
.card h2 {
  margin: 0;
}
.scenarios {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.scenarios > li {
  background: var(--paper);
  border: 1px solid var(--line);
  border-top: 4px solid var(--task);
  border-radius: var(--radius);
  padding: 12px;
  display: grid;
  gap: 8px;
  align-content: start;
  font-size: 13px;
  color: var(--ink-2);
}
.sh {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--task);
}
.sh strong {
  color: var(--ink);
}
.scenarios ul {
  margin: 0;
  padding-left: 16px;
  font-size: 12px;
}
.sessions-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.row {
  display: flex;
  gap: 6px;
}
.table {
  width: 100%;
  border-collapse: collapse;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: var(--radius);
}
.table th,
.table td {
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1px solid var(--line);
}
.table th {
  font-size: 12px;
  color: var(--ink-2);
  background: var(--paper-2);
}
.acts {
  display: flex;
  gap: 4px;
  justify-content: flex-end;
}
@media print {
  .eval-page {
    min-height: 0;
    overflow: visible;
    background: #fff;
  }
  .top,
  .setup,
  .sessions-head .btn,
  main > section:last-child {
    display: none;
  }
  .scenarios {
    grid-template-columns: 1fr;
  }
  .scenarios ul {
    display: none;
  }
}
</style>
