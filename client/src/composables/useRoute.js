import { ref } from 'vue'

/** Enrutado mínimo por hash: #/ (inicio), #/estudio, #/evaluacion. Admite ?tarea=N. */
function parse() {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  const [path, query = ''] = raw.split('?')
  return { path: path || '/', query: Object.fromEntries(new URLSearchParams(query)) }
}

const route = ref(parse())
window.addEventListener('hashchange', () => {
  route.value = parse()
})

export function useRoute() {
  return route
}

export function navigate(path) {
  window.location.hash = path
}
