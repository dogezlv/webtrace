<script setup>
import { computed } from 'vue'
import { FilePenLine, ScanSearch, SlidersHorizontal, History, Combine } from 'lucide-vue-next'
import { taskById } from '@/lib/tasks.js'

const props = defineProps({ task: { type: Number, required: true }, size: { type: Number, default: 16 } })
const map = { FilePenLine, ScanSearch, SlidersHorizontal, History, Combine }
const icon = computed(() => map[taskById(props.task).icon])
</script>

<template>
  <component :is="icon" :size="size" aria-hidden="true" />
</template>
