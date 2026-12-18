<script setup>
/**
 * Tarea 3 · Refinar sin romper.
 * - Estilo: tokens editados en vivo, sin IA; el contenido no puede cambiar (Necesidades #5, #6).
 * - Bloque: la IA solo recibe el bloque elegido; los demás quedan protegidos (Necesidad #5)
 *   y la propuesta se revisa antes de guardarla (Necesidades #9 y #3).
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Palette, Sparkles, Lock, Pencil, LoaderCircle, CircleAlert, Save, X, RotateCcw, Layers, Code, GitBranch } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useTelemetry } from '@/stores/telemetry.js'
import { useStudio } from '@/composables/useStudio.js'
import { PALETTES, FONTS, COLOR_KEYS, TOKEN_LABELS, describeTokenValue, fontStack } from '@/lib/presets.js'
import { lineDiff, diffStats } from '@/lib/diff.js'
import NoVersion from '@/components/studio/panels/NoVersion.vue'

const project = useProject()
const ui = useUi()
const telemetry = useTelemetry()
const studio = useStudio()
const current = computed(() => project.current)

// ---------- estilo ----------
const tokens = computed(() => (ui.draft && ui.draft.baseId === current.value?.id ? ui.draft.tokens : current.value?.tokens))
const changes = computed(() => studio.draftChanges())
const parallel = ref([])

function setPalette(p) {
  COLOR_KEYS.forEach((k) => studio.setToken(k, p.colors[k]))
  studio.setToken('paletteId', p.id)
}

function createParallel() {
  studio.branchPalettes(PALETTES.filter((p) => parallel.value.includes(p.id)))
  parallel.value = []
}

// ---------- bloque ----------
const instruction = ref('')
const diffOpen = ref(false)
const selected = computed(() => current.value?.sections.find((s) => s.sid === ui.selectedSid) || null)
const protectedSections = computed(() => current.value?.sections.filter((s) => s.sid !== ui.selectedSid) || [])
const proposal = computed(() => (ui.proposal && ui.proposal.baseId === current.value?.id ? ui.proposal : null))
const suggestions = ['Haz el titular más corto', 'Pon el contenido en dos columnas', 'Textos más directos', 'Añade un botón secundario', 'Más espacio entre elementos']

const now = ref(Date.now())
let timer
onMounted(() => (timer = setInterval(() => (now.value = Date.now()), 500)))
onBeforeUnmount(() => clearInterval(timer))
const waited = computed(() => (proposal.value?.startedAt ? Math.round((now.value - proposal.value.startedAt) / 1000) : 0))

const diff = computed(() => {
  if (!proposal.value?.section || !selected.value) return null
  const ops = lineDiff(selected.value.html, proposal.value.section.html)
  return { ops, ...diffStats(ops) }
})

watch(
  () => ui.selectedSid,
  () => {
    diffOpen.value = false
  },
)

function setMode(mode) {
  if (ui.refineMode === mode) return
  ui.refineMode = mode
  ui.interactMode = 'select'
  telemetry.log('refine.mode', { mode })
}

function pickBlock(s) {
  if (proposal.value) return
  ui.focusSection(s.sid)
  telemetry.log('inspect.select', { source: 'panel', task: 3, type: s.type })
}

function ask() {
  if (!selected.value || !instruction.value.trim() || proposal.value?.status === 'loading') return
  studio.requestBlockEdit(selected.value.sid, instruction.value.trim())
}

function retry() {
  const text = proposal.value?.instruction || instruction.value
  studio.discardProposal()
  instruction.value = text
  ask()
}

function toggleBefore() {
  if (proposal.value) proposal.value.showBefore = !proposal.value.showBefore
  telemetry.log('proposal.compared')
}

function toggleDiff() {
  diffOpen.value = !diffOpen.value
  if (diffOpen.value) telemetry.log('inspect.code', { scope: 'diff' })
}

function apply() {
  studio.applyProposal()
  instruction.value = ''
}

function onKey(e) {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) ask()
}
</script>

<template>
  <NoVersion v-if="!current" />
  <div v-else class="refine">
    <div class="segmented modes" role="group" aria-label="Forma de refinar">
      <button :aria-pressed="ui.refineMode === 'estilo'" @click="setMode('estilo')"><Palette :size="14" /> Estilo</button>
      <button :aria-pressed="ui.refineMode === 'bloque'" @click="setMode('bloque')"><Sparkles :size="14" /> Bloque con IA</button>
    </div>

    <!-- ================= ESTILO ================= -->
    <template v-if="ui.refineMode === 'estilo'">
      <section>
        <h3 class="section-title">Paleta</h3>
        <div class="palettes">
          <button v-for="p in PALETTES" :key="p.id" class="palette" :class="{ on: tokens.paletteId === p.id }" :aria-pressed="tokens.paletteId === p.id" @click="setPalette(p)">
            <span class="sw" :style="{ background: p.colors.bg }"><i :style="{ background: p.colors.accent }"></i><b :style="{ background: p.colors.ink }"></b></span>
            {{ p.name }}
          </button>
        </div>
      </section>

      <section>
        <h3 class="section-title">Colores</h3>
        <div class="colors">
          <label v-for="k in COLOR_KEYS" :key="k" class="color" :class="{ changed: changes.includes(k) }">
            <input type="color" :value="tokens[k]" @input="studio.setToken(k, $event.target.value)" />
            <span>{{ TOKEN_LABELS[k] }}<small>{{ tokens[k] }}</small></span>
          </label>
        </div>
      </section>

      <section class="fonts">
        <label class="field" :class="{ changed: changes.includes('fontHeading') }">
          <span>Títulos</span>
          <select class="select" :value="tokens.fontHeading" @change="studio.setToken('fontHeading', $event.target.value)">
            <option v-for="f in FONTS" :key="f.id" :value="f.id">{{ f.label }}</option>
          </select>
          <span class="sample" :style="{ fontFamily: fontStack(tokens.fontHeading) }">Luz para casas</span>
        </label>
        <label class="field" :class="{ changed: changes.includes('fontBody') }">
          <span>Texto</span>
          <select class="select" :value="tokens.fontBody" @change="studio.setToken('fontBody', $event.target.value)">
            <option v-for="f in FONTS" :key="f.id" :value="f.id">{{ f.label }}</option>
          </select>
          <span class="sample small" :style="{ fontFamily: fontStack(tokens.fontBody) }">Hecho a mano, una por una.</span>
        </label>
      </section>

      <section class="sliders">
        <label class="field" :class="{ changed: changes.includes('radius') }">
          <span>Esquinas · {{ tokens.radius }} px</span>
          <input type="range" min="0" max="28" step="1" :value="tokens.radius" @input="studio.setToken('radius', Number($event.target.value))" />
        </label>
        <label class="field" :class="{ changed: changes.includes('space') }">
          <span>Espaciado · {{ Math.round(tokens.space * 100) }} %</span>
          <input type="range" min="0.6" max="1.6" step="0.05" :value="tokens.space" @input="studio.setToken('space', Number($event.target.value))" />
        </label>
      </section>

      <div class="save" :class="{ active: changes.length }">
        <p v-if="changes.length" class="changes">
          <strong>{{ changes.length }} {{ changes.length === 1 ? 'cambio' : 'cambios' }}:</strong>
          {{ changes.map((k) => `${TOKEN_LABELS[k]} → ${describeTokenValue(k, tokens[k])}`).join(' · ') }}
        </p>
        <p v-else class="changes idle">Sin cambios</p>
        <div class="row">
          <button class="btn btn-task" :disabled="!changes.length" @click="studio.saveDraft()"><Save :size="15" /> Guardar como versión nueva</button>
          <button class="btn" :disabled="!ui.draft" @click="studio.discardDraft()"><X :size="15" /> Descartar</button>
        </div>
      </div>

      <section class="parallel">
        <h3 class="section-title"><Layers :size="14" /> Variantes de paleta</h3>
        <div class="checks">
          <label v-for="p in PALETTES" :key="p.id"><input v-model="parallel" type="checkbox" :value="p.id" /> {{ p.name }}</label>
        </div>
        <button class="btn btn-sm" :disabled="!parallel.length" @click="createParallel"><GitBranch :size="14" /> Crear {{ parallel.length || '' }} {{ parallel.length === 1 ? 'variante' : 'variantes' }}</button>
      </section>
    </template>

    <!-- ================= BLOQUE CON IA ================= -->
    <template v-else>
      <section v-if="!selected">
        <h3 class="section-title">Bloques de {{ current.label }}</h3>
        <ol class="blocks">
          <li v-for="s in current.sections" :key="s.sid"><button @click="pickBlock(s)">{{ s.name }}</button></li>
        </ol>
      </section>

      <template v-else>
        <section class="target">
          <div class="target-head">
            <div>
              <p class="label">Bloque</p>
              <p class="tname">{{ selected.name }}</p>
            </div>
            <button class="btn btn-sm" :disabled="!!proposal" @click="ui.selectedSid = null">Cambiar</button>
          </div>
          <p class="locked"><Lock :size="13" /> {{ protectedSections.map((s) => s.name).join(', ') }}</p>
        </section>

        <!-- sin propuesta: pedir cambio -->
        <section v-if="!proposal" class="askbox">
          <label class="field">
            <span>Instrucción</span>
            <textarea v-model="instruction" class="textarea" rows="3" placeholder="Ej.: Haz el titular más corto y alinea todo a la izquierda" @keydown="onKey"></textarea>
          </label>
          <div class="chips">
            <button v-for="s in suggestions" :key="s" class="chip" @click="instruction = s">{{ s }}</button>
          </div>
          <button class="btn btn-task btn-block" :disabled="!instruction.trim()" @click="ask"><Sparkles :size="15" /> Pedir propuesta</button>
          <div class="or"><span>o</span></div>
          <button class="btn btn-block" @click="studio.startTextEdit(selected.sid)"><Pencil :size="15" /> Editar textos</button>
        </section>

        <!-- cargando -->
        <section v-else-if="proposal.status === 'loading'" class="state" role="status">
          <p><LoaderCircle :size="16" class="spin" /> {{ selected.name }} · {{ waited }} s</p>
          <p class="hint">«{{ proposal.instruction }}»</p>
          <button class="btn btn-sm" @click="studio.discardProposal()">Cancelar</button>
        </section>

        <!-- error -->
        <section v-else-if="proposal.status === 'error'" class="state">
          <p class="notice error"><CircleAlert :size="15" /> Sin propuesta: {{ proposal.error }}</p>
          <div class="row">
            <button class="btn btn-sm" @click="retry"><RotateCcw :size="14" /> Reintentar</button>
            <button class="btn btn-sm btn-ghost" @click="studio.discardProposal()">Cerrar</button>
          </div>
        </section>

        <!-- edición directa -->
        <section v-else-if="proposal.kind === 'texto'" class="state">
          <p class="label"><Pencil :size="13" /> Edición de textos · {{ selected.name }}</p>
          <div class="row">
            <button class="btn btn-task" :disabled="!proposal.pendingHtml" @click="apply"><Save :size="15" /> Guardar como versión nueva</button>
            <button class="btn" @click="studio.discardProposal()"><X :size="15" /> Cancelar</button>
          </div>
        </section>

        <!-- propuesta lista: validar antes de aplicar -->
        <section v-else class="state proposal" aria-live="polite">
          <p class="label">Propuesta</p>
          <blockquote>{{ proposal.summary }}</blockquote>
          <ul class="facts">
            <li>«{{ proposal.instruction }}»</li>
            <li v-if="diff">Código: +{{ diff.added }} / −{{ diff.removed }} líneas</li>
            <li><Lock :size="12" /> {{ protectedSections.length }} bloques sin cambios</li>
          </ul>
          <div class="row wrap">
            <div class="segmented" role="group" aria-label="Vista de la propuesta">
              <button :aria-pressed="!!proposal.showBefore" @click="!proposal.showBefore && toggleBefore()">Antes</button>
              <button :aria-pressed="!proposal.showBefore" @click="proposal.showBefore && toggleBefore()">Después</button>
            </div>
            <button class="btn btn-sm" :aria-expanded="diffOpen" @click="toggleDiff"><Code :size="14" /> Diferencias</button>
          </div>
          <div v-if="diffOpen && diff" class="diff code" aria-label="Diferencias de código">
            <div v-for="(o, i) in diff.ops" :key="i" :class="o.op === '+' ? 'add' : o.op === '-' ? 'del' : 'same'">
              <span class="op">{{ o.op === '=' ? ' ' : o.op }}</span>{{ o.text }}
            </div>
          </div>
          <div class="decide">
            <button class="btn btn-task btn-block" @click="apply"><Save :size="15" /> Guardar como versión nueva</button>
            <button class="btn" @click="retry"><RotateCcw :size="15" /> Otra propuesta</button>
            <button class="btn btn-ghost" @click="studio.discardProposal()"><X :size="15" /> Descartar</button>
          </div>
        </section>
      </template>
    </template>
  </div>
</template>

<style scoped>
.refine {
  display: grid;
  gap: 16px;
}
.modes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.modes button {
  justify-content: center;
  padding: 7px;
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
.colors {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.color {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
}
.color span {
  display: grid;
}
.color small {
  font-family: var(--mono);
  font-weight: 400;
  color: var(--ink-3);
}
.color input {
  width: 30px;
  height: 26px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}
.changed {
  border-color: var(--task) !important;
  box-shadow: inset 3px 0 0 var(--task);
}
.field.changed {
  box-shadow: none;
  padding-left: 8px;
  border-left: 3px solid var(--task);
}
.fonts,
.sliders {
  display: grid;
  gap: 12px;
}
.sample {
  font-size: 20px;
  color: var(--ink-2);
}
.sample.small {
  font-size: 14px;
}
input[type='range'] {
  width: 100%;
  accent-color: var(--task);
}
.save {
  position: sticky;
  bottom: -24px;
  display: grid;
  gap: 8px;
  padding: 10px 0;
  background: var(--paper);
  border-top: 1px solid var(--line);
}
.save.active {
  border-top: 3px solid var(--task);
}
.changes {
  font-size: 12px;
  color: var(--ink-2);
}
.changes.idle {
  color: var(--ink-3);
}
.row {
  display: flex;
  gap: 6px;
}
.decide {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.decide .btn-block {
  grid-column: 1 / -1;
}
.row.wrap {
  flex-wrap: wrap;
}
.parallel {
  display: grid;
  gap: 8px;
  padding: 12px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
}
.parallel .section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
}
.checks {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  font-size: 13px;
}
.checks label {
  display: flex;
  gap: 6px;
  align-items: center;
}
.parallel .btn {
  justify-self: start;
}
.blocks {
  list-style: none;
  margin: 0 0 6px;
  padding: 0;
  display: grid;
  gap: 4px;
}
.blocks button {
  width: 100%;
  text-align: left;
  padding: 8px 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
  background: var(--paper);
  font-weight: 600;
  cursor: pointer;
}
.blocks button:hover {
  border-color: var(--task);
}
.target {
  padding: 10px 12px;
  border-radius: var(--radius);
  border: 1px solid color-mix(in srgb, var(--task) 40%, white);
  border-left: 4px solid var(--task);
  display: grid;
  gap: 8px;
}
.target-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.label {
  font-size: 12px;
  font-weight: 700;
  color: var(--ink-2);
}
.tname {
  font-size: 16px;
  font-weight: 700;
}
.locked {
  font-size: 12px;
  color: var(--ink-2);
  display: flex;
  gap: 6px;
  align-items: flex-start;
}
.locked svg {
  flex: none;
  margin-top: 2px;
}
.askbox,
.state {
  display: grid;
  gap: 10px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.or {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;
  color: var(--ink-3);
  font-size: 12px;
}
.or::before,
.or::after {
  content: '';
  border-top: 1px solid var(--line);
}
.state p {
  display: flex;
  align-items: center;
  gap: 6px;
}
blockquote {
  margin: 0;
  padding: 8px 10px;
  border-left: 3px solid var(--task);
  background: color-mix(in srgb, var(--task) 6%, white);
  font-size: 13px;
}
.facts {
  margin: 0;
  padding-left: 18px;
  font-size: 12px;
  color: var(--ink-2);
  display: grid;
  gap: 2px;
}
.diff {
  max-height: 280px;
  padding: 6px 0;
}
.diff div {
  padding: 0 10px;
  white-space: pre-wrap;
}
.diff .add {
  background: rgba(46, 160, 67, 0.25);
}
.diff .del {
  background: rgba(248, 81, 73, 0.25);
  text-decoration: line-through;
  text-decoration-color: rgba(255, 255, 255, 0.4);
}
.diff .same {
  opacity: 0.55;
}
.op {
  display: inline-block;
  width: 14px;
  font-weight: 700;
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
