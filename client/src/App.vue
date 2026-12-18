<script setup>
import { computed } from 'vue'
import { useRoute } from '@/composables/useRoute.js'
import HomeView from '@/views/HomeView.vue'
import StudioView from '@/views/StudioView.vue'
import EvaluationView from '@/views/EvaluationView.vue'
import ToastStack from '@/components/common/ToastStack.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const route = useRoute()
const view = computed(() => {
  if (route.value.path.startsWith('/estudio')) return 'studio'
  if (route.value.path.startsWith('/evaluacion')) return 'evaluation'
  return 'home'
})
</script>

<template>
  <HomeView v-if="view === 'home'" />
  <StudioView v-else-if="view === 'studio'" :initial-task="Number(route.query.tarea) || null" />
  <EvaluationView v-else />
  <ToastStack />
  <ConfirmDialog />
</template>
