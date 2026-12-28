<script setup lang="ts">
import { computed } from 'vue'
import AdminFrame from '../components/ops/AdminFrame.vue'
import OpsSection from '../components/ops/OpsSection.vue'
import OpsTable from '../components/ops/OpsTable.vue'
import { companyNumbers, companySummary, pageIssues } from '../admin/dashboard'
import type { External } from '../admin/inventory'
import type { Column } from '../admin/ops'
import { useAdmin } from '../admin/useAdmin'

const { facts, failures } = useAdmin()
const external = computed(() => facts.value?.inventory.external ?? [])
const columns: Column<External>[] = [
  { key: 'status', label: 'Status' },
  { key: 'name', label: 'Service', nowrap: true },
  { key: 'role', label: 'Role', nowrap: true, priority: 3 },
  { key: 'detail', label: 'Detail', priority: 2 },
]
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
    <OpsSection id="external" title="Outside services">
      <OpsTable caption="Outside services" :columns="columns" :rows="external" :row-key="(row) => row.name" />
    </OpsSection>
  </AdminFrame>
</template>
