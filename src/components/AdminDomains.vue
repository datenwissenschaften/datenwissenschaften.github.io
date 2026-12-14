<script setup lang="ts">
import { monitorLine, monitorStatus, monitorsOf, type Monitor } from '../admin/inventory'

defineProps<{ domains: string[]; monitors: Monitor[] }>()
</script>

<template>
  <ul class="admin-domains">
    <li v-for="domain in domains" :key="domain">
      {{ domain }}
      <span
        v-for="(monitor, index) in monitorsOf(monitors, domain)"
        :key="index"
        :class="`admin-${monitorStatus(monitor)}`"
        :title="monitor.name"
      >
        {{ monitorLine(monitor) }}
      </span>
    </li>
  </ul>
</template>
