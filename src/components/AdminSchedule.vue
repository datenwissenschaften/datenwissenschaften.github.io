<script setup lang="ts">
import { failing, jobStatus, lastRun, timerStatus, type System } from '../admin/inventory'
import AdminFold from './AdminFold.vue'

defineProps<{ system: System; timeZone: string }>()
</script>

<template>
  <AdminFold title="Timers" :count="system.timers.length" :failed="failing(system.timers, timerStatus).length">
    <div class="admin-table">
      <table>
        <thead>
          <tr><th>Timer</th><th>Last run</th><th>Result</th></tr>
        </thead>
        <tbody>
          <tr v-for="timer in system.timers" :key="timer.name">
            <td>{{ timer.name }}</td>
            <td>{{ lastRun(timer.last_run, timeZone) }}</td>
            <td :class="`admin-${timerStatus(timer)}`">{{ timer.last_run === null ? 'not run yet' : timer.result }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </AdminFold>

  <AdminFold title="Jobs" :count="system.jobs.length" :failed="failing(system.jobs, jobStatus).length">
    <div class="admin-table">
      <table>
        <thead>
          <tr><th>Job</th><th>Schedule</th><th>Last run</th><th>Result</th></tr>
        </thead>
        <tbody>
          <tr v-for="(job, index) in system.jobs" :key="`${index}-${job.name}`">
            <td>{{ job.name }}</td>
            <td><code>{{ job.schedule }}</code></td>
            <td>{{ job.last_run === null ? 'no log' : lastRun(job.last_run, timeZone) }}</td>
            <td :class="`admin-${jobStatus(job)}`">{{ jobStatus(job) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </AdminFold>
</template>
