<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { fetchInventory, memory, serverName, serverStatus, type Server } from '../admin/inventory'

const REFRESH_MS = 60_000

useHead({
  title: 'Servers | Dr. Franke Datenwissenschaften',
  htmlAttrs: { lang: 'en' },
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const servers = ref<Server[] | null>(null)
const failure = ref<string | null>(null)
const timeZone = ref('UTC')
let refresh: number | undefined

async function load() {
  try {
    servers.value = await fetchInventory()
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
    <p v-if="failure" class="admin-failure" role="alert">{{ failure }}</p>
    <p v-else-if="servers === null" class="admin-note">Loading…</p>
    <div v-if="servers" class="admin-servers">
      <article v-for="server in servers" :key="server.host" class="admin-server">
        <header>
          <h2>{{ serverName(server.host) }}</h2>
          <p class="admin-note">{{ server.role }}</p>
          <p :class="server.online ? 'admin-online' : 'admin-off'">{{ serverStatus(server, timeZone) }}</p>
        </header>
        <div v-if="server.apps.length" class="admin-apps">
          <table>
            <thead>
              <tr><th>App</th><th>Status</th><th>CPU</th><th>Memory</th><th>Domains</th></tr>
            </thead>
            <tbody>
              <tr v-for="app in server.apps" :key="app.name">
                <td>{{ app.name }}</td>
                <td :class="app.running ? 'admin-online' : 'admin-off'">
                  {{ app.running ? 'running' : 'stopped' }} · {{ app.processes }}
                </td>
                <td>{{ app.cpu_percent.toFixed(1) }} %</td>
                <td>{{ memory(app.memory_bytes) }}</td>
                <td>{{ app.domains.join(', ') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>
    </div>
  </section>
</template>
