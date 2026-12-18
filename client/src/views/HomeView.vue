<script setup>
import { ArrowRight, FlaskConical } from 'lucide-vue-next'
import { TASKS, NEEDS } from '@/lib/tasks.js'
import TaskIcon from '@/components/common/TaskIcon.vue'
</script>

<template>
  <div class="home">
    <header class="top">
      <span class="logo">WebTrace</span>
      <nav>
        <a href="#/estudio" class="btn btn-primary">Abrir el estudio</a>
        <a href="#/evaluacion" class="btn"><FlaskConical :size="15" /> Evaluación con usuarios</a>
      </nav>
    </header>

    <main>
      <section class="intro">
        <div class="copy">
          <h1>Genera páginas web con IA sin perder lo que ya aprobaste.</h1>
          <p class="lead">
            En vez de un chat lineal, WebTrace guarda cada intento como una versión en un árbol, separa el estilo de la estructura y deja que la
            IA cambie un solo bloque mientras el resto queda protegido.
          </p>
          <a href="#/estudio?tarea=1" class="btn btn-primary btn-lg">Empezar por la tarea 1 <ArrowRight :size="16" /></a>
        </div>
        <figure class="mini-tree" aria-label="Ejemplo de árbol de versiones">
          <div class="n" data-task="1" style="left: 0; top: 0"><b>V1</b> Encargo</div>
          <div class="n" data-task="3" style="left: 150px; top: 0"><b>V2</b> Estilo</div>
          <div class="n" data-task="3" style="left: 300px; top: 0"><b>V4</b> Portada</div>
          <div class="n" data-task="3" style="left: 150px; top: 70px"><b>V3</b> Tinta</div>
          <div class="n" data-task="5" style="left: 300px; top: 140px"><b>V5</b> Combinación</div>
          <svg width="430" height="190" aria-hidden="true">
            <path d="M120,18 H150" /><path d="M270,18 H300" /><path d="M120,18 H135 V88 H150" /><path d="M270,88 H285 V158 H300" />
          </svg>
          <figcaption>A la derecha sigue la evolución; hacia abajo, las alternativas.</figcaption>
        </figure>
      </section>

      <section class="who">
        <h2>Para quién es</h2>
        <div class="who-grid">
          <div>
            <h3>Estudiantes de Computación y desarrolladores frontend junior</h3>
            <p>De 19 a 28 años, hispanohablantes, que conocen HTML, CSS y JavaScript y usan v0, ChatGPT o Claude para prototipar proyectos de curso, titulación o clientes.</p>
          </div>
          <div>
            <h3>Lo que les frena hoy</h3>
            <p>Reescriben el prompt por miedo a romper lo aprobado, esperan sin saber qué pasa, la IA cambia bloques que no pidieron y recuperar una versión anterior exige recordar en qué mensaje estaba.</p>
          </div>
          <div>
            <h3>Lo que buscan</h3>
            <p>Control estético sin perder previsibilidad: validar rápido, cambiar solo lo necesario y entregar a tiempo.</p>
          </div>
        </div>
      </section>

      <section class="tasks">
        <h2>Las 5 tareas, una por pestaña</h2>
        <p class="sub">Cada tarea tiene su número, color e ícono en todo el estudio. Puedes empezar por cualquiera.</p>
        <ol class="task-list">
          <li v-for="t in TASKS" :key="t.id" :data-task="t.id">
            <a :href="`#/estudio?tarea=${t.id}`">
              <span class="head"><span class="task-badge">{{ t.id }}</span><TaskIcon :task="t.id" :size="18" /><strong>{{ t.title }}</strong></span>
              <span class="goal">{{ t.goal }}</span>
              <span class="before">Antes, en un chat: {{ t.pdf.toLowerCase() }}.</span>
              <span class="needs">Atiende: {{ t.needs.map((n) => '#' + n).join(', ') }}</span>
            </a>
          </li>
        </ol>
      </section>

      <section class="needs-all">
        <h2>Necesidades detectadas en el análisis</h2>
        <ol>
          <li v-for="(text, n) in NEEDS" :key="n"><strong>#{{ n }}</strong> {{ text }}</li>
        </ol>
      </section>
    </main>
  </div>
</template>

<style scoped>
.home {
  min-height: 100vh;
  overflow: auto;
  background: var(--paper);
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 32px;
  border-bottom: 1px solid var(--line);
  position: sticky;
  top: 0;
  background: var(--paper);
  z-index: 2;
}
.logo {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 18px;
}
.top nav {
  display: flex;
  gap: 8px;
}
main {
  max-width: 1120px;
  margin: 0 auto;
  padding: 48px 32px 80px;
  display: grid;
  gap: 64px;
}
.intro {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 40px;
  align-items: center;
}
.copy {
  display: grid;
  gap: 18px;
  justify-items: start;
}
h1 {
  font-size: clamp(30px, 4vw, 44px);
  line-height: 1.08;
  letter-spacing: -0.02em;
  max-width: 18ch;
}
.lead {
  font-size: 17px;
  color: var(--ink-2);
  max-width: 56ch;
}
.mini-tree {
  position: relative;
  margin: 0;
  height: 230px;
  padding: 20px;
  background-color: var(--canvas);
  background-image: radial-gradient(var(--canvas-dot) 1px, transparent 1px);
  background-size: 16px 16px;
  border-radius: var(--radius-l);
}
.mini-tree .n {
  position: absolute;
  margin: 20px;
  width: 120px;
  padding: 8px 10px;
  background: var(--paper);
  border: 1px solid var(--line-strong);
  border-top: 4px solid var(--task);
  border-radius: 8px;
  font-size: 12px;
  z-index: 1;
}
.mini-tree .n b {
  font-family: var(--mono);
}
.mini-tree svg {
  position: absolute;
  top: 20px;
  left: 20px;
}
.mini-tree path {
  fill: none;
  stroke: #8b98a5;
  stroke-width: 2;
}
.mini-tree figcaption {
  position: absolute;
  bottom: 12px;
  left: 20px;
  font-size: 12px;
  color: var(--ink-2);
}
h2 {
  font-size: 22px;
  margin-bottom: 16px;
}
.who-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}
.who h3 {
  font-size: 15px;
  margin-bottom: 6px;
}
.who p {
  color: var(--ink-2);
}
.sub {
  color: var(--ink-2);
  margin: -8px 0 16px;
}
.task-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
}
.task-list a {
  height: 100%;
  display: grid;
  align-content: start;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--line);
  border-top: 4px solid var(--task);
  border-radius: var(--radius);
  color: inherit;
  text-decoration: none;
  background: var(--paper);
}
.task-list a:hover {
  border-color: var(--task);
  box-shadow: var(--shadow);
}
.head {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--task);
}
.head strong {
  color: var(--ink);
  font-size: 14px;
}
.goal {
  font-size: 13px;
  color: var(--ink-2);
}
.before {
  font-size: 12px;
  color: var(--ink-3);
}
.needs {
  font-size: 12px;
  font-weight: 600;
  color: var(--task);
}
.needs-all ol {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 24px;
  color: var(--ink-2);
}
@media (max-width: 980px) {
  .intro,
  .who-grid {
    grid-template-columns: 1fr;
  }
  .task-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
