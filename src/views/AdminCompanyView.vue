<script setup lang="ts">
import { computed } from 'vue'
import AdminFrame from '../components/ops/AdminFrame.vue'
import OpsSection from '../components/ops/OpsSection.vue'
import OpsSlot from '../components/ops/OpsSlot.vue'
import OpsTable from '../components/ops/OpsTable.vue'
import { ageInDays, companyNumbers, companySummary, pageIssues, wazuhText } from '../admin/dashboard'
import { ago, localDate, localTime, ruleHosts, whole } from '../admin/format'
import type { Column } from '../admin/ops'
import { evidenceStatus, type Target, type WazuhRule } from '../admin/security'
import { useAdmin } from '../admin/useAdmin'

const { facts, failures } = useAdmin()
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
const tz = () => facts.value?.timeZone ?? 'UTC'
const now = () => facts.value?.now ?? new Date()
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
const targetColumns: Column<Target>[] = [
  { key: 'target', label: 'Image or host', nowrap: true, hint: (row) => `${row.target} · ${row.category}` },
  { key: 'critical', label: 'Critical', numeric: true, format: (row) => whole(row.critical) },
  { key: 'high', label: 'High', numeric: true, format: (row) => whole(row.high) },
  // a scan date, not a moment: shown as the day it names
  { key: 'scanned', label: 'Last scan', width: 'time', nowrap: true, format: (row) => localDate(row.scanned, 'UTC') },
]
const toolColumns: Column<{ key: string; status: string; name: string; url: string; code: number | null; ms: number }>[] = [
  { key: 'status', label: 'Status' },
  { key: 'name', label: 'Tool', nowrap: true },
  { key: 'code', label: 'Answer', numeric: true, format: (row) => (row.code === null ? 'none' : String(row.code)) },
  { key: 'ms', label: 'Response', numeric: true, format: (row) => `${row.ms} ms` },
]
const tools = computed(() =>
  (facts.value?.overview.company.tools.rows ?? []).map((row) => ({ ...row, key: row.name, status: row.up ? 'ok' : 'failed' })),
)
const external = computed(() =>
  (facts.value?.inventory.external ?? []).map((row) => ({ key: row.name, status: row.status, name: row.name, role: row.role, detail: row.detail })),
)
const externalColumns: Column<(typeof external.value)[number]>[] = [
  { key: 'status', label: 'Status' },
  { key: 'name', label: 'Service', nowrap: true },
  { key: 'role', label: 'Role', nowrap: true, priority: 3 },
  { key: 'detail', label: 'Detail', priority: 2 },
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
const events = computed(() => (facts.value?.overview.events ?? []).map((event, index) => ({ ...event, key: `${index}`, status: event.kind.endsWith('refused') ? 'failed' : 'ok' })))
const eventColumns: Column<(typeof events.value)[number]>[] = [
  { key: 'status', label: 'Status' },
  { key: 'at', label: 'Time', width: 'time', nowrap: true, format: (row) => localTime(row.at, tz()) },
  { key: 'kind', label: 'Event', width: 'time', nowrap: true, format: (row) => row.kind.charAt(0).toUpperCase() + row.kind.slice(1) },
  { key: 'detail', label: 'Detail', nowrap: true, priority: 3 },
  { key: 'client', label: 'Client', width: 'short', nowrap: true, priority: 3 },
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
const business = computed(() => facts.value?.overview.company.business)
const euros = (value: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value)
</script>

<template>
  <AdminFrame
    title="Company"
    page="company"
    :loaded="facts !== null"
    :failures="failures"
    :summary="facts ? companySummary(facts) : ''"
    :attention="facts ? pageIssues(facts, 'company') : []"
    :numbers="facts ? companyNumbers(facts) : []"
    :time-zone="facts?.timeZone ?? 'UTC'"
  >
    <template v-if="facts">
      <OpsSection id="evidence" title="Security evidence" :as-of="localTime(facts.now.toISOString(), facts.timeZone)">
        <OpsTable caption="Latest evidence per category" :columns="evidenceColumns" :rows="evidence" :row-key="(row) => row.key" />
        <h3>Most affected</h3>
        <OpsSlot v-if="targets?.error" label="Images and hosts" :reason="targets.error" />
        <OpsTable
          v-else
          caption="Most affected images and hosts, worst first"
          :columns="targetColumns"
          :rows="targets?.rows ?? []"
          :row-key="(row) => `${row.category}-${row.target}`"
          :initial-sort="{ key: 'critical', direction: 'desc' }"
        />
        <details class="ops-more">
          <summary>History</summary>
          <OpsTable
            caption="Evidence history"
            :columns="historyColumns"
            :rows="history"
            :row-key="(row) => row.key"
            :initial-sort="{ key: 'date', direction: 'desc' }"
          />
        </details>
        <OpsSlot label="Open ISMS tasks" :reason="facts.overview.company.isms.error ?? 'none'" />
      </OpsSection>

      <OpsSection id="wazuh" title="Wazuh alerts" :as-of="wazuh?.received_at ? localTime(wazuh.received_at, facts.timeZone) : undefined">
        <OpsSlot v-if="wazuh?.error" label="Alerts of the last 24 hours" :reason="wazuh.error" />
        <template v-else-if="wazuh">
          <p>{{ wazuhText(wazuh) }}</p>
          <OpsTable caption="Top rules, last 24 hours, level 7 and above" :columns="ruleColumns" :rows="wazuh.rows" :row-key="(row) => row.id" :initial-sort="{ key: 'count', direction: 'desc' }" />
        </template>
        <h3>Agents</h3>
        <OpsSlot v-if="wazuh?.agents.error" label="Agents" :reason="wazuh.agents.error" />
        <OpsTable v-else caption="Wazuh agents" :columns="agentColumns" :rows="agents" :row-key="(row) => row.key" />
      </OpsSection>

      <OpsSection id="business" title="Business">
        <OpsSlot v-if="business?.error" label="Hours and revenue" :reason="business.error" />
        <dl v-else-if="business?.rows[0]" class="ops-numbers ops-figures">
          <div><dt>Hours this month</dt><dd>{{ business.rows[0].month.hours }}</dd></div>
          <div><dt>Revenue this month</dt><dd>{{ euros(business.rows[0].month.euros) }}</dd></div>
          <div><dt>Hours this year</dt><dd>{{ business.rows[0].year.hours }}</dd></div>
          <div><dt>Revenue this year</dt><dd>{{ euros(business.rows[0].year.euros) }}</dd></div>
        </dl>
        <OpsSlot label="Open invoices" reason="not tracked in the time tracker" />
        <OpsSlot label="Bookings" :reason="facts.overview.company.bookings.error ?? 'none'" />
      </OpsSection>

      <OpsSection id="tools" title="Company tools" :as-of="ago(facts.now.toISOString(), now())">
        <OpsTable caption="Company tools" :columns="toolColumns" :rows="tools" :row-key="(row) => row.key">
          <template #cell-name="{ row }">
            <a :href="row.url" rel="noopener">{{ row.name }}</a>
          </template>
        </OpsTable>
        <h3>Outside services</h3>
        <OpsTable caption="Outside services" :columns="externalColumns" :rows="external" :row-key="(row) => row.key" />
      </OpsSection>

      <OpsSection id="calendar" title="Compliance calendar">
        <OpsTable
          caption="Deadlines, soonest first"
          :columns="calendarColumns"
          :rows="calendar"
          :row-key="(row) => row.key"
          :initial-sort="{ key: 'days', direction: 'asc' }"
        />
      </OpsSection>

      <OpsSection id="log" title="Evidence log">
        <OpsTable caption="Uploads and reads, newest first" :columns="eventColumns" :rows="events" :row-key="(row) => row.key" :initial-sort="{ key: 'at', direction: 'desc' }" />
      </OpsSection>
    </template>
  </AdminFrame>
</template>
