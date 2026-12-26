<script setup lang="ts">
import { computed } from 'vue'
import AdminFrame from '../components/ops/AdminFrame.vue'
import OpsDot from '../components/ops/OpsDot.vue'
import { issues, overviewNumbers, overviewSummary, pageIssues, type Page } from '../admin/dashboard'
import { ADMIN_PATH } from '../admin/inventory'
import { useAdmin } from '../admin/useAdmin'

const { facts, failures } = useAdmin()
const PAGES: { page: Page; label: string; about: string }[] = [
  { page: 'company', label: 'Company', about: 'Security evidence, business totals, company tools, deadlines' },
  { page: 'projects', label: 'Projects', about: 'Apps by project, uptime, links' },
  { page: 'servers', label: 'Servers', about: 'Hosts, updates, jobs, checks, network' },
]
const pages = computed(() =>
  PAGES.map((item) => ({ ...item, issues: facts.value ? pageIssues(facts.value, item.page).length : 0 })),
)
</script>

<template>
  <AdminFrame
    title="Admin"
    page="overview"
    :loaded="facts !== null"
    :failures="failures"
    :summary="facts ? overviewSummary(facts) : ''"
    :attention="facts ? issues(facts) : []"
    :numbers="facts ? overviewNumbers(facts) : []"
    :time-zone="facts?.timeZone ?? 'UTC'"
  >
    <section class="ops-section" aria-labelledby="pages-title">
      <h2 id="pages-title">Pages</h2>
      <ul class="ops-pages">
        <li v-for="item in pages" :key="item.page">
          <OpsDot :status="item.issues ? 'failed' : 'ok'" />
          <a :href="`${ADMIN_PATH}/${item.page}`">{{ item.label }}</a>
          <span class="ops-muted">{{ item.about }}</span>
          <span class="ops-num">{{ item.issues ? `${item.issues} ${item.issues === 1 ? 'issue' : 'issues'}` : 'OK' }}</span>
        </li>
      </ul>
    </section>
  </AdminFrame>
</template>
