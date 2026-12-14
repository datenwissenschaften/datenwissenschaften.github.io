<script setup lang="ts">
import type { PlacedApp } from '../admin/groups'
import { serverName, size } from '../admin/inventory'
import AdminDomains from './AdminDomains.vue'

defineProps<{ apps: PlacedApp[] }>()
</script>

<template>
  <ul class="admin-apps">
    <li v-for="{ app, host, monitors } in apps" :key="`${host}/${app.name}`">
      <p>
        <strong>{{ app.name }}</strong>
        <span class="admin-badge">{{ serverName(host) }}</span>
        <span :class="app.running ? 'admin-ok' : 'admin-unknown'">
          {{ app.running ? 'running' : 'stopped' }} · {{ app.processes }}
        </span>
        <span class="admin-unknown">{{ app.cpu_percent.toFixed(1) }} % CPU · {{ size(app.memory_bytes) }}</span>
      </p>
      <AdminDomains :domains="app.domains" :monitors="monitors" />
    </li>
  </ul>
</template>
