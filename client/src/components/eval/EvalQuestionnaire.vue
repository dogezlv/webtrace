<script setup>
/** Cuestionario final (anexo 4.1 de la Etapa A), escala Likert de 5 puntos. */
import { computed, reactive, ref } from 'vue'
import { useEvaluation } from '@/stores/evaluation.js'
import { LIKERT, LIKERT_SCALE, likertItems } from '@/lib/evaluationPlan.js'

const evaluation = useEvaluation()
const answers = reactive({ ...(evaluation.active?.likert || {}) })
const comments = ref(evaluation.active?.comments || '')
const items = likertItems()
const missing = computed(() => items.filter((i) => !answers[i.n]).length)

function itemsOf(dimension) {
  return items.filter((i) => i.dimension === dimension)
}

function submit() {
  evaluation.finish({ ...answers }, comments.value)
}
</script>

<template>
  <form class="q" @submit.prevent="submit">
    <h1>Cuestionario final · {{ evaluation.active.participant }}</h1>
    <p class="lead">Indica cuánto estás de acuerdo con cada frase sobre la herramienta que acabas de usar. No hay respuestas correctas.</p>

    <fieldset v-for="d in LIKERT" :key="d.dimension" class="dim">
      <legend>{{ d.dimension }}</legend>
      <div v-for="item in itemsOf(d.dimension)" :key="item.n" class="item" role="radiogroup" :aria-labelledby="`q${item.n}`">
        <p :id="`q${item.n}`"><strong>{{ item.n }}.</strong> {{ item.text }}</p>
        <div class="scale">
          <label v-for="(label, i) in LIKERT_SCALE" :key="label" :class="{ on: answers[item.n] === i + 1 }">
            <input v-model="answers[item.n]" type="radio" :name="`q${item.n}`" :value="i + 1" />
            <span class="v">{{ i + 1 }}</span>
            <span class="l">{{ label }}</span>
          </label>
        </div>
      </div>
    </fieldset>

    <label class="field">
      <span>¿Algo más que quieras contar? <small class="hint">(opcional)</small></span>
      <textarea v-model="comments" class="textarea" rows="3"></textarea>
    </label>

    <div class="submit">
      <p class="hint">{{ missing ? `Faltan ${missing} respuestas.` : 'Todas las preguntas respondidas.' }}</p>
      <button class="btn btn-primary btn-lg" type="submit" :disabled="missing > 0">Ver resultados de la sesión</button>
    </div>
  </form>
</template>

<style scoped>
.q {
  display: grid;
  gap: 22px;
  max-width: 860px;
}
h1 {
  font-size: 26px;
}
.lead {
  color: var(--ink-2);
}
.dim {
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
  background: var(--paper);
  padding: 16px 18px;
  display: grid;
  gap: 18px;
}
legend {
  font-weight: 700;
  font-size: 16px;
  padding: 0 6px;
}
.item {
  display: grid;
  gap: 8px;
}
.scale {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
}
.scale label {
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: 6px 4px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-s);
  cursor: pointer;
  text-align: center;
}
.scale label:focus-within {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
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
.v {
  font-weight: 700;
}
.l {
  font-size: 11px;
}
.submit {
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: sticky;
  bottom: 0;
  background: var(--paper-2);
  padding: 12px 0;
}
</style>
