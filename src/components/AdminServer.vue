<script setup lang="ts">
import { computed } from 'vue'
import {
  failing,
  metricsLine,
  serverName,
  serverStatus,
  serviceState,
  serviceStatus,
  size,
  systemFailures,
  systemStatus,
  unitState,
  unitStatus,
  uptimeSummary,
  type Server,
} from '../admin/inventory'
import AdminFold from './AdminFold.vue'
import AdminSchedule from './AdminSchedule.vue'

const props = defineProps<{ server: Server; timeZone: string }>()

const failures = computed(() => (props.server.system === null ? 0 : systemFailures(props.server.system, props.server.apps).length))
const systemNote = computed(() => systemStatus(props.server.system, props.timeZone))
</script>

<template>
  <article class="admin-server">
    <header>
      <h3>{{ serverName(server.host) }}</h3>
      <p class="admin-unknown">{{ server.role }}</p>
      <p :class="server.online ? 'admin-ok' : 'admin-failed'">{{ serverStatus(server, timeZone) }}</p>
      <p v-if="failures" class="admin-failed">{{ failures }} failing</p>
    </header>
    <p v-if="server.online && server.metrics">{{ metricsLine(server.metrics) }}</p>
    <p v-if="server.uptime" :class="server.uptime.down ? 'admin-failed' : 'admin-ok'">
      {{ uptimeSummary(server.uptime) }}
    </p>
    <p v-if="systemNote" :class="server.system ? 'admin-failed' : 'admin-unknown'">{{ systemNote }}</p>

    <template v-if="server.system">
      <AdminFold
        title="Databases"
        :count="server.system.services.length"
        :failed="failing(server.system.services, (service) => serviceStatus(service, server.apps)).length"
      >
        <div class="admin-table">
          <table>
            <thead>
              <tr><th>Database</th><th>Plugin</th><th>Status</th><th>Data</th><th>Linked apps</th></tr>
            </thead>
            <tbody>
              <tr v-for="service in server.system.services" :key="`${service.plugin}/${service.name}`">
                <td>{{ service.name }}</td>
                <td>{{ service.plugin }}</td>
                <td :class="`admin-${serviceStatus(service, server.apps)}`">{{ serviceState(service, server.apps) }}</td>
                <td>{{ size(service.data_bytes) }}</td>
                <td>{{ service.links.join(', ') || 'none' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </AdminFold>

      <AdminFold title="Services" :count="server.system.units.length" :failed="failing(server.system.units, unitStatus).length">
        <ul class="admin-units">
          <li v-for="unit in server.system.units" :key="unit.name" :class="`admin-${unitStatus(unit)}`">
            {{ unit.name }} · {{ unitState(unit) }}
          </li>
        </ul>
      </AdminFold>

      <AdminSchedule :system="server.system" :time-zone="timeZone" />
    </template>
  </article>
</template>
