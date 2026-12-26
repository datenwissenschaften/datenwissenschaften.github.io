<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AdminChecks from '../components/AdminChecks.vue'
import AdminExternal from '../components/AdminExternal.vue'
import AdminProject from '../components/AdminProject.vue'
import AdminSecurity from '../components/AdminSecurity.vue'
import AdminServer from '../components/AdminServer.vue'
import { needsAttention, projectGroups } from '../admin/groups'
import { fetchInventory, type Inventory } from '../admin/inventory'
import { fetchSecurity, type Overview } from '../admin/security'

const REFRESH_MS = 60_000

useHead({
  title: 'Inventory | Dr. Franke Datenwissenschaften',
  htmlAttrs: { lang: 'en' },
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const inventory = ref<Inventory | null>(null)
const failure = ref<string | null>(null)
const security = ref<Overview | null>(null)
const securityFailure = ref<string | null>(null)
const timeZone = ref('UTC')
let refresh: number | undefined

const attention = computed(() => (inventory.value === null ? [] : needsAttention(inventory.value)))
const projects = computed(() => (inventory.value === null ? [] : projectGroups(inventory.value.servers)))

const message = (error: unknown) => (error instanceof Error ? error.message : String(error))

async function loadInventory() {
  try {
    inventory.value = await fetchInventory()
    failure.value = null
  } catch (error) {
    failure.value = message(error)
  }
}

// The security overview loads on its own, so either source failing leaves the other on the page.
async function loadSecurity() {
  try {
    security.value = await fetchSecurity()
    securityFailure.value = null
  } catch (error) {
    securityFailure.value = message(error)
  }
}

const load = () => Promise.all([loadInventory(), loadSecurity()])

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
    <h1>Inventory</h1>
    <p v-if="failure" class="admin-failed" role="alert">{{ failure }}</p>
    <p v-else-if="inventory === null" class="admin-unknown">Loading…</p>
    <template v-if="inventory">
      <section v-if="attention.length" class="admin-attention" role="alert">
        <h2>Needs attention · {{ attention.length }}</h2>
        <ul>
          <li v-for="(item, index) in attention" :key="index">{{ item }}</li>
        </ul>
      </section>
      <p v-else class="admin-ok">Nothing needs attention</p>

      <h2 class="admin-section">Projects</h2>
      <div class="admin-projects">
        <AdminProject v-for="group in projects" :key="group.project" :group="group" />
      </div>

      <h2 class="admin-section">Servers</h2>
      <div class="admin-servers">
        <AdminServer v-for="server in inventory.servers" :key="server.host" :server="server" :time-zone="timeZone" />
      </div>
      <AdminChecks :uptime="inventory.uptime" :time-zone="timeZone" />
      <AdminExternal :services="inventory.external" />
    </template>
    <p v-if="securityFailure" class="admin-failed" role="alert">{{ securityFailure }}</p>
    <AdminSecurity v-if="security" :overview="security" />
  </section>
</template>
