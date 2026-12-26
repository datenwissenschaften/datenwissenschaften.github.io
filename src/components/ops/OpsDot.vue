<script setup lang="ts">
import type { Status } from '../../admin/inventory'

defineProps<{ status: Status }>()
</script>

<template>
  <span class="ops-dot" :data-status="status" role="img" :aria-label="status" :title="status" />
</template>
