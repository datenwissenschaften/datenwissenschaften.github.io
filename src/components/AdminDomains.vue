<script setup lang="ts">
import { monitorLine, monitorStatus, monitorsOf, type Server } from '../admin/inventory'

defineProps<{ server: Server; domains: string[] }>()
</script>

<template>
  <ul class="admin-domains">
    <li v-for="domain in domains" :key="domain">
      {{ domain }}
      <span
        v-for="(monitor, index) in monitorsOf(server, domain)"
        :key="index"
        :class="`admin-${monitorStatus(monitor)}`"
        :title="monitor.name"
      >
        {{ monitorLine(monitor) }}
      </span>
    </li>
  </ul>
</template>
