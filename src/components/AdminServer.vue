<script setup lang="ts">
import { computed } from 'vue'
import {
  problems,
  serverName,
  serverStatus,
  size,
  systemStatus,
  unitStatus,
  uptimeSummary,
  type Server,
} from '../admin/inventory'
import AdminDomains from './AdminDomains.vue'
import AdminSchedule from './AdminSchedule.vue'

const props = defineProps<{ server: Server; timeZone: string }>()

const failing = computed(() => problems(props.server))
const systemNote = computed(() => systemStatus(props.server.system, props.timeZone))
</script>

<template>
  <article class="admin-server">
    <header>
      <h2>{{ serverName(server.host) }}</h2>
      <p class="admin-unknown">{{ server.role }}</p>
      <p :class="server.online ? 'admin-ok' : 'admin-failed'">{{ serverStatus(server, timeZone) }}</p>
      <p v-if="failing" class="admin-failed">{{ failing }} failing</p>
      <p v-if="server.uptime" :class="server.uptime.down ? 'admin-failed' : 'admin-ok'">
        {{ uptimeSummary(server.uptime) }}
      </p>
    </header>
    <p v-if="systemNote" :class="server.system ? 'admin-failed' : 'admin-unknown'">{{ systemNote }}</p>

    <h3>Apps</h3>
    <div v-if="server.apps.length" class="admin-table">
      <table>
        <thead>
          <tr><th>App</th><th>Status</th><th>CPU</th><th>Memory</th><th>Domains</th></tr>
        </thead>
        <tbody>
          <tr v-for="app in server.apps" :key="app.name">
            <td>{{ app.name }}</td>
            <td :class="app.running ? 'admin-ok' : 'admin-failed'">
              {{ app.running ? 'running' : 'stopped' }} · {{ app.processes }}
            </td>
            <td>{{ app.cpu_percent.toFixed(1) }} %</td>
            <td>{{ size(app.memory_bytes) }}</td>
            <td><AdminDomains :server="server" :domains="app.domains" /></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="admin-unknown">None reported</p>

    <template v-if="server.system">
      <h3>Databases</h3>
      <div v-if="server.system.services.length" class="admin-table">
        <table>
          <thead>
            <tr><th>Database</th><th>Plugin</th><th>Status</th><th>Data</th><th>Linked apps</th></tr>
          </thead>
          <tbody>
            <tr v-for="service in server.system.services" :key="`${service.plugin}/${service.name}`">
              <td>{{ service.name }}</td>
              <td>{{ service.plugin }}</td>
              <td :class="service.running ? 'admin-ok' : 'admin-failed'">{{ service.running ? 'running' : 'stopped' }}</td>
              <td>{{ size(service.data_bytes) }}</td>
              <td>{{ service.links.join(', ') || 'none' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="admin-unknown">None</p>

      <h3>Services</h3>
      <ul class="admin-units">
        <li v-for="unit in server.system.units" :key="unit.name" :class="`admin-${unitStatus(unit)}`">
          {{ unit.name }} · {{ unit.state }}
        </li>
      </ul>

      <AdminSchedule :system="server.system" :time-zone="timeZone" />
    </template>
  </article>
</template>
