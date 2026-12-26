<script setup lang="ts">
import { computed } from 'vue'
import AdminFrame from '../components/ops/AdminFrame.vue'
import OpsSection from '../components/ops/OpsSection.vue'
import OpsSlot from '../components/ops/OpsSlot.vue'
import OpsTable from '../components/ops/OpsTable.vue'
import { checkRows, jobRows, pageIssues, serverNumbers, serversSummary, type CheckRow, type JobRow } from '../admin/dashboard'
import { ago, bytes, duration, localTime, minutesSince, percent, UPTIME_TARGET } from '../admin/format'
import type { Column } from '../admin/ops'
import { useAdmin } from '../admin/useAdmin'

const { facts, failures } = useAdmin()
const tz = () => facts.value?.timeZone ?? 'UTC'
const now = () => facts.value?.now ?? new Date()
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const HOST_STALE_MINUTES = 15
const PEER_QUIET_MINUTES = 5

const hosts = computed(() =>
  (facts.value?.overview.hosts.rows ?? []).map((row) => ({ ...row, key: row.name, status: row.status === 'up' ? 'ok' : 'failed' })),
)
type HostRow = (typeof hosts.value)[number]
const hostColumns: Column<HostRow>[] = [
  { key: 'status', label: 'Status' },
  { key: 'name', label: 'Host', nowrap: true },
  { key: 'cpu', label: 'CPU', numeric: true, format: (row) => percent(row.cpu), hint: (row) => (row.cores ? `${row.cores} cores` : '') },
  { key: 'memory', label: 'RAM', numeric: true, format: (row) => percent(row.memory) },
  { key: 'disk', label: 'Disk', numeric: true, format: (row) => percent(row.disk) },
  { key: 'uptime_seconds', label: 'Up', numeric: true, priority: 2, format: (row) => (row.uptime_seconds === null ? '–' : duration(row.uptime_seconds)) },
  { key: 'agent_version', label: 'Agent', width: 'short', nowrap: true, priority: 3 },
  { key: 'last_seen', label: 'Last seen', width: 'time', nowrap: true, priority: 2, format: (row) => (row.last_seen ? ago(row.last_seen, now()) : '–') },
]

const updates = computed(() =>
  (facts.value?.overview.servers.mamori.rows ?? []).map((row) => ({
    ...row,
    key: row.host,
    status: row.reboot_required || row.security_updates ? 'failed' : row.pending_updates ? 'unknown' : 'ok',
  })),
)
const updateColumns: Column<(typeof updates.value)[number]>[] = [
  { key: 'status', label: 'Status' },
  { key: 'host', label: 'Host', nowrap: true },
  { key: 'pending_updates', label: 'Pending', numeric: true },
  { key: 'security_updates', label: 'Security', numeric: true },
  { key: 'reboot_required', label: 'Reboot', width: 'short', format: (row) => (row.reboot_required ? 'Needed' : 'No') },
  { key: 'last_boot', label: 'Last boot', width: 'time', nowrap: true, priority: 2, format: (row) => (row.last_boot ? localTime(row.last_boot, tz()) : '–') },
  { key: 'ufw', label: 'Firewall', width: 'short', priority: 3, format: (row) => capital(row.ufw) },
  { key: 'fail2ban', label: 'Fail2ban', width: 'short', priority: 3, format: (row) => capital(row.fail2ban) },
  { key: 'crowdsec', label: 'CrowdSec', width: 'short', priority: 3, format: (row) => capital(row.crowdsec) },
  { key: 'mamori_version', label: 'Mamori', width: 'short', priority: 3 },
]

const jobs = computed(() => (facts.value ? jobRows(facts.value) : []))
const jobColumns: Column<JobRow>[] = [
  { key: 'status', label: 'Status' },
  { key: 'host', label: 'Host', width: 'short', nowrap: true },
  { key: 'job', label: 'Job', nowrap: true, hint: (row) => row.raw },
  { key: 'lastRun', label: 'Last run', width: 'time', nowrap: true, format: (row) => (row.lastRun ? localTime(row.lastRun, tz()) : 'Never') },
  { key: 'result', label: 'Result', width: 'short', nowrap: true, priority: 2, format: (row) => capital(row.result) },
]

const checks = computed(() => (facts.value ? checkRows(facts.value) : []))
const checkColumns: Column<CheckRow>[] = [
  { key: 'status', label: 'Status' },
  { key: 'check', label: 'Check', nowrap: true },
  { key: 'host', label: 'Host', width: 'short', nowrap: true, priority: 3 },
  { key: 'uptime', label: '30 days', numeric: true, format: (row) => `${row.uptime.toFixed(1)} %` },
  { key: 'day', label: 'Today', numeric: true, priority: 2, format: (row) => (row.day < UPTIME_TARGET ? `${row.day.toFixed(1)} %` : '–') },
]

const peers = computed(() =>
  (facts.value?.overview.servers.wireguard.rows ?? []).map((row) => ({
    ...row,
    key: row.name,
    status: row.latest_handshake === null ? 'failed' : minutesSince(row.latest_handshake, now()) > PEER_QUIET_MINUTES ? 'unknown' : 'ok',
  })),
)
const peerColumns: Column<(typeof peers.value)[number]>[] = [
  { key: 'status', label: 'Status' },
  { key: 'name', label: 'Peer', nowrap: true },
  { key: 'latest_handshake', label: 'Last handshake', width: 'time', nowrap: true, format: (row) => (row.latest_handshake ? ago(row.latest_handshake, now()) : 'Never') },
  { key: 'received_bytes', label: 'Received', numeric: true, priority: 2, format: (row) => bytes(row.received_bytes) },
  { key: 'sent_bytes', label: 'Sent', numeric: true, priority: 2, format: (row) => bytes(row.sent_bytes) },
  { key: 'endpoint', label: 'Endpoint', nowrap: true, priority: 3 },
]

const hostReport = computed(() => facts.value?.overview.hosts.received_at ?? null)
const hostsStale = computed(() => hostReport.value !== null && minutesSince(hostReport.value, now()) > HOST_STALE_MINUTES)
const dns = computed(() => facts.value?.overview.servers.dns)
const thousands = (value: number) => new Intl.NumberFormat('en-GB').format(value)
</script>

<template>
  <AdminFrame
    title="Servers"
    page="servers"
    :loaded="facts !== null"
    :failures="failures"
    :summary="facts ? serversSummary(facts) : ''"
    :attention="facts ? pageIssues(facts, 'servers') : []"
    :numbers="facts ? serverNumbers(facts) : []"
    :time-zone="facts?.timeZone ?? 'UTC'"
  >
    <template v-if="facts">
      <OpsSection id="hosts" title="Hosts" :as-of="hostReport ? localTime(hostReport, facts.timeZone) : null" :stale="hostsStale">
        <OpsSlot v-if="facts.overview.hosts.error" label="Host statistics" :reason="facts.overview.hosts.error" />
        <OpsTable v-else caption="Hosts" :columns="hostColumns" :rows="hosts" :row-key="(row) => row.key" />
      </OpsSection>

      <OpsSection id="updates" title="Updates and protection">
        <OpsSlot v-if="facts.overview.servers.mamori.error" label="Mamori status" :reason="facts.overview.servers.mamori.error" />
        <OpsTable v-else caption="Updates and protection per host" :columns="updateColumns" :rows="updates" :row-key="(row) => row.key" />
      </OpsSection>

      <OpsSection id="jobs" title="Jobs">
        <OpsTable caption="Timers and scheduled jobs" :columns="jobColumns" :rows="jobs" :row-key="(row) => row.key" />
      </OpsSection>

      <OpsSection id="checks" title="Uptime checks">
        <OpsTable caption="Uptime checks" :columns="checkColumns" :rows="checks" :row-key="(row) => row.key" />
      </OpsSection>

      <OpsSection
        id="network"
        title="Network"
        :as-of="facts.overview.servers.wireguard.received_at ? localTime(facts.overview.servers.wireguard.received_at, facts.timeZone) : null"
      >
        <OpsSlot v-if="facts.overview.servers.wireguard.error" label="WireGuard" :reason="facts.overview.servers.wireguard.error" />
        <OpsTable v-else caption="WireGuard peers" :columns="peerColumns" :rows="peers" :row-key="(row) => row.key" />
        <OpsSlot v-if="dns?.error" label="DNS filter" :reason="dns.error" />
        <dl v-else-if="dns?.rows[0]" class="ops-numbers ops-figures">
          <div><dt>DNS queries today</dt><dd>{{ thousands(dns.rows[0].queries) }}</dd></div>
          <div><dt>Blocked</dt><dd>{{ thousands(dns.rows[0].blocked) }}</dd></div>
          <div><dt>Blocked share</dt><dd>{{ dns.rows[0].percent.toFixed(1) }} %</dd></div>
        </dl>
      </OpsSection>
    </template>
  </AdminFrame>
</template>
