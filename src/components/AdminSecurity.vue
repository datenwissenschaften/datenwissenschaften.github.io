<script setup lang="ts">
import AdminFold from './AdminFold.vue'
import { countsLine, evidenceStatus, percent, severities, summaryHtml, type Overview } from '../admin/security'

defineProps<{ overview: Overview }>()
</script>

<template>
  <h2 class="admin-section">Security evidence</h2>
  <p class="admin-unknown">As of {{ overview.today }}. Stale means older than twice the expected interval.</p>
  <div class="admin-projects">
    <article v-for="item in overview.evidence" :key="item.category" class="admin-project">
      <header>
        <h3>{{ item.category }}</h3>
        <span :class="`admin-${evidenceStatus(item.status)}`">{{ item.status }}</span>
      </header>
      <p v-if="item.status === 'missing'" class="admin-unknown">No evidence yet</p>
      <template v-else>
        <p>{{ item.date }}<template v-if="item.counts && Object.keys(item.counts).length"> · {{ countsLine(item.counts) }}</template></p>
        <!-- eslint-disable-next-line vue/no-v-html -- markdown-it escapes all HTML in the summary -->
        <div class="admin-summary" v-html="summaryHtml(item.summary ?? '')" />
        <AdminFold v-if="item.history.length > 1" title="History" :count="item.history.length" :failed="0">
          <div class="admin-table">
            <table>
              <thead>
                <tr><th>Date</th><th v-for="name in severities(item.history)" :key="name">{{ name }}</th></tr>
              </thead>
              <tbody>
                <tr v-for="entry in item.history" :key="entry.date">
                  <td>{{ entry.date }}</td>
                  <td v-for="name in severities(item.history)" :key="name">{{ entry.counts[name] ?? 0 }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </AdminFold>
      </template>
    </article>
  </div>

  <h2 class="admin-section">Uptime and response</h2>
  <p v-if="overview.uptime.error" class="admin-unknown">{{ overview.uptime.error }}</p>
  <div v-else class="admin-table">
    <table>
      <thead>
        <tr><th>Monitor</th><th>Group</th><th>Now</th><th>24 h</th><th>Response</th></tr>
      </thead>
      <tbody>
        <tr v-for="row in overview.uptime.rows" :key="`${row.group}-${row.name}`">
          <td>{{ row.name }}</td>
          <td>{{ row.group }}</td>
          <td :class="row.up ? 'admin-ok' : 'admin-failed'">{{ row.up ? 'up' : 'down' }}</td>
          <td>{{ row.uptime.toFixed(2) }}%</td>
          <td>{{ row.ping === null ? '–' : `${row.ping} ms` }}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <h2 class="admin-section">Hosts</h2>
  <p v-if="overview.hosts.error" class="admin-unknown">{{ overview.hosts.error }}</p>
  <div v-else class="admin-table">
    <table>
      <thead>
        <tr><th>System</th><th>Status</th><th>CPU</th><th>Memory</th><th>Disk</th><th>Load</th><th>Up</th></tr>
      </thead>
      <tbody>
        <tr v-for="row in overview.hosts.rows" :key="row.name">
          <td>{{ row.name }}</td>
          <td :class="row.status === 'up' ? 'admin-ok' : 'admin-failed'">{{ row.status }}</td>
          <td>{{ percent(row.cpu) }}</td>
          <td>{{ percent(row.memory) }}</td>
          <td>{{ percent(row.disk) }}</td>
          <td>{{ row.load ?? '–' }}</td>
          <td>{{ Math.round(row.uptime_days) }} d</td>
        </tr>
      </tbody>
    </table>
  </div>

  <h2 class="admin-section">Security alerts</h2>
  <p class="admin-unknown">{{ overview.alerts.error ?? 'None' }}</p>

  <h2 class="admin-section">Log</h2>
  <p class="admin-unknown">Uploads, refused uploads and reads of the evidence service, newest first, kept 90 days.</p>
  <div class="admin-table">
    <table>
      <thead>
        <tr><th>Time (UTC)</th><th>Event</th><th>Detail</th><th>Client</th></tr>
      </thead>
      <tbody>
        <tr v-for="(event, index) in overview.events" :key="index">
          <td>{{ event.at }}</td>
          <td :class="event.kind.endsWith('refused') ? 'admin-failed' : ''">{{ event.kind }}</td>
          <td>{{ event.detail }}</td>
          <td>{{ event.client }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
