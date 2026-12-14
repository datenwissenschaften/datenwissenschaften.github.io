<script setup lang="ts">
defineProps<{ title: string; count: number; failed: number }>()
</script>

<template>
  <details class="admin-fold" :open="failed > 0">
    <summary>
      <h4>{{ title }} · {{ count }}</h4>
      <span v-if="failed" class="admin-failed">{{ failed }} failed</span>
    </summary>
    <slot />
  </details>
</template>
