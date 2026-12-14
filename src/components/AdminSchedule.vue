<script setup lang="ts">
import { computed } from 'vue'
import { jobStatus, lastRun, timerStatus, type System } from '../admin/inventory'

const props = defineProps<{ system: System; timeZone: string }>()

const failedTimers = computed(() => props.system.timers.filter((timer) => timerStatus(timer) === 'failed').length)
const failedJobs = computed(() => props.system.jobs.filter((job) => jobStatus(job) === 'failed').length)
</script>

<template>
  <details class="admin-schedule" :open="failedTimers > 0">
    <summary>
      <h3>Timers · {{ system.timers.length }}</h3>
      <span v-if="failedTimers" class="admin-failed">{{ failedTimers }} failed</span>
    </summary>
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
  </details>

  <details class="admin-schedule" :open="failedJobs > 0">
    <summary>
      <h3>Jobs · {{ system.jobs.length }}</h3>
      <span v-if="failedJobs" class="admin-failed">{{ failedJobs }} failed</span>
    </summary>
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
  </details>
</template>
