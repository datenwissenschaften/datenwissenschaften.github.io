<script setup lang="ts">
defineProps<{ id: string; title: string; asOf?: string | null; stale?: boolean }>()
</script>

<template>
  <section :id="id" class="ops-section" :aria-labelledby="`${id}-title`">
    <header class="ops-section-head">
      <h2 :id="`${id}-title`">{{ title }}</h2>
      <p v-if="asOf" class="ops-meta" :class="{ 'ops-stale': stale }">
        {{ stale ? 'Stale, last' : 'As of' }} {{ asOf }}
      </p>
    </header>
    <slot />
  </section>
</template>
