<script setup lang="ts">
// The ISO 27001/27701 page: certification scope C only. Server-wide evidence, findings and Wazuh are on the Servers page.
import { computed } from 'vue'
import AdminFrame from '../components/ops/AdminFrame.vue'
import OpsSection from '../components/ops/OpsSection.vue'
import OpsSlot from '../components/ops/OpsSlot.vue'
import OpsTable from '../components/ops/OpsTable.vue'
import { ageInDays, companyNumbers, companySummary, pageIssues, wazuhText } from '../admin/dashboard'
import { ago, localDate, localTime, whole } from '../admin/format'
import type { Column } from '../admin/ops'
import { evidenceStatus, fixSplit, fixText, type IsoDevice, type WazuhRule } from '../admin/security'
import { useAdmin } from '../admin/useAdmin'

const { facts, failures } = useAdmin()

const tz = () => facts.value?.timeZone ?? 'UTC'
const now = () => facts.value?.now ?? new Date()
const iso = computed(() => facts.value?.overview.iso)

const evidence = computed(() =>
  (iso.value?.evidence ?? []).map((item) => ({
    key: item.category,
    status: evidenceStatus(item.status),
    category: item.category,
    state: item.status,
    uploaded: item.received_at ?? null,
    age: facts.value ? ageInDays(item, facts.value.overview.today) : null,
  })),
)
const evidenceColumns: Column<(typeof evidence.value)[number]>[] = [
  { key: 'status', label: 'Status' },
  { key: 'category', label: 'Category', nowrap: true },
  { key: 'state', label: 'State', width: 'short', priority: 3 },
  { key: 'uploaded', label: 'Last upload', width: 'time', nowrap: true, priority: 2, format: (row) => (row.uploaded ? localTime(row.uploaded, tz()) : '–') },
  { key: 'age', label: 'Age', numeric: true, format: (row) => (row.age === null ? '–' : `${row.age} d`) },
]
const deadlines = computed(() => (iso.value?.deadlines.rows ?? []).map((row) => ({ ...row, key: row.subject })))
const deadlineColumns: Column<(typeof deadlines.value)[number]>[] = [
  { key: 'status', label: 'Status' },
  { key: 'date', label: 'Due', width: 'time', nowrap: true, format: (row) => localDate(row.date, 'UTC') },
  { key: 'days', label: 'Days left', numeric: true },
  { key: 'subject', label: 'What', nowrap: true },
]
const devices = computed(() =>
  (iso.value?.devices.rows ?? []).map((row) => ({ ...row, key: row.device, state: row.status === 'active' ? 'ok' : row.status === 'not enrolled' ? 'unknown' : 'failed' })),
)
const deviceColumns: Column<IsoDevice & { key: string; state: string }>[] = [
  { key: 'state', label: 'Status' },
  { key: 'device', label: 'Device', nowrap: true, hint: (row) => `Wazuh agent ${row.agent}` },
  { key: 'status', label: 'Agent', width: 'short', nowrap: true, format: (row) => row.status.replace('_', ' ') },
  { key: 'alerts', label: 'Alerts', numeric: true, format: (row) => (row.alerts === null ? '–' : whole(row.alerts)) },
  { key: 'sca', label: 'SCA', numeric: true, format: (row) => (row.sca ? `${row.sca.score} %` : '–'), hint: (row) => (row.sca ? `${row.sca.name}: ${row.sca.pass} passed, ${row.sca.fail} failed` : '') },
]
const vault = computed(() => iso.value?.vaultwarden)
const imageFix = computed(() => {
  const rows = vault.value?.image.rows ?? []
  const split = fixSplit(rows.map((row) => ({ critical: row.counts.critical ?? 0, high: row.counts.high ?? 0, fixable: row.fixable })))
  return split ? `; ${fixText(split)}` : ''
})
const restore = computed(() => {
  const ok = vault.value?.backup?.counts?.restore_test_ok
  return ok === undefined ? '–' : ok ? 'Passed' : 'Failed'
})
const wazuh = computed(() => iso.value?.wazuh)
const ruleColumns: Column<WazuhRule>[] = [
  { key: 'level', label: 'Level', numeric: true },
  { key: 'id', label: 'Rule', width: 'short', nowrap: true },
  { key: 'description', label: 'Description', nowrap: true },
  { key: 'count', label: 'Alerts', numeric: true, format: (row) => whole(row.count) },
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
const events = computed(() => (facts.value?.overview.events ?? []).map((event, index) => ({ ...event, key: `${index}`, status: event.kind.endsWith('refused') ? 'failed' : 'ok' })))
const eventColumns: Column<(typeof events.value)[number]>[] = [
  { key: 'status', label: 'Status' },
  { key: 'at', label: 'Time', width: 'time', nowrap: true, format: (row) => localTime(row.at, tz()) },
  { key: 'kind', label: 'Event', width: 'time', nowrap: true, format: (row) => row.kind.charAt(0).toUpperCase() + row.kind.slice(1) },
  { key: 'detail', label: 'Detail', nowrap: true, priority: 3 },
  { key: 'client', label: 'Client', width: 'short', nowrap: true, priority: 3 },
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
    <template v-if="facts && iso">
      <OpsSection id="isms" title="ISMS" :as-of="localTime(facts.now.toISOString(), facts.timeZone)">
        <p>ISMS tooling (Wazuh, CISO Assistant): {{ iso.tooling.ok ? 'OK' : `not OK, ${iso.tooling.problems.join('; ')}` }}.</p>
        <OpsSlot v-if="iso.deadlines.error" label="ISMS deadlines" :reason="iso.deadlines.error" />
        <OpsTable v-else caption="ISMS deadlines, soonest first" :columns="deadlineColumns" :rows="deadlines" :row-key="(row) => row.key" :initial-sort="{ key: 'days', direction: 'asc' }" />
        <OpsTable caption="Evidence in scope" :columns="evidenceColumns" :rows="evidence" :row-key="(row) => row.key" />
        <OpsSlot label="Open ISMS tasks" :reason="facts.overview.company.isms.error ?? 'none'" />
      </OpsSection>

      <OpsSection id="devices" title="Devices">
        <OpsSlot v-if="iso.devices.error" label="Wazuh agents" :reason="iso.devices.error" />
        <OpsTable caption="Devices that handle client data" :columns="deviceColumns" :rows="devices" :row-key="(row) => row.key" />
        <OpsSlot label="Vulnerabilities, firewall, disk encryption" reason="not available: Wazuh keeps vulnerabilities in its unpublished indexer" />
      </OpsSection>

      <OpsSection id="vaultwarden" title="Vaultwarden">
        <dl v-if="vault" class="ops-numbers ops-figures">
          <div><dt>Uptime, 30 days</dt><dd>{{ vault.uptime ? `${vault.uptime.month_percent.toFixed(2)} %` : '–' }}</dd></div>
          <div><dt>Last backup</dt><dd>{{ vault.backup?.date ? localDate(vault.backup.date, 'UTC') : '–' }}</dd></div>
          <div><dt>Restore test</dt><dd>{{ restore }}</dd></div>
          <div><dt>Security updates on {{ vault.host?.host ?? 'its host' }}</dt><dd>{{ vault.host ? vault.host.security_updates : '–' }}</dd></div>
        </dl>
        <OpsSlot v-if="vault?.image.error" label="Image findings" :reason="vault.image.error" />
        <p v-else>Image findings: {{ whole(iso.findings.critical) }} critical, {{ whole(iso.findings.high) }} high{{ imageFix }}.</p>
      </OpsSection>

      <OpsSection id="wazuh" title="Wazuh alerts" :as-of="wazuh?.received_at ? localTime(wazuh.received_at, facts.timeZone) : undefined">
        <OpsSlot v-if="wazuh?.error" label="Alerts of the last 24 hours" :reason="wazuh.error" />
        <template v-else-if="wazuh">
          <p>{{ wazuhText(wazuh) }}</p>
          <OpsTable caption="Top rules on the devices, last 24 hours, level 7 and above" :columns="ruleColumns" :rows="wazuh.rows" :row-key="(row) => row.id" :initial-sort="{ key: 'count', direction: 'desc' }" />
        </template>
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

      <OpsSection id="log" title="Evidence log">
        <OpsTable caption="Uploads and reads, newest first" :columns="eventColumns" :rows="events" :row-key="(row) => row.key" :initial-sort="{ key: 'at', direction: 'desc' }" />
      </OpsSection>
    </template>
  </AdminFrame>
</template>
