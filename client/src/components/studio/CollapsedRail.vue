<script setup>
/** Columna plegada: una franja delgada que conserva lo esencial y se vuelve a abrir con un clic. */
defineProps({
  label: { type: String, required: true },
  detail: { type: String, default: '' },
  side: { type: String, default: 'left' }, // de qué lado se abre el panel
})
defineEmits(['expand'])
</script>

<template>
  <button class="rail" :class="side" :aria-label="`Mostrar ${label}`" :title="`Mostrar ${label}`" @click="$emit('expand')">
    <span class="ico"><slot name="icon" /></span>
    <span class="txt">{{ label }}<small v-if="detail"> · {{ detail }}</small></span>
    <span class="dot"><slot name="extra" /></span>
  </button>
</template>

<style scoped>
.rail {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border: 0;
  border-left: 1px solid var(--line);
  background: var(--paper);
  color: var(--ink-2);
  cursor: pointer;
  overflow: hidden;
}
.rail:hover {
  background: var(--paper-2);
  color: var(--ink);
}
.ico {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--paper-3);
}
.txt {
  writing-mode: vertical-rl;
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.txt small {
  font-weight: 500;
  color: var(--ink-3);
}
</style>
