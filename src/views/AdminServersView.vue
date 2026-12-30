<script setup lang="ts">
import { computed } from 'vue'
import AdminFrame from '../components/ops/AdminFrame.vue'
import OpsSection from '../components/ops/OpsSection.vue'
import OpsTable from '../components/ops/OpsTable.vue'
import { checkRows, hostRows, jobRows, pageIssues, serverNumbers, serversSummary, type CheckRow, type HostRow, type JobRow } from '../admin/dashboard'
import { ago, localTime, percent, UPTIME_TARGET } from '../admin/format'
import type { Column } from '../admin/ops'
import { useAdmin } from '../admin/useAdmin'

const { facts, failures } = useAdmin()
const tz = () => facts.value?.timeZone ?? 'UTC'
const now = () => facts.value?.now ?? new Date()
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const hosts = computed(() => (facts.value ? hostRows(facts.value) : []))
const hostColumns: Column<HostRow>[] = [
  { key: 'status', label: 'Status' },
  { key: 'host', label: 'Host', nowrap: true },
  { key: 'cpu', label: 'CPU', numeric: true, format: (row) => percent(row.cpu), hint: (row) => (row.cores ? `${row.cores} cores` : '') },
  { key: 'memory', label: 'RAM', numeric: true, format: (row) => percent(row.memory) },
  { key: 'disk', label: 'Disk', numeric: true, format: (row) => percent(row.disk) },
  { key: 'lastSeen', label: 'Last seen', width: 'time', nowrap: true, priority: 2, format: (row) => (row.lastSeen ? ago(row.lastSeen, now()) : '–') },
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
      <OpsSection id="hosts" title="Hosts">
        <OpsTable caption="Hosts" :columns="hostColumns" :rows="hosts" :row-key="(row) => row.key" />
      </OpsSection>

      <OpsSection id="jobs" title="Jobs">
        <OpsTable caption="Timers and scheduled jobs" :columns="jobColumns" :rows="jobs" :row-key="(row) => row.key" />
      </OpsSection>

      <OpsSection id="checks" title="Uptime checks">
        <OpsTable caption="Uptime checks" :columns="checkColumns" :rows="checks" :row-key="(row) => row.key" />
      </OpsSection>
    </template>
  </AdminFrame>
</template>
