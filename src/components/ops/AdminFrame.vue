<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { computed } from 'vue'
import OpsStrip from './OpsStrip.vue'
import { ADMIN_PATH } from '../../admin/inventory'
import type { Attention, KeyNumber } from '../../admin/ops'

const props = defineProps<{
  title: string
  page: 'overview' | 'company' | 'projects' | 'servers'
  loaded: boolean
  failures: string[]
  summary: string
  attention: Attention[]
  numbers: KeyNumber[]
  timeZone: string
}>()

const PAGES = [
  { page: 'overview', label: 'Overview', href: ADMIN_PATH },
  { page: 'company', label: 'Company', href: `${ADMIN_PATH}/company` },
  { page: 'projects', label: 'Projects', href: `${ADMIN_PATH}/projects` },
  { page: 'servers', label: 'Servers', href: `${ADMIN_PATH}/servers` },
] as const

useHead(
  computed(() => ({
    title: `${props.title} | Admin`,
    htmlAttrs: { lang: 'en', class: 'ops-page' },
    meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  })),
)
</script>

<template>
  <div class="ops wrap" :data-loaded="loaded">
    <header class="ops-head">
      <h1>{{ title }}</h1>
      <nav class="ops-switcher" aria-label="Admin pages">
        <a v-for="item in PAGES" :key="item.page" :href="item.href" :aria-current="item.page === page ? 'page' : undefined">{{
          item.label
        }}</a>
      </nav>
      <p class="ops-meta">Times in {{ timeZone }}</p>
    </header>
    <p v-for="(failure, index) in failures" :key="index" class="ops-failure" role="alert">{{ failure }}</p>
    <p v-if="!loaded && !failures.length" class="ops-muted">Loading…</p>
    <template v-if="loaded">
      <p class="ops-summary">{{ summary }}</p>
      <OpsStrip :attention="attention" :numbers="numbers" />
      <slot />
    </template>
  </div>
</template>
