import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { SCENARIOS, ERROR_EVENTS, likertItems, LIKERT } from '@/lib/evaluationPlan.js'
import { useTelemetry } from '@/stores/telemetry.js'

const KEY = 'webtrace:eval:sessions'

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

/** Sesiones de evaluación: medidas por tarea (tiempo, éxito, SEQ, errores, ayudas) y cuestionario final. */
export const useEvaluation = defineStore('evaluation', () => {
  const sessions = ref(load())
  const activeId = ref(localStorage.getItem('webtrace:eval:active') || null)
  const telemetry = useTelemetry()

  const active = computed(() => sessions.value.find((s) => s.id === activeId.value) || null)
  const currentTask = computed(() => active.value?.tasks.find((t) => t.status !== 'done') || null)

  watch(sessions, (v) => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true })
  watch(activeId, (id) => (id ? localStorage.setItem('webtrace:eval:active', id) : localStorage.removeItem('webtrace:eval:active')))

  function start({ participant, profile, experience, aiMode, facilitator }) {
    const id = `s${Date.now().toString(36)}`
    sessions.value.push({
      id,
      participant: participant.trim() || `P${sessions.value.length + 1}`,
      profile,
      experience,
      aiMode,
      facilitator,
      createdAt: Date.now(),
      phase: 'running',
      tasks: SCENARIOS.map((s) => ({
        task: s.task,
        status: 'pending',
        startedAt: null,
        endedAt: null,
        seconds: null,
        selfReport: null,
        criteria: {},
        seq: null,
        notes: '',
        errors: 0,
        helps: 0,
      })),
      likert: {},
      comments: '',
      finishedAt: null,
    })
    activeId.value = id
    telemetry.clear()
    return id
  }

  function evaluate(taskRecord, until = Date.now()) {
    const scenario = SCENARIOS.find((s) => s.task === taskRecord.task)
    const events = telemetry.events.filter((e) => e.at >= taskRecord.startedAt && e.at <= until)
    const criteria = Object.fromEntries(scenario.criteria.map((c) => [c.id, c.test(events)]))
    return {
      criteria,
      errors: events.filter((e) => ERROR_EVENTS.includes(e.type)).length,
      helps: events.filter((e) => e.type === 'help.opened').length,
    }
  }

  function beginTask() {
    const t = currentTask.value
    if (!t) return
    t.status = 'running'
    t.startedAt = Date.now()
  }

  function endTask(selfReport) {
    const t = currentTask.value
    if (!t || t.status !== 'running') return
    t.endedAt = Date.now()
    t.seconds = Math.round((t.endedAt - t.startedAt) / 1000)
    t.selfReport = selfReport
    Object.assign(t, evaluate(t, t.endedAt))
    t.status = 'rating'
  }

  function rateTask(seq, notes) {
    const t = active.value?.tasks.find((x) => x.status === 'rating')
    if (!t) return
    t.seq = seq
    t.notes = notes
    t.status = 'done'
    if (active.value.tasks.every((x) => x.status === 'done')) active.value.phase = 'questionnaire'
  }

  function skipTask() {
    const t = currentTask.value
    if (!t) return
    if (t.status === 'pending') {
      t.startedAt = Date.now()
      t.status = 'running'
    }
    endTask('omitida')
  }

  function finish(likert, comments) {
    if (!active.value) return
    active.value.likert = likert
    active.value.comments = comments
    active.value.finishedAt = Date.now()
    active.value.phase = 'results'
  }

  function close() {
    activeId.value = null
  }

  function open(id) {
    activeId.value = id
  }

  function remove(id) {
    sessions.value = sessions.value.filter((s) => s.id !== id)
    localStorage.removeItem(`webtrace:eval:proyecto:${id}`)
    if (activeId.value === id) activeId.value = null
  }

  function summary(session) {
    const done = session.tasks.filter((t) => t.status === 'done')
    const scenarioCriteria = (t) => SCENARIOS.find((s) => s.task === t.task).criteria
    const success = (t) => scenarioCriteria(t).every((c) => t.criteria?.[c.id])
    const dims = LIKERT.map((d) => {
      const items = likertItems().filter((i) => i.dimension === d.dimension)
      const vals = items.map((i) => session.likert?.[i.n]).filter((v) => typeof v === 'number')
      return { dimension: d.dimension, mean: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null }
    })
    return {
      tasks: session.tasks.map((t) => ({
        ...t,
        success: t.status === 'done' ? success(t) : null,
        met: scenarioCriteria(t).filter((c) => t.criteria?.[c.id]).length,
        total: scenarioCriteria(t).length,
      })),
      completion: done.length ? done.filter(success).length / done.length : null,
      meanSeq: done.length ? done.reduce((a, t) => a + (t.seq || 0), 0) / done.length : null,
      totalSeconds: done.reduce((a, t) => a + (t.seconds || 0), 0),
      dims,
    }
  }

  function toCsv(list = sessions.value) {
    const head = ['sesion', 'participante', 'perfil', 'experiencia', 'modo_ia', 'tarea', 'segundos', 'exito_auto', 'criterios', 'autoinforme', 'seq', 'errores', 'ayudas', 'notas']
    const rows = []
    list.forEach((s) => {
      summary(s).tasks.forEach((t) =>
        rows.push([s.id, s.participant, s.profile, s.experience, s.aiMode, t.task, t.seconds ?? '', t.success == null ? '' : t.success ? 1 : 0, `${t.met}/${t.total}`, t.selfReport ?? '', t.seq ?? '', t.errors, t.helps, t.notes]),
      )
    })
    const likertHead = ['sesion', 'participante', ...likertItems().map((i) => `L${i.n}`), 'comentarios']
    const likertRows = list.map((s) => [s.id, s.participant, ...likertItems().map((i) => s.likert?.[i.n] ?? ''), s.comments])
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    return [head, ...rows].map((r) => r.map(esc).join(',')).join('\n') + '\n\n' + [likertHead, ...likertRows].map((r) => r.map(esc).join(',')).join('\n')
  }

  return { sessions, activeId, active, currentTask, start, evaluate, beginTask, endTask, rateTask, skipTask, finish, close, open, remove, summary, toCsv }
})
