<script setup>
/**
 * Tarea 1 · Crear. Sigue los niveles del HTA: alcance → bloques → estética → revisión → envío.
 * La revisión ocurre ANTES de generar (Necesidad #9) y el progreso es visible (Necesidad #4).
 */
import { computed, ref } from 'vue'
import { ArrowUp, ArrowDown, X, Plus, Sparkles, Wand2, CircleAlert, CircleCheck, LoaderCircle, Pencil, RotateCcw } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useTelemetry } from '@/stores/telemetry.js'
import { useStudio } from '@/composables/useStudio.js'
import { SECTION_TYPES, SITE_KINDS, TONES, PALETTES, FONTS, sectionMeta, paletteById } from '@/lib/presets.js'
import { composePrompt, reviewBrief, exampleBrief, emptyBrief, EXAMPLES } from '@/lib/brief.js'
import GenerationProgress from '@/components/studio/GenerationProgress.vue'

const project = useProject()
const ui = useUi()
const telemetry = useTelemetry()
const studio = useStudio()
const brief = computed(() => project.brief)

const issues = computed(() => reviewBrief(brief.value))
const errors = computed(() => issues.value.filter((i) => i.level === 'error'))
const prompt = computed(() => composePrompt(brief.value))
const promptOpen = ref(false)
const promptEditing = ref(false)
const promptOverride = ref('')
const plan = ref(null)
const planState = ref('idle') // idle | loading | ready | error
const planError = ref('')

const unused = computed(() => SECTION_TYPES.filter((s) => !brief.value.sections.includes(s.type)))

const planMismatch = computed(() => {
  if (!plan.value) return []
  const planned = plan.value.sections.map((s) => s.type)
  const missing = brief.value.sections.filter((t) => !planned.includes(t)).map((t) => `Falta: ${sectionMeta(t).name}`)
  const extra = planned.filter((t) => !brief.value.sections.includes(t)).map((t) => `De más: ${sectionMeta(t).name}`)
  return [...missing, ...extra]
})

function invalidatePlan() {
  plan.value = null
  planState.value = 'idle'
}

function move(i, dir) {
  const list = brief.value.sections
  const j = i + dir
  if (j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j], list[i]]
  invalidatePlan()
}

function removeSection(i) {
  brief.value.sections.splice(i, 1)
  invalidatePlan()
}

function addSection(type) {
  const list = brief.value.sections
  const footer = list.indexOf('footer')
  if (footer >= 0 && type !== 'footer') list.splice(footer, 0, type)
  else list.push(type)
  invalidatePlan()
}

function useExample(id) {
  project.brief = exampleBrief(id)
  invalidatePlan()
  promptEditing.value = false
  telemetry.log('brief.example', { id })
}

const activeExample = computed(() => EXAMPLES.find((e) => e.siteName === project.brief.siteName && e.description === project.brief.description)?.id)

function clearBrief() {
  project.brief = emptyBrief()
  invalidatePlan()
  promptEditing.value = false
}

function togglePrompt() {
  promptOpen.value = !promptOpen.value
  if (promptOpen.value) telemetry.log('brief.prompt.viewed')
}

function editPrompt() {
  promptOverride.value = prompt.value
  promptEditing.value = true
  telemetry.log('brief.prompt.edited')
}

async function askInterpretation() {
  planState.value = 'loading'
  planError.value = ''
  try {
    plan.value = await studio.reviewInterpretation()
    planState.value = 'ready'
  } catch (err) {
    planError.value = err.message
    planState.value = 'error'
  }
}

function generate() {
  studio.generate(promptEditing.value ? promptOverride.value : null)
}

function onKey(e) {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !errors.value.length) generate()
}
</script>

<template>
  <div class="brief" @keydown="onKey">
    <GenerationProgress v-if="ui.generation" />

    <template v-else>
      <section class="examples" aria-labelledby="ex-label">
        <div class="ex-head">
          <span id="ex-label" class="section-title"><Wand2 :size="13" /> Ejemplos</span>
          <button class="btn btn-sm btn-ghost" @click="clearBrief"><RotateCcw :size="14" /> Vaciar</button>
        </div>
        <div class="ex-list">
          <button
            v-for="e in EXAMPLES"
            :key="e.id"
            class="ex"
            :class="{ on: activeExample === e.id }"
            :aria-pressed="activeExample === e.id"
            @click="useExample(e.id)"
          >
            <span class="ex-sw" :style="{ background: paletteById(e.paletteId).colors.bg }"><i :style="{ background: paletteById(e.paletteId).colors.accent }"></i></span>
            <span class="ex-txt"><strong>{{ e.label }}</strong><small>{{ e.kindLabel }}</small></span>
          </button>
        </div>
      </section>

      <fieldset class="step">
        <legend><span class="n">1</span> Sitio</legend>
        <label class="field">
          <span>Nombre del sitio</span>
          <input v-model="brief.siteName" class="input" :class="{ 'has-error': !brief.siteName.trim() }" placeholder="Ej.: Lumen Atelier" @input="invalidatePlan" />
        </label>
        <div class="field">
          <span id="kind-label">Tipo de sitio</span>
          <div class="chips" role="radiogroup" aria-labelledby="kind-label">
            <button v-for="k in SITE_KINDS" :key="k.id" class="chip" role="radio" :aria-checked="brief.kind === k.id" :aria-pressed="brief.kind === k.id" @click="(brief.kind = k.id), invalidatePlan()">
              {{ k.label }}
            </button>
          </div>
        </div>
        <label class="field">
          <span>Descripción</span>
          <textarea v-model="brief.description" class="textarea" rows="4" placeholder="Ej.: Lámparas hechas a mano. Mostrar tres piezas con precio y permitir reservar una visita al taller." @input="invalidatePlan"></textarea>
          <span class="meter" :class="{ full: brief.description.trim().length >= 40 }" aria-hidden="true"><i :style="{ width: Math.min(100, (brief.description.trim().length / 40) * 100) + '%' }"></i></span>
        </label>
      </fieldset>

      <fieldset class="step">
        <legend><span class="n">2</span> Bloques</legend>
        <ol class="order" aria-label="Bloques elegidos, en orden">
          <li v-for="(type, i) in brief.sections" :key="type">
            <span class="pos">{{ i + 1 }}</span>
            <span class="sname">{{ sectionMeta(type).name }}<small>{{ sectionMeta(type).hint }}</small></span>
            <button class="btn btn-ghost icon-btn" :disabled="i === 0" :aria-label="`Subir ${sectionMeta(type).name}`" @click="move(i, -1)"><ArrowUp :size="14" /></button>
            <button class="btn btn-ghost icon-btn" :disabled="i === brief.sections.length - 1" :aria-label="`Bajar ${sectionMeta(type).name}`" @click="move(i, 1)"><ArrowDown :size="14" /></button>
            <button class="btn btn-ghost icon-btn" :aria-label="`Quitar ${sectionMeta(type).name}`" @click="removeSection(i)"><X :size="14" /></button>
          </li>
        </ol>
        <div v-if="unused.length" class="field">
          <div class="chips add" aria-label="Bloques disponibles">
            <button v-for="s in unused" :key="s.type" class="chip" :title="s.hint" @click="addSection(s.type)"><Plus :size="13" /> {{ s.name }}</button>
          </div>
        </div>
      </fieldset>

      <fieldset class="step">
        <legend><span class="n">3</span> Estilo</legend>
        <div class="field">
          <span id="pal-label">Paleta</span>
          <div class="palettes" role="radiogroup" aria-labelledby="pal-label">
            <button
              v-for="p in PALETTES"
              :key="p.id"
              class="palette"
              role="radio"
              :aria-checked="brief.paletteId === p.id"
              :class="{ on: brief.paletteId === p.id }"
              @click="(brief.paletteId = p.id), invalidatePlan()"
            >
              <span class="sw" :style="{ background: p.colors.bg }"><i :style="{ background: p.colors.accent }"></i><b :style="{ background: p.colors.ink }"></b></span>
              {{ p.name }}
            </button>
          </div>
        </div>
        <div class="two">
          <label class="field">
            <span>Títulos</span>
            <select v-model="brief.fontHeading" class="select" @change="invalidatePlan">
              <option v-for="f in FONTS" :key="f.id" :value="f.id">{{ f.label }} ({{ f.kind }})</option>
            </select>
          </label>
          <label class="field">
            <span>Texto</span>
            <select v-model="brief.fontBody" class="select" @change="invalidatePlan">
              <option v-for="f in FONTS" :key="f.id" :value="f.id">{{ f.label }} ({{ f.kind }})</option>
            </select>
          </label>
        </div>
        <div class="field">
          <span id="tone-label">Tono</span>
          <div class="chips" role="radiogroup" aria-labelledby="tone-label">
            <button v-for="t in TONES" :key="t.id" class="chip" role="radio" :aria-checked="brief.tone === t.id" :aria-pressed="brief.tone === t.id" :title="t.hint" @click="(brief.tone = t.id), invalidatePlan()">{{ t.label }}</button>
          </div>
        </div>
        <label class="field">
          <span>Detalles <small class="hint">(opcional)</small></span>
          <textarea v-model="brief.extra" class="textarea" rows="2" placeholder="Ej.: El botón principal dice «Ver piezas»." @input="invalidatePlan"></textarea>
        </label>
      </fieldset>

      <fieldset class="step review">
        <legend><span class="n">4</span> Revisión</legend>
        <ul v-if="issues.length" class="issues">
          <li v-for="i in issues" :key="i.text" class="notice" :class="i.level === 'error' ? 'error' : 'warn'"><CircleAlert :size="15" /> {{ i.text }}</li>
        </ul>
        <p v-else class="notice ok"><CircleCheck :size="15" /> Sin ambigüedades.</p>

        <button class="link" :aria-expanded="promptOpen" @click="togglePrompt">{{ promptOpen ? 'Ocultar' : 'Ver' }} prompt</button>
        <div v-if="promptOpen" class="prompt">
          <textarea v-if="promptEditing" v-model="promptOverride" class="textarea mono" rows="10" aria-label="Texto que recibirá la IA"></textarea>
          <pre v-else class="code">{{ prompt }}</pre>
          <div class="row">
            <button v-if="!promptEditing" class="btn btn-sm" @click="editPrompt"><Pencil :size="13" /> Editar</button>
            <button v-else class="btn btn-sm" @click="promptEditing = false"><RotateCcw :size="13" /> Restaurar</button>
          </div>
        </div>

        <button class="btn btn-block" :disabled="planState === 'loading' || errors.length > 0" @click="askInterpretation">
          <LoaderCircle v-if="planState === 'loading'" :size="15" class="spin" />
          <Sparkles v-else :size="15" />
          {{ planState === 'loading' ? 'Interpretando…' : 'Ver interpretación de la IA' }}
        </button>
        <p v-if="planState === 'error'" class="notice error"><CircleAlert :size="15" /> Sin respuesta de la IA: {{ planError }}</p>
        <div v-if="plan" class="plan" aria-live="polite">
          <p class="plan-title">Interpretación {{ plan.source === 'local' ? 'del generador local' : 'de la IA' }}</p>
          <p>{{ plan.summary }}</p>
          <ol>
            <li v-for="s in plan.sections" :key="s.type + s.name"><strong>{{ s.name }}</strong> — {{ s.purpose }}</li>
          </ol>
          <p v-if="plan.style" class="hint">{{ plan.style }}</p>
          <p v-if="planMismatch.length" class="notice warn"><CircleAlert :size="15" /> Distinto de tus bloques: {{ planMismatch.join(', ') }}</p>
          <div v-if="plan.ambiguities?.length">
            <p class="plan-title">Dudas</p>
            <ul>
              <li v-for="a in plan.ambiguities" :key="a">{{ a }}</li>
            </ul>
          </div>
        </div>
      </fieldset>

      <div class="go">
        <button class="btn btn-task btn-lg btn-block" :disabled="errors.length > 0" @click="generate">
          <Sparkles :size="16" /> Generar página <kbd class="kbd">Ctrl ↵</kbd>
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.brief {
  display: grid;
  gap: 16px;
}
.quick {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.step {
  border: 0;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 10px;
}
legend {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 14px;
  margin-bottom: 10px;
  padding: 0;
}
.n {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid var(--task);
  color: var(--task);
  font-size: 11px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.order {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 4px;
}
.order li {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 4px 4px 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
  background: var(--paper-2);
}
.pos {
  font-weight: 700;
  color: var(--task);
  width: 18px;
}
.sname {
  flex: 1;
  display: grid;
  font-weight: 600;
  font-size: 13px;
}
.sname small {
  font-weight: 400;
  color: var(--ink-3);
  font-size: 11px;
}
.order .icon-btn {
  width: 28px;
  min-height: 28px;
}
.palettes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.palette {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-s);
  background: var(--paper);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
}
.palette.on {
  border-color: var(--task);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--task) 35%, transparent);
}
.sw {
  position: relative;
  width: 30px;
  height: 22px;
  border-radius: 4px;
  border: 1px solid rgba(0, 0, 0, 0.15);
  flex: none;
  overflow: hidden;
}
.sw i,
.sw b {
  position: absolute;
  bottom: 0;
  width: 50%;
  height: 40%;
}
.sw i {
  left: 0;
}
.sw b {
  right: 0;
}
.two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.review {
  padding: 12px;
  border-radius: var(--radius);
  background: var(--paper-2);
  border: 1px solid var(--line);
}
.issues {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 5px;
}
.link {
  justify-self: start;
  border: 0;
  background: none;
  padding: 0;
  color: var(--primary);
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
  font-size: 13px;
}
.prompt {
  display: grid;
  gap: 6px;
}
.prompt .code {
  max-height: 260px;
}
.mono {
  font-family: var(--mono);
  font-size: 12px;
}
.row {
  display: flex;
  gap: 6px;
}
.plan {
  background: var(--paper);
  border: 1px solid color-mix(in srgb, var(--task) 35%, white);
  border-left: 4px solid var(--task);
  border-radius: var(--radius-s);
  padding: 10px 12px;
  display: grid;
  gap: 6px;
  font-size: 13px;
}
.plan ol,
.plan ul {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 2px;
}
.plan-title {
  font-weight: 700;
}
.go {
  display: grid;
  gap: 6px;
  position: sticky;
  bottom: -24px;
  background: var(--paper);
  padding: 10px 0 8px;
  border-top: 1px solid var(--line);
}
.spin {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.meter {
  display: block;
  height: 3px;
  border-radius: 2px;
  background: var(--paper-3);
  overflow: hidden;
}
.meter i {
  display: block;
  height: 100%;
  background: var(--warn);
  transition: width 0.2s;
}
.meter.full i {
  background: var(--ok);
}
.chips.add .chip {
  border-style: dashed;
}
.kbd {
  margin-left: auto;
  font: 600 11px var(--mono);
  opacity: 0.75;
}
.examples {
  display: grid;
  gap: 6px;
}
.ex-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ex-head .section-title {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin: 0;
}
.ex-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.ex {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
  background: var(--paper);
  text-align: left;
  cursor: pointer;
  min-width: 0;
}
.ex:hover {
  border-color: var(--task);
}
.ex.on {
  border-color: var(--task);
  box-shadow: inset 0 0 0 1px var(--task);
  background: color-mix(in srgb, var(--task) 6%, white);
}
.ex-sw {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  display: grid;
  place-items: end;
  padding: 3px;
}
.ex-sw i {
  width: 9px;
  height: 9px;
  border-radius: 3px;
}
.ex-txt {
  display: grid;
  min-width: 0;
  font-size: 12px;
  line-height: 1.25;
}
.ex-txt strong,
.ex-txt small {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ex-txt small {
  color: var(--ink-3);
}
</style>
