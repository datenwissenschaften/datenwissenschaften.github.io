<script setup lang="ts">
import OpsDot from './OpsDot.vue'

defineProps<{ label: string; reason: string }>()
</script>

<template>
  <p class="ops-slot"><OpsDot status="unknown" /> <span>{{ label }}: {{ reason }}</span></p>
</template>
