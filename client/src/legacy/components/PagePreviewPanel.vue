<script setup>
import { computed, ref } from 'vue'
import { previewDocument } from '@/lib/pageHtml.js'

const props = defineProps({
  alt: {
    type: Object,
    default: null,
  },
})

const codeOpen = ref(false)

const title = computed(() => {
  if (!props.alt) return 'Sin versión'
  const tag = props.alt.properties?.[0]?.tag
  return tag || 'Versión seleccionada'
})

const srcdoc = computed(() =>
  props.alt?.htmlContent ? previewDocument(props.alt.htmlContent) : '',
)

const source = computed(() => props.alt?.htmlContent || '')
</script>

<template>
  <aside class="page-preview-panel" aria-label="Vista de la versión elegida">
    <div class="preview-head">
      <div>
        <p class="eyebrow">Vista previa</p>
        <h2>{{ title }}</h2>
      </div>
      <button
        type="button"
        class="tool-btn"
        :aria-pressed="codeOpen"
        :disabled="!alt"
        @click="codeOpen = !codeOpen"
      >
        {{ codeOpen ? 'Ver la página' : 'Ver el código' }}
      </button>
    </div>

    <div v-if="!alt" class="empty">
      Genera o selecciona una versión en el lienzo para verla aquí a tamaño real.
    </div>
    <pre v-else-if="codeOpen" class="source">{{ source }}</pre>
    <iframe
      v-else
      class="frame"
      title="Vista de la versión"
      sandbox="allow-scripts"
      :key="alt?.id + ':' + (alt?.htmlContent?.length || 0)"
      :srcdoc="srcdoc"
    ></iframe>

    <p class="status" role="status">
      {{
        alt
          ? 'Estás viendo la versión elegida. Usa la Palette para ramificar alternativas.'
          : 'Cuando haya una página, aparecerá aquí su vista ampliada.'
      }}
    </p>
  </aside>
</template>

<style scoped>
.page-preview-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  min-height: 0;
  height: 100%;
  padding: 14px;
  background: #172026;
  color: #e8eef2;
  border-left: 1px solid #31424c;
  font-family: 'Noto Sans', 'Segoe UI', sans-serif;
}

.preview-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.eyebrow {
  margin: 0 0 2px;
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #9eb0bb;
}

h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.tool-btn {
  border: 1px solid #31424c;
  background: #1e2a32;
  color: inherit;
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 12px;
  cursor: pointer;
}

.tool-btn[aria-pressed='true'] {
  border-color: #4ec4cf;
}

.tool-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.frame,
.source,
.empty {
  flex: 1;
  min-height: 0;
  width: 100%;
  border: 1px solid #31424c;
  border-radius: 12px;
  background: #fff;
}

.empty {
  display: grid;
  place-items: center;
  padding: 24px;
  color: #5b6b75;
  background: #10171c;
  text-align: center;
  font-size: 14px;
}

.source {
  margin: 0;
  padding: 12px;
  overflow: auto;
  background: #10171c;
  color: #d7e2e8;
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-word;
}

.status {
  margin: 0;
  color: #9eb0bb;
  font-size: 12px;
}
</style>
