<script setup lang="ts">
import { computed } from 'vue'
import AdminFrame from '../components/ops/AdminFrame.vue'
import OpsSection from '../components/ops/OpsSection.vue'
import OpsSlot from '../components/ops/OpsSlot.vue'
import OpsTable from '../components/ops/OpsTable.vue'
import { ageInDays, checkRows, jobRows, pageIssues, serverNumbers, serversSummary, wazuhText, type CheckRow, type JobRow } from '../admin/dashboard'
import { ago, bytes, duration, localDate, localTime, minutesSince, percent, ruleHosts, UPTIME_TARGET, whole } from '../admin/format'
import type { Column } from '../admin/ops'
import { evidenceStatus, fixSplit, type Target, type WazuhRule } from '../admin/security'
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

// Server-wide security: every scan, every Wazuh agent, certificates and domains (the Company page shows ISO scope C only)
const SEVERITIES = ['critical', 'high', 'medium', 'low'] as const
interface EvidenceRow {
  key: string
  status: 'ok' | 'failed' | 'unknown'
  category: string
  state: string
  uploaded: string | null
  age: number | null
  critical: number | null
  high: number | null
  medium: number | null
  low: number | null
}

const count = (counts: Record<string, number> | undefined, name: string) => counts?.[name] ?? null
const evidence = computed<EvidenceRow[]>(() =>
  (facts.value?.overview.evidence ?? []).map((item) => ({
    key: item.category,
    status: evidenceStatus(item.status),
    category: item.category,
    state: item.status,
    uploaded: item.received_at ?? null,
    age: facts.value ? ageInDays(item, facts.value.overview.today) : null,
    ...Object.fromEntries(SEVERITIES.map((name) => [name, count(item.counts, name)])),
  })) as EvidenceRow[],
)
const history = computed(() =>
  (facts.value?.overview.evidence ?? []).flatMap((item) =>
    item.history.map((entry) => ({
      key: `${item.category}-${entry.date}`,
      category: item.category,
      date: entry.date,
      ...Object.fromEntries(SEVERITIES.map((name) => [name, count(entry.counts, name)])),
    })),
  ),
)

const severityColumns = SEVERITIES.map((name) => ({ key: name, label: name.charAt(0).toUpperCase() + name.slice(1), numeric: true, priority: name === 'low' ? 3 : name === 'medium' ? 2 : 1 }) as const)

const evidenceColumns: Column<EvidenceRow>[] = [
  { key: 'status', label: 'Status' },
  { key: 'category', label: 'Category', nowrap: true },
  { key: 'state', label: 'State', width: 'short', priority: 3 },
  { key: 'uploaded', label: 'Last upload', width: 'time', nowrap: true, priority: 2, format: (row) => (row.uploaded ? localTime(row.uploaded, tz()) : '–') },
  { key: 'age', label: 'Age', numeric: true, format: (row) => (row.age === null ? '–' : `${row.age} d`) },
  ...severityColumns,
]
const historyColumns: Column<(typeof history.value)[number]>[] = [
  { key: 'category', label: 'Category', nowrap: true },
  { key: 'date', label: 'Date', width: 'time', nowrap: true },
  ...severityColumns,
]
const targets = computed(() => facts.value?.overview.company.targets)
type TargetRow = Target & { with_fix: number | null; without_fix: number | null }
const targetRows = computed<TargetRow[]>(() =>
  (targets.value?.rows ?? []).map((row) => {
    const split = fixSplit([row])
    return { ...row, with_fix: split?.withFix ?? null, without_fix: split?.withoutFix ?? null }
  }),
)
// critical and high together; "–" (read out as "unknown") when the scan does not say, and hidden while no row does
const fixCell = (count: number | null) => (count === null ? '–' : whole(count))
const fixHint = (row: TargetRow) =>
  row.with_fix === null ? 'This scan does not say which findings have a fix' : 'Critical and high findings'
const targetColumns: Column<TargetRow>[] = [
  { key: 'target', label: 'Image or host', nowrap: true, hint: (row) => `${row.target} · ${row.category}` },
  { key: 'critical', label: 'Critical', numeric: true, format: (row) => whole(row.critical) },
  { key: 'high', label: 'High', numeric: true, format: (row) => whole(row.high) },
  { key: 'with_fix', label: 'With fix', numeric: true, format: (row) => fixCell(row.with_fix), hint: fixHint },
  { key: 'without_fix', label: 'No fix yet', numeric: true, format: (row) => fixCell(row.without_fix), hint: fixHint },
  // a scan date, not a moment: shown as the day it names
  { key: 'scanned', label: 'Last scan', width: 'time', nowrap: true, format: (row) => localDate(row.scanned, 'UTC') },
]

const calendar = computed(() =>
  (facts.value?.overview.company.calendar.rows ?? []).map((row, index) => ({ ...row, key: `${index}-${row.subject}-${row.kind}` })),
)
const calendarColumns: Column<(typeof calendar.value)[number]>[] = [
  { key: 'status', label: 'Status' },
  { key: 'date', label: 'Date', width: 'time', nowrap: true, format: (row) => (row.date ? localDate(row.date, tz()) : '–') },
  { key: 'days', label: 'Days left', numeric: true },
  { key: 'kind', label: 'What', width: 'short', nowrap: true, priority: 3, format: (row) => (row.kind === 'security.txt' ? 'security.txt' : row.kind.charAt(0).toUpperCase() + row.kind.slice(1)) },
  { key: 'subject', label: 'Subject', nowrap: true },
  { key: 'note', label: 'Note', priority: 2 },
]

const wazuh = computed(() => facts.value?.overview.company.wazuh)
const ruleColumns: Column<WazuhRule>[] = [
  { key: 'level', label: 'Level', numeric: true },
  { key: 'id', label: 'Rule', width: 'short', nowrap: true },
  { key: 'description', label: 'Description', nowrap: true },
  { key: 'count', label: 'Alerts', numeric: true, format: (row) => whole(row.count) },
  { key: 'agents', label: 'Hosts', nowrap: true, priority: 2, format: (row) => ruleHosts(row.agents) },
]
const agents = computed(() =>
  (wazuh.value?.agents.rows ?? []).map((row) => ({ ...row, key: row.name, status: row.status === 'active' ? 'ok' : 'failed', state: row.status.replace('_', ' ') })),
)
const agentColumns: Column<(typeof agents.value)[number]>[] = [
  { key: 'status', label: 'Status' },
  { key: 'name', label: 'Agent', nowrap: true },
  { key: 'state', label: 'State', width: 'short', nowrap: true },
]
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

      <OpsSection id="evidence" title="Security evidence">
        <OpsTable caption="Latest evidence per category" :columns="evidenceColumns" :rows="evidence" :row-key="(row) => row.key" />
        <h3>Most affected</h3>
        <OpsSlot v-if="targets?.error" label="Images and hosts" :reason="targets.error" />
        <OpsTable
          v-else
          caption="Most affected images and hosts, worst first"
          :columns="targetColumns"
          :rows="targetRows"
          :row-key="(row) => `${row.category}-${row.target}`"
          :initial-sort="{ key: 'critical', direction: 'desc' }"
        >
          <template v-for="key in ['with_fix', 'without_fix'] as const" #[`cell-${key}`]="{ row }" :key="key">
            <template v-if="row[key] === null"><span aria-hidden="true">–</span><span class="ops-sr">unknown</span></template>
            <template v-else>{{ whole(row[key]) }}</template>
          </template>
        </OpsTable>
        <details class="ops-more">
          <summary>History</summary>
          <OpsTable caption="Evidence history" :columns="historyColumns" :rows="history" :row-key="(row) => row.key" :initial-sort="{ key: 'date', direction: 'desc' }" />
        </details>
      </OpsSection>
      <OpsSection id="wazuh" title="Wazuh, all agents" :as-of="wazuh?.received_at ? localTime(wazuh.received_at, facts.timeZone) : null">
        <OpsSlot v-if="wazuh?.error" label="Alerts of the last 24 hours" :reason="wazuh.error" />
        <template v-else-if="wazuh">
          <p>{{ wazuhText(wazuh) }}</p>
          <OpsTable caption="Top rules, last 24 hours, level 7 and above" :columns="ruleColumns" :rows="wazuh.rows" :row-key="(row) => row.id" :initial-sort="{ key: 'count', direction: 'desc' }" />
        </template>
        <h3>Agents</h3>
        <OpsSlot v-if="wazuh?.agents.error" label="Agents" :reason="wazuh.agents.error" />
        <OpsTable v-else caption="Wazuh agents" :columns="agentColumns" :rows="agents" :row-key="(row) => row.key" />
      </OpsSection>
      <OpsSection id="calendar" title="Certificates and domains">
        <OpsTable caption="Deadlines, soonest first" :columns="calendarColumns" :rows="calendar" :row-key="(row) => row.key" :initial-sort="{ key: 'days', direction: 'asc' }" />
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
