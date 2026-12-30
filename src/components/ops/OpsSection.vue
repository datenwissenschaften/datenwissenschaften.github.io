<script setup lang="ts">
defineProps<{ id: string; title: string }>()
</script>

<template>
  <section :id="id" class="ops-section" :aria-labelledby="`${id}-title`">
    <header class="ops-section-head">
      <h2 :id="`${id}-title`">{{ title }}</h2>
    </header>
    <slot />
  </section>
</template>
