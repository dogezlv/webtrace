<script setup>
import { onMounted } from 'vue'
import { Download, ZoomIn, ZoomOut, Maximize } from 'lucide-vue-next'
import { useAllUtil } from '@/stores/allUtilStore.js'
import { useNode } from '@/stores/nodeStore.js'
import { useCamera } from '@/stores/cameraStore.js'
import { fitAll } from '@/composables/useCanvasNavigation.js'
import { useGeneration } from '@/stores/generationStore.js'
import { useInfoStore } from '@/stores/infoStore.js'

const emit = defineEmits(['exportBranchTags'])

const generationStore = useGeneration()
const allUtilStore = useAllUtil()
const nodeStore = useNode()
const camera = useCamera()
const infoStore = useInfoStore()

onMounted(() => {
  infoStore.ensureWebPalette()
  allUtilStore.isTxt2Page = true
  allUtilStore.isTxt2Img = false
})

function nextFreePosition() {
  const center = camera.viewCenter()
  let x = Math.round(center.x - nodeStore.defaultNodeWidth / 2)
  let y = Math.round(center.y - nodeStore.defaultNodeHeight / 2)
  const alts = nodeStore.nodeBranchList.flatMap((b) => b.nodes.flatMap((n) => n.alts))
  while (alts.some((a) => Math.abs(a.position.x - x) < 10 && Math.abs(a.position.y - y) < 10)) {
    x += 30
    y += 30
  }
  return { x, y }
}

const addBranchNodeAlt = async () => {
  infoStore.ensureWebPalette()
  const { x, y } = nextFreePosition()
  // Blank starter page: no LLM tokens
  await nodeStore.createHtmlAlt({
    htmlContent: undefined,
    useStarter: true,
    posX: x,
    posY: y,
  })
}

async function generatePage() {
  try {
    infoStore.ensureWebPalette()
    const { x, y } = nextFreePosition()
    await nodeStore.createHtmlAlt({
      prompt:
        generationStore.generalPrompt ||
        'Landing page with hero, short copy, and one primary CTA.',
      posX: x,
      posY: y,
    })
  } catch (error) {
    console.error('Error generating page:', error)
  }
}

function switchTxt2Page() {
  allUtilStore.switchTxt2Page()
}
</script>

<template>
  <div class="mx-auto">
    <div v-show="allUtilStore.isTxt2Page" class="input-group my-2">
      <textarea
        v-model="generationStore.generalPrompt"
        class="form-control"
        aria-label="Page prompt"
        placeholder="Describe the web page to create…"
      ></textarea>
      <button class="btn-outline-dark input-group-text btn" @click="generatePage">
        Generate Page
      </button>
    </div>
    <button title="Add blank page node" class="btn btn-sm btn-light m-1" @click="addBranchNodeAlt">
      +
    </button>
    <button
      title="Generate web page"
      @click="switchTxt2Page"
      :class="['btn btn-sm btn-light mx-1', { active: allUtilStore.isTxt2Page }]"
    >
      Page
    </button>

    <button
      title="Export Branch Tags"
      @click="emit('exportBranchTags')"
      class="btn btn-sm btn-light"
    >
      <Download color="black" :size="15"></Download>
    </button>

    <div class="btn-group m-1" role="group" aria-label="Zoom">
      <button
        title="Zoom out (Ctrl/Cmd -)"
        class="btn btn-sm btn-light"
        @click="camera.zoomBy(1 / 1.2)"
      >
        <ZoomOut color="black" :size="15" />
      </button>
      <button
        title="Reset to 100% (Ctrl/Cmd 0)"
        class="btn btn-sm btn-light zoom-label"
        @click="camera.resetZoom()"
      >
        {{ Math.round(camera.zoom * 100) }}%
      </button>
      <button title="Zoom in (Ctrl/Cmd +)" class="btn btn-sm btn-light" @click="camera.zoomBy(1.2)">
        <ZoomIn color="black" :size="15" />
      </button>
      <button title="Fit everything (Shift 1)" class="btn btn-sm btn-light" @click="fitAll()">
        <Maximize color="black" :size="15" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.zoom-label {
  min-width: 52px;
  font-variant-numeric: tabular-nums;
}
</style>
