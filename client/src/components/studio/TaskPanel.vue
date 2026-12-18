<script setup>
/** Panel de la tarea activa: solo su identidad (número, color, ícono, nombre) y sus controles. */
import { computed } from 'vue'
import { useUi } from '@/stores/ui.js'
import { taskById } from '@/lib/tasks.js'
import TaskIcon from '@/components/common/TaskIcon.vue'
import BriefPanel from '@/components/studio/panels/BriefPanel.vue'
import InspectPanel from '@/components/studio/panels/InspectPanel.vue'
import RefinePanel from '@/components/studio/panels/RefinePanel.vue'
import RecoverPanel from '@/components/studio/panels/RecoverPanel.vue'
import CombinePanel from '@/components/studio/panels/CombinePanel.vue'

const ui = useUi()
const task = computed(() => taskById(ui.activeTask))
const panels = { 1: BriefPanel, 2: InspectPanel, 3: RefinePanel, 4: RecoverPanel, 5: CombinePanel }
</script>

<template>
  <aside class="task-panel" :data-task="task.id" :aria-labelledby="`task-title-${task.id}`" role="tabpanel">
    <div class="panel-head">
      <span class="task-badge big">{{ task.id }}</span>
      <TaskIcon :task="task.id" :size="18" class="ticon" />
      <h1 :id="`task-title-${task.id}`">{{ task.title }}</h1>
    </div>
    <div class="panel-body scroll">
      <component :is="panels[task.id]" />
    </div>
  </aside>
</template>

<style scoped>
.task-panel {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  background: var(--paper);
  border-right: 1px solid var(--line);
}
.panel-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-top: 4px solid var(--task);
  border-bottom: 1px solid var(--line);
  background: color-mix(in srgb, var(--task) 5%, white);
}
.task-badge.big {
  width: 32px;
  height: 32px;
  font-size: 16px;
  border-radius: 9px;
}
.ticon {
  color: var(--task);
}
h1 {
  font-size: 18px;
  font-weight: 700;
}
.panel-body {
  padding: 14px 16px 24px;
}
</style>
