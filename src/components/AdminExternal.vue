<script setup lang="ts">
import { computed } from 'vue'
import { externalGroups } from '../admin/groups'
import type { External } from '../admin/inventory'

const props = defineProps<{ services: External[] }>()

const groups = computed(() => externalGroups(props.services))
</script>

<template>
  <h2 class="admin-section">External</h2>
  <section v-for="group in groups" :key="group.name">
    <h3 class="admin-kind">{{ group.name }}</h3>
    <ul class="admin-external">
      <li v-for="service in group.services" :key="service.name">
        <p>
          <strong>{{ service.name }}</strong>
          <span :class="`admin-${service.status}`">{{ service.status }}</span>
        </p>
        <p class="admin-unknown">{{ service.role }}</p>
        <p>{{ service.detail }}</p>
      </li>
    </ul>
  </section>
</template>
