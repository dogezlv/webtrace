<script setup>
/**
 * Vista previa viva de una página. El HTML solo se recarga cuando cambian los bloques;
 * los cambios de estilo (tokens) y el estado del visor se envían por postMessage,
 * así mover un deslizador no hace parpadear la página ni pierde el scroll.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { buildDocument, tokensCss } from '@/lib/pageBuilder.js'

const props = defineProps({
  sections: { type: Array, required: true },
  tokens: { type: Object, required: true },
  mode: { type: String, default: 'none' }, // none | inspect | block | edit-text
  selected: { type: String, default: null },
  locked: { type: Array, default: () => [] },
  changed: { type: Array, default: () => [] },
  scrollTo: { type: Object, default: null },
  viewport: { type: String, default: 'desktop' },
  scrollRatio: { type: Number, default: null },
  title: { type: String, default: 'Vista previa de la página' },
})
const emit = defineEmits(['select', 'text', 'scroll'])

const WIDTHS = { desktop: 1280, tablet: 820, mobile: 390 }
const frame = ref(null)
const box = ref(null)
const boxSize = ref({ w: 800, h: 600 })
const doc = ref('')
const ready = ref(false)

const signature = computed(() => props.sections.map((s) => s.sid + ':' + s.html.length + ':' + hash(s.html)).join('|'))

function hash(text) {
  let h = 0
  for (let i = 0; i < text.length; i += 7) h = (h * 31 + text.charCodeAt(i)) | 0
  return h
}

watch(
  signature,
  () => {
    ready.value = false
    doc.value = buildDocument({ sections: props.sections, tokens: props.tokens, inspector: true })
  },
  { immediate: true },
)

const pageW = computed(() => WIDTHS[props.viewport] || 1280)
const scale = computed(() => Math.min(1, boxSize.value.w / pageW.value))
const frameStyle = computed(() => ({
  width: pageW.value + 'px',
  height: boxSize.value.h / scale.value + 'px',
  transform: `scale(${scale.value})`,
}))

function post(message) {
  frame.value?.contentWindow?.postMessage(message, '*')
}

function sendState(scrollTarget) {
  if (!ready.value) return
  post({ wt: 'state', mode: props.mode, selected: props.selected, locked: props.locked, changed: props.changed, scrollTo: scrollTarget || null })
}

watch(() => [props.mode, props.selected, props.locked.join(), props.changed.join()], () => sendState())
watch(() => props.scrollTo?.at, () => props.scrollTo && sendState(props.scrollTo.sid))
watch(
  () => props.tokens,
  (t) => ready.value && post({ wt: 'tokens', css: tokensCss(t) }),
  { deep: true },
)
watch(
  () => props.scrollRatio,
  (r) => r != null && ready.value && post({ wt: 'scrollRatio', r }),
)

function onMessage(e) {
  if (!frame.value || e.source !== frame.value.contentWindow) return
  const d = e.data || {}
  if (d.wt === 'ready') {
    ready.value = true
    post({ wt: 'tokens', css: tokensCss(props.tokens) })
    sendState(props.selected && props.mode !== 'none' ? props.selected : null)
  } else if (d.wt === 'select') emit('select', d.id)
  else if (d.wt === 'text') emit('text', d.id, d.html)
  else if (d.wt === 'scroll') emit('scroll', d.r)
}

let observer
onMounted(() => {
  window.addEventListener('message', onMessage)
  observer = new ResizeObserver(([entry]) => {
    boxSize.value = { w: entry.contentRect.width, h: entry.contentRect.height }
  })
  observer.observe(box.value)
})
onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
  observer?.disconnect()
})
</script>

<template>
  <div ref="box" class="frame-box" :class="viewport">
    <div class="device" :style="{ width: pageW * scale + 'px' }">
      <iframe ref="frame" :title="title" :srcdoc="doc" sandbox="allow-scripts allow-forms" :style="frameStyle"></iframe>
    </div>
  </div>
</template>

<style scoped>
.frame-box {
  position: relative;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  justify-content: center;
  background: var(--paper-3);
}
.device {
  height: 100%;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 0 0 1px var(--line);
}
iframe {
  border: 0;
  display: block;
  transform-origin: 0 0;
  background: #fff;
}
</style>
