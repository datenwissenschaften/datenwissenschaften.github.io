<script setup lang="ts">
import { computed } from 'vue'
import { monitorLine, monitorStatus, uptimeNote, type Uptime } from '../admin/inventory'

const props = defineProps<{ uptime: Uptime | null; timeZone: string }>()

const note = computed(() => uptimeNote(props.uptime, props.timeZone))
</script>

<template>
  <h2 class="admin-section">Other Uptime Kuma checks</h2>
  <p v-if="note" :class="uptime ? 'admin-failed' : 'admin-unknown'">{{ note }}</p>
  <ul v-if="uptime && uptime.others.length" class="admin-units">
    <li v-for="(monitor, index) in uptime.others" :key="index" :class="`admin-${monitorStatus(monitor)}`">
      {{ monitor.name }} · {{ monitorLine(monitor) }}
    </li>
  </ul>
  <p v-else-if="uptime" class="admin-unknown">None</p>
</template>
