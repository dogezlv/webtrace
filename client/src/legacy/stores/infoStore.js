import { defineStore } from 'pinia'
import { ref } from 'vue'
import { WEB_PALETTE_SEED } from '@/lib/pageHtml.js'

/* simple uid helper */
function uid() {
  return Date.now() + Math.random().toString(16).slice(2) // millis + random
}

function withUids(rows) {
  return rows.map((row) => ({
    ...row,
    tags: (row.tags || []).map((tag) => ({
      uid: tag.uid || uid(),
      tag: tag.tag,
      ...(tag.thumbnail ? { thumbnail: tag.thumbnail } : {}),
    })),
  }))
}

export const useInfoStore = defineStore('infoStore', () => {
  const currentUID = ref('')
  const propertyTags = ref([])
  const lassoPropsContent = ref('')
  const selectedTags = ref([])
  const isPropertyMode = ref(false)
  const lassoTagContent = ref('')
  const webPaletteReady = ref(true)
  // Page-first DesignTrace: web palette is the default semantic space
  const rows = ref(withUids(WEB_PALETTE_SEED))

  const ensureWebPalette = () => {
    rows.value = withUids(WEB_PALETTE_SEED)
    selectedTags.value = []
    propertyTags.value = []
    isPropertyMode.value = false
    lassoTagContent.value = ''
    lassoPropsContent.value = ''
    webPaletteReady.value = true
  }

  const addRow = () => {
    rows.value.push({
      name: 'Attribute',
      color: '#6c757d',
      tags: [],
    })
  }

  const addTag = (rowIdx, label = '') => {
    const row = rows.value[rowIdx]
    currentUID.value = uid()
    if (row) row.tags.push({ uid: currentUID.value, tag: label })
  }

  const addThumbnailToTag = (rowIdx, url, uid = currentUID.value) => {
    const tagEl = rows.value[rowIdx].tags.find((t) => t.uid === uid)
    if (tagEl) {
      tagEl.thumbnail = url
      console.log(url)
    }
  }

  const removeTag = (rowIdx, tagIdx) => {
    const row = rows.value[rowIdx]
    if (row) row.tags.splice(tagIdx, 1)
  }

  const removeRow = (rowIdx) => {
    if (rowIdx >= 0 && rowIdx < rows.value.length) {
      rows.value.splice(rowIdx, 1)
    }
  }

  return {
    rows,
    propertyTags,
    selectedTags,
    isPropertyMode,
    lassoTagContent,
    lassoPropsContent,
    webPaletteReady,
    addRow,
    addTag,
    removeTag,
    removeRow,
    addThumbnailToTag,
    ensureWebPalette,
  }
})
