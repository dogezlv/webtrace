<script setup>
import { CircleCheck, CircleAlert, Info, X } from 'lucide-vue-next'
import { useUi } from '@/stores/ui.js'

const ui = useUi()
const icons = { success: CircleCheck, error: CircleAlert, warn: CircleAlert, info: Info }

function run(t) {
  t.action.run()
  ui.dismissToast(t.id)
}
</script>

<template>
  <div class="toasts" role="status" aria-live="polite">
    <div v-for="t in ui.toasts" :key="t.id" class="toast" :class="t.tone">
      <component :is="icons[t.tone] || Info" :size="17" aria-hidden="true" />
      <p>{{ t.message }}</p>
      <button v-if="t.action" class="btn btn-sm" @click="run(t)">{{ t.action.label }}</button>
      <button class="btn btn-ghost btn-sm icon-btn" aria-label="Cerrar aviso" @click="ui.dismissToast(t.id)">
        <X :size="15" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  /* Abajo a la derecha, sobre la vista previa: no tapa el panel de la tarea ni la guía de evaluación. */
  right: 18px;
  bottom: 18px;
  display: grid;
  gap: 8px;
  z-index: 3000;
  width: min(440px, calc(100vw - 32px));
}
.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px 9px 14px;
  background: var(--ink);
  color: #fff;
  border-radius: var(--radius);
  box-shadow: var(--shadow-pop);
  animation: rise 0.18s ease-out;
}
.toast p {
  flex: 1;
}
.toast.success svg:first-child {
  color: #7fdca6;
}
.toast.error svg:first-child,
.toast.warn svg:first-child {
  color: #ffc069;
}
.toast .btn {
  background: transparent;
  color: #fff;
  border-color: rgba(255, 255, 255, 0.4);
}
.toast .btn:hover {
  background: rgba(255, 255, 255, 0.12);
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
</style>
