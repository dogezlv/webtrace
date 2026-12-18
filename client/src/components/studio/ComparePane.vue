<script setup>
/** Comparación lado a lado (Necesidad #3 y #7): qué bloques y qué estilos cambiaron entre A y B. */
import { computed, ref } from 'vue'
import { X, CornerDownRight, Link2 } from 'lucide-vue-next'
import { useProject } from '@/stores/project.js'
import { useUi } from '@/stores/ui.js'
import { useStudio } from '@/composables/useStudio.js'
import { diffSections, diffTokens, STATUS_LABEL } from '@/lib/diff.js'
import PageFrame from '@/components/studio/PageFrame.vue'

const project = useProject()
const ui = useUi()
const studio = useStudio()

const a = computed(() => project.get(ui.compare?.aId))
const b = computed(() => project.get(ui.compare?.bId))
const rows = computed(() => (a.value && b.value ? diffSections(a.value, b.value) : []))
const tokens = computed(() => (a.value && b.value ? diffTokens(a.value, b.value) : []))
const changedA = computed(() => rows.value.filter((r) => ['modificado', 'eliminado'].includes(r.status)).map((r) => r.sid))
const changedB = computed(() => rows.value.filter((r) => ['modificado', 'añadido', 'movido'].includes(r.status)).map((r) => r.sid))
const nChanged = computed(() => rows.value.filter((r) => r.status !== 'igual').length)

const sync = ref(true)
const ratioA = ref(null)
const ratioB = ref(null)
const focus = ref(null)

function onScroll(side, r) {
  if (!sync.value) return
  if (side === 'a') ratioB.value = r
  else ratioA.value = r
}

function goTo(sid) {
  focus.value = { sid, at: Date.now() }
}
</script>

<template>
  <section v-if="a && b" class="compare" data-task="4" aria-labelledby="cmp-title">
    <div class="cbar">
      <h2 id="cmp-title">Comparando <span class="vtag">{{ a.label }}</span> con <span class="vtag">{{ b.label }}</span></h2>
      <label class="sync"><input v-model="sync" type="checkbox" /> <Link2 :size="14" /> Desplazamiento sincronizado</label>
      <button class="btn btn-sm" @click="ui.compare = null"><X :size="14" /> Cerrar (Esc)</button>
    </div>
    <div class="frames">
      <div class="side">
        <div class="side-head">
          <span class="ab">A</span>
          <strong>{{ a.title }}</strong>
          <button class="btn btn-sm" @click="studio.continueFrom(a.id)"><CornerDownRight :size="13" /> Continuar desde {{ a.label }}</button>
        </div>
        <PageFrame :sections="a.sections" :tokens="a.tokens" :changed="changedA" :scroll-to="focus" :scroll-ratio="ratioA" title="Versión A" @scroll="onScroll('a', $event)" />
      </div>
      <div class="side">
        <div class="side-head">
          <span class="ab">B</span>
          <strong>{{ b.title }}</strong>
          <button class="btn btn-sm" @click="studio.continueFrom(b.id)"><CornerDownRight :size="13" /> Continuar desde {{ b.label }}</button>
        </div>
        <PageFrame :sections="b.sections" :tokens="b.tokens" :changed="changedB" :scroll-to="focus" :scroll-ratio="ratioB" title="Versión B" @scroll="onScroll('b', $event)" />
      </div>
    </div>
    <div class="changes scroll">
      <div>
        <h3 class="section-title">Bloques · {{ nChanged }} con cambios de {{ rows.length }}</h3>
        <ul class="rows">
          <li v-for="r in rows" :key="r.sid">
            <button :class="r.status" @click="goTo(r.sid)">
              <span class="st">{{ STATUS_LABEL[r.status] }}</span>
              <span>{{ r.name }}</span>
              <small v-if="r.status === 'modificado' && r.after?.origin?.versionId !== r.before?.origin?.versionId">en {{ r.after.origin.label }}: {{ studio.shorten(r.after.origin.instruction, 40) }}</small>
            </button>
          </li>
        </ul>
      </div>
      <div>
        <h3 class="section-title">Estilo · {{ tokens.length }} {{ tokens.length === 1 ? 'cambio' : 'cambios' }}</h3>
        <p v-if="!tokens.length" class="hint">Mismo estilo en A y B.</p>
        <ul class="tokens">
          <li v-for="t in tokens" :key="t.key">
            <span class="tk">{{ t.label }}</span>
            <span class="val"><i v-if="t.isColor" :style="{ background: t.before }"></i>{{ t.before }}</span>
            <span aria-hidden="true">→</span>
            <span class="val"><i v-if="t.isColor" :style="{ background: t.after }"></i>{{ t.after }}</span>
          </li>
        </ul>
      </div>
    </div>
  </section>
  <section v-else class="compare empty">
    <p>Una de las versiones ya no existe.</p>
    <button class="btn" @click="ui.compare = null">Cerrar comparación</button>
  </section>
</template>

<style scoped>
.compare {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) minmax(120px, 34%);
  grid-template-columns: minmax(0, 1fr);
  overflow: hidden;
  background: var(--paper);
}
.cbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--line);
  border-top: 4px solid var(--t4);
}
h2 {
  font-size: 15px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
}
.sync {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  cursor: pointer;
}
.frames {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 1px;
  background: var(--line);
  min-height: 0;
}
.side {
  min-width: 0;
  overflow: hidden;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-height: 0;
  background: var(--paper);
}
.side-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  font-size: 12px;
  min-width: 0;
}
.side-head strong {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ab {
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--t4);
  color: #fff;
  font-weight: 700;
}
.changes {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 18px;
  padding: 12px 14px;
  border-top: 1px solid var(--line);
  background: var(--paper-2);
}
.rows,
.tokens {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 4px;
}
.rows button {
  width: 100%;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 5px 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
  background: var(--paper);
  text-align: left;
  cursor: pointer;
  font-weight: 600;
}
.rows small {
  width: 100%;
  font-weight: 400;
  color: var(--ink-3);
}
.st {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--paper-3);
  color: var(--ink-2);
  min-width: 78px;
  text-align: center;
}
.modificado .st {
  background: #fde9d9;
  color: #8a3d06;
}
.añadido .st {
  background: var(--ok-tint);
  color: var(--ok);
}
.eliminado .st {
  background: var(--danger-tint);
  color: var(--danger);
}
.movido .st {
  background: #ece4f7;
  color: var(--t4);
}
.igual {
  opacity: 0.7;
}
.tokens li {
  display: grid;
  grid-template-columns: 1fr auto auto auto;
  gap: 6px;
  align-items: center;
  font-size: 12px;
}
.tk {
  font-weight: 600;
}
.val {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: var(--mono);
  font-size: 11px;
}
.val i {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  border: 1px solid rgba(0, 0, 0, 0.2);
}
.empty {
  display: grid;
  place-content: center;
  gap: 10px;
}
</style>
