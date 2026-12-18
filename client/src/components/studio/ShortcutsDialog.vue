<script setup>
import { X } from 'lucide-vue-next'
import { useUi } from '@/stores/ui.js'
import { TASKS, VERSION_KINDS } from '@/lib/tasks.js'
import TaskIcon from '@/components/common/TaskIcon.vue'

const ui = useUi()
</script>

<template>
  <div v-if="ui.shortcutsOpen" class="backdrop" @click.self="ui.shortcutsOpen = false">
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="help-title">
      <div class="top">
        <h2 id="help-title">Atajos y leyenda</h2>
        <button class="btn btn-ghost icon-btn" aria-label="Cerrar ayuda" @click="ui.shortcutsOpen = false"><X :size="18" /></button>
      </div>
      <div class="grid">
        <section>
          <h3>Tareas</h3>
          <ul class="tasks">
            <li v-for="t in TASKS" :key="t.id" :data-task="t.id">
              <span class="task-badge">{{ t.id }}</span><TaskIcon :task="t.id" :size="14" />
              <span><strong>{{ t.title }}</strong></span>
            </li>
          </ul>
        </section>
        <section>
          <h3>Atajos de teclado</h3>
          <dl>
            <div><dt><kbd>1</kbd>–<kbd>5</kbd></dt><dd>Cambiar de tarea</dd></div>
            <div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Moverse entre tareas con el foco en la barra</dd></div>
            <div><dt><kbd>Ctrl</kbd> + <kbd>Enter</kbd></dt><dd>Enviar el texto que estás escribiendo</dd></div>
            <div><dt><kbd>Esc</kbd></dt><dd>Cerrar comparación, diálogo o ayuda</dd></div>
            <div><dt><kbd>?</kbd></dt><dd>Abrir esta ayuda</dd></div>
          </dl>
          <h3>Colores del árbol</h3>
          <ul class="kinds">
            <li v-for="(k, id) in VERSION_KINDS" :key="id" :data-task="k.task"><span class="dot"></span>{{ k.label }} (tarea {{ k.task }})</li>
          </ul>
        </section>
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
  width: min(820px, calc(100vw - 32px));
  max-height: calc(100vh - 40px);
  overflow: auto;
  background: var(--paper);
  border-radius: var(--radius-l);
  padding: 20px 22px;
  box-shadow: var(--shadow-pop);
  display: grid;
  gap: 12px;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
h2 {
  font-size: 19px;
}
h3 {
  font-size: 14px;
  margin: 0 0 8px;
}
.intro {
  color: var(--ink-2);
}
.grid {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 22px;
}
.tasks,
.kinds {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 8px;
}
.tasks li {
  display: flex;
  gap: 7px;
  align-items: flex-start;
  color: var(--ink-2);
}
.tasks li svg {
  color: var(--task);
  margin-top: 4px;
  flex: none;
}
dl {
  margin: 0 0 16px;
  display: grid;
  gap: 6px;
}
dl div {
  display: grid;
  grid-template-columns: 130px 1fr;
  gap: 8px;
}
dd {
  margin: 0;
  color: var(--ink-2);
}
kbd {
  font-family: var(--mono);
  font-size: 11px;
  border: 1px solid var(--line-strong);
  border-bottom-width: 2px;
  border-radius: 4px;
  padding: 1px 5px;
  background: var(--paper-2);
}
.kinds li {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dot {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: var(--task);
}
</style>
