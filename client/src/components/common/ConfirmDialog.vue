<script setup>
import { nextTick, ref, watch } from 'vue'
import { useUi } from '@/stores/ui.js'

const ui = useUi()
const box = ref(null)

watch(
  () => ui.dialog,
  async (d) => {
    if (!d) return
    await nextTick()
    box.value?.querySelector('button')?.focus()
  },
)

function onKey(e) {
  if (e.key === 'Escape') ui.answer('cancel')
}
</script>

<template>
  <div v-if="ui.dialog" class="backdrop" @click.self="ui.answer('cancel')" @keydown="onKey">
    <div ref="box" class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-body">
      <h2 id="dlg-title">{{ ui.dialog.title }}</h2>
      <p id="dlg-body">{{ ui.dialog.body }}</p>
      <div class="actions">
        <button
          v-for="a in ui.dialog.actions"
          :key="a.id"
          class="btn"
          :class="{ 'btn-primary': a.tone === 'primary', 'btn-danger': a.tone === 'danger', 'btn-ghost': a.tone === 'ghost' }"
          @click="ui.answer(a.id)"
        >
          {{ a.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  background: rgba(24, 34, 44, 0.45);
  display: grid;
  place-items: center;
  z-index: 4000;
}
.dialog {
  width: min(440px, calc(100vw - 32px));
  background: var(--paper);
  border-radius: var(--radius-l);
  padding: 20px;
  box-shadow: var(--shadow-pop);
  display: grid;
  gap: 10px;
}
h2 {
  font-size: 17px;
}
p {
  color: var(--ink-2);
}
.actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  flex-wrap: wrap;
  margin-top: 6px;
}
</style>
