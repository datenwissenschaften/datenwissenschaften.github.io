<script setup lang="ts">
import { computed } from 'vue'
import AdminFrame from '../components/ops/AdminFrame.vue'
import OpsDot from '../components/ops/OpsDot.vue'
import OpsSection from '../components/ops/OpsSection.vue'
import OpsSlot from '../components/ops/OpsSlot.vue'
import OpsTable from '../components/ops/OpsTable.vue'
import { pageIssues, projectNumbers, projectRows, projectsSummary, type AppRow } from '../admin/dashboard'
import { bytes, UPTIME_TARGET } from '../admin/format'
import type { Column } from '../admin/ops'
import { useAdmin } from '../admin/useAdmin'

const { facts, failures } = useAdmin()
const projects = computed(() => (facts.value ? projectRows(facts.value) : []))

const columns: Column<AppRow>[] = [
  { key: 'status', label: 'Status' },
  { key: 'app', label: 'App', nowrap: true, format: (row) => (row.processes > 1 ? `${row.app} ×${row.processes}` : row.app) },
  { key: 'hosts', label: 'Host', width: 'short', nowrap: true, priority: 2 },
  { key: 'cpu', label: 'CPU', numeric: true, format: (row) => row.cpuText, hint: (row) => row.cpuNote },
  { key: 'memory', label: 'RAM', numeric: true, format: (row) => (row.memory ? bytes(row.memory) : '–') },
  { key: 'uptime', label: '30 days', numeric: true, format: (row) => (row.uptime === null ? '–' : `${row.uptime.toFixed(1)} %`) },
  { key: 'uptimeDay', label: 'Today', numeric: true, priority: 3, format: (row) => (row.uptimeDay !== null && row.uptimeDay < UPTIME_TARGET ? `${row.uptimeDay.toFixed(1)} %` : '–') },
  { key: 'url', label: 'Address', nowrap: true, priority: 2, format: (row) => row.urls[0] ?? '–' },
  // shows only in a project with an app stopped on purpose
  { key: 'note', label: 'Note', nowrap: true, format: (row) => (row.status === 'off' ? 'Stopped on purpose' : '–') },
]

const line = (project: (typeof projects.value)[number]) => {
  const off = project.apps.filter((row) => row.status === 'off').length
  const active = project.apps.length - off
  const parts = active ? [`${active - project.stopped.length} of ${active} running`] : []
  if (project.stopped.length) parts.push(`${project.stopped.join(', ')} stopped`)
  if (off) parts.push(`${off} stopped on purpose`)
  if (project.uptime !== null) parts.push(`${project.uptime.toFixed(1)} % worst 30 days`)
  return parts.join(' · ')
}
</script>

<template>
  <AdminFrame
    title="Projects"
    page="projects"
    :loaded="facts !== null"
    :failures="failures"
    :summary="facts ? projectsSummary(facts) : ''"
    :attention="facts ? pageIssues(facts, 'projects') : []"
    :numbers="facts ? projectNumbers(facts) : []"
    :time-zone="facts?.timeZone ?? 'UTC'"
  >
    <OpsSection v-if="facts" id="apps" title="Projects and apps">
      <details v-for="project in projects" :key="project.project" class="ops-project" :open="project.status === 'failed'">
        <summary>
          <OpsDot :status="project.status" />
          <strong>{{ project.project }}</strong>
          <span class="ops-muted">{{ line(project) }}</span>
        </summary>
        <OpsTable :caption="`Apps of ${project.project}`" :columns="columns" :rows="project.apps" :row-key="(row) => row.key">
          <template #cell-url="{ row }">
            <a v-if="row.urls[0]" :href="`https://${row.urls[0]}`" rel="noopener">{{ row.urls[0] }}</a>
            <template v-else>–</template>
          </template>
        </OpsTable>
      </details>
      <OpsSlot label="Repositories, CI and releases" :reason="facts.overview.projects.github.error ?? 'none'" />
    </OpsSection>
  </AdminFrame>
</template>
