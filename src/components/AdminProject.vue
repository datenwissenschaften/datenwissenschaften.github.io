<script setup lang="ts">
import { groupSummary, type ProjectGroup } from '../admin/groups'
import AdminApps from './AdminApps.vue'

defineProps<{ group: ProjectGroup }>()
</script>

<template>
  <article class="admin-project">
    <header>
      <h3>{{ group.project }}</h3>
      <p :class="group.down ? 'admin-failed' : 'admin-unknown'">{{ groupSummary(group) }}</p>
    </header>
    <AdminApps v-if="group.running.length" :apps="group.running" />
    <details v-if="group.stopped.length" class="admin-fold">
      <summary>{{ group.stopped.length }} stopped</summary>
      <AdminApps :apps="group.stopped" />
    </details>
  </article>
</template>
