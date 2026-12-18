<script setup>
/** Código de la página separado por bloques: cada trozo de código tiene el nombre del bloque visual que produce. */
import { nextTick, ref, watch } from 'vue'
import { Copy } from 'lucide-vue-next'
import { useUi } from '@/stores/ui.js'
import { tokensCss } from '@/lib/pageBuilder.js'

const props = defineProps({
  sections: { type: Array, required: true },
  tokens: { type: Object, required: true },
  selected: { type: String, default: null },
  changed: { type: Array, default: () => [] },
})
const ui = useUi()
const root = ref(null)

async function copy(text, what) {
  try {
    await navigator.clipboard.writeText(text)
    ui.toast(`${what} copiado al portapapeles.`, { tone: 'success' })
  } catch {
    ui.toast('El navegador no permitió copiar', { tone: 'warn' })
  }
}

watch(
  () => props.selected,
  async (sid) => {
    await nextTick()
    root.value?.querySelector(`[data-sid="${sid}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  },
  { immediate: true },
)
</script>

<template>
  <div ref="root" class="codeview scroll">
    <section class="block tokens">
      <header>
        <h3>Estilo (variables CSS)</h3>
      </header>
      <pre class="code">{{ tokensCss(tokens).replace(/;/g, ';\n  ').replace('{', '{\n  ') }}</pre>
    </section>
    <section
      v-for="(s, i) in sections"
      :key="s.sid"
      class="block"
      :data-sid="s.sid"
      :class="{ selected: s.sid === selected, changed: changed.includes(s.sid) }"
    >
      <header>
        <h3><span class="num">{{ i + 1 }}</span> {{ s.name }} <code>.s-{{ s.type }}</code></h3>
        <button class="btn btn-sm" @click="copy(s.html, `Código de ${s.name}`)"><Copy :size="13" /> Copiar</button>
      </header>
      <pre class="code">{{ s.html }}</pre>
    </section>
  </div>
</template>

<style scoped>
.codeview {
  height: 100%;
  padding: 12px 14px 30px;
  background: var(--paper-2);
  display: grid;
  align-content: start;
  gap: 12px;
}
.block {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 10px;
  display: grid;
  gap: 8px;
}
.block.selected {
  border-color: var(--t2);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--t2) 40%, transparent);
}
.block.changed {
  border-color: var(--t3);
}
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
h3 {
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
}
h3 code {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--ink-3);
  font-weight: 400;
}
.num {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 5px;
  background: var(--paper-3);
  font-size: 11px;
}
.code {
  max-height: 340px;
}
</style>
