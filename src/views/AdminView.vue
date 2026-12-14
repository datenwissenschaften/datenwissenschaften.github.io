<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import AdminChecks from '../components/AdminChecks.vue'
import AdminServer from '../components/AdminServer.vue'
import { fetchInventory, type Inventory } from '../admin/inventory'

const REFRESH_MS = 60_000

useHead({
  title: 'Servers | Dr. Franke Datenwissenschaften',
  htmlAttrs: { lang: 'en' },
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const inventory = ref<Inventory | null>(null)
const failure = ref<string | null>(null)
const timeZone = ref('UTC')
let refresh: number | undefined

async function load() {
  try {
    inventory.value = await fetchInventory()
    failure.value = null
  } catch (error) {
    failure.value = error instanceof Error ? error.message : String(error)
  }
}

onMounted(() => {
  timeZone.value = Intl.DateTimeFormat().resolvedOptions().timeZone
  void load()
  refresh = window.setInterval(load, REFRESH_MS)
})

onBeforeUnmount(() => window.clearInterval(refresh))
</script>

<template>
  <section class="admin wrap">
    <p class="eyebrow">Admin</p>
    <h1>Servers</h1>
    <p v-if="failure" class="admin-failed" role="alert">{{ failure }}</p>
    <p v-else-if="inventory === null" class="admin-unknown">Loading…</p>
    <template v-if="inventory">
      <div class="admin-servers">
        <AdminServer v-for="server in inventory.servers" :key="server.host" :server="server" :time-zone="timeZone" />
      </div>
      <AdminChecks :uptime="inventory.uptime" :time-zone="timeZone" />
      <h2 class="admin-section">External</h2>
      <ul class="admin-external">
        <li v-for="service in inventory.external" :key="service.name">
          <p>
            <strong>{{ service.name }}</strong>
            <span :class="`admin-${service.status}`">{{ service.status }}</span>
          </p>
          <p class="admin-unknown">{{ service.role }}</p>
          <p>{{ service.detail }}</p>
        </li>
      </ul>
    </template>
  </section>
</template>
