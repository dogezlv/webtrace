<script setup>
import { FilePenLine } from 'lucide-vue-next'
import { useStudio } from '@/composables/useStudio.js'

const studio = useStudio()
</script>

<template>
  <div class="none">
    <div class="ghost" aria-hidden="true"><span></span><span></span><span></span></div>
    <button class="btn btn-primary" data-task="1" @click="studio.setTask(1)"><FilePenLine :size="15" /> Crear la página</button>
  </div>
</template>

<style scoped>
.none {
  display: grid;
  gap: 14px;
  justify-items: center;
  padding: 28px 14px;
}
.t {
  font-weight: 700;
  color: var(--ink);
}
.ghost {
  width: 150px;
  padding: 12px;
  display: grid;
  gap: 8px;
  border: 2px dashed var(--line-strong);
  border-radius: var(--radius);
}
.ghost span {
  height: 10px;
  border-radius: 4px;
  background: var(--paper-3);
}
.ghost span:first-child {
  height: 34px;
}
.ghost span:last-child {
  width: 60%;
}
</style>
