import { defineStore } from 'pinia'
import { ref } from 'vue'

const KEY = 'webtrace:telemetry'

function load() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

/**
 * Registro de acciones de la persona. Lo usa la página de evaluación para comprobar
 * automáticamente los criterios de éxito de cada tarea y para contar errores y ayudas.
 * Se guarda en sessionStorage para sobrevivir a una recarga durante una prueba.
 */
export const useTelemetry = defineStore('telemetry', () => {
  const events = ref(load())

  function persist() {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(events.value))
    } catch {
      /* sin espacio: la telemetría sigue en memoria */
    }
  }

  function log(type, data = {}) {
    events.value.push({ type, data, at: Date.now() })
    if (events.value.length > 2000) events.value.splice(0, events.value.length - 2000)
    persist()
  }

  function since(at) {
    return events.value.filter((e) => e.at >= at)
  }

  function clear() {
    events.value = []
    persist()
  }

  return { events, log, since, clear }
})
