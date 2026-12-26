<script setup lang="ts" generic="T extends object">
import { computed, ref } from 'vue'
import OpsDot from './OpsDot.vue'
import type { Status } from '../../admin/inventory'
import { chooseSort, sortRows, visibleColumns, type Column, type Sort } from '../../admin/ops'

const props = withDefaults(
  defineProps<{
    caption: string
    columns: Column<T>[]
    rows: T[]
    rowKey: (row: T) => string
    initialSort?: Sort
  }>(),
  { initialSort: () => ({ key: 'status', direction: 'asc' }) },
)

const sort = ref<Sort>(props.initialSort)
const sorted = computed(() => sortRows(props.rows, sort.value))
const shownColumns = computed(() => visibleColumns(props.columns, props.rows))

const cell = (row: T, key: string) => (row as Record<string, unknown>)[key]
const text = (row: T, column: Column<T>) => {
  if (column.format) return column.format(row)
  const value = cell(row, column.key)
  return value === null || value === undefined || value === '' ? '–' : String(value)
}
const tooltip = (row: T, column: Column<T>) => column.hint?.(row) ?? (column.nowrap ? text(row, column) : undefined)
const ariaSort = (key: string) =>
  sort.value.key === key ? (sort.value.direction === 'asc' ? 'ascending' : 'descending') : 'none'
const classes = (column: Column<T>) => [
  `ops-p${column.priority ?? 1}`,
  column.width ? `ops-w-${column.width}` : column.numeric ? 'ops-w-num' : '',
  { 'ops-num': column.numeric, 'ops-nowrap': column.nowrap, 'ops-status': column.key === 'status' },
]
const choose = (column: Column<T>) => {
  sort.value = chooseSort(sort.value, column.key, column.numeric === true)
}
</script>

<template>
  <div class="ops-table">
    <table>
      <caption class="ops-sr">{{ caption }}</caption>
      <thead>
        <tr>
          <th
            v-for="column in shownColumns"
            :key="column.key"
            scope="col"
            :aria-sort="ariaSort(column.key)"
            :class="classes(column)"
            :title="column.nowrap ? column.label : undefined"
          >
            <button type="button" @click="choose(column)">
              <span :class="{ 'ops-sr': column.key === 'status' }">{{ column.label }}</span>
              <span class="ops-arrow" aria-hidden="true">{{
                sort.key === column.key && column.key !== 'status' ? (sort.direction === 'asc' ? '↑' : '↓') : ''
              }}</span>
            </button>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in sorted" :key="rowKey(row)" :class="{ 'ops-problem': cell(row, 'status') === 'failed', 'ops-off': cell(row, 'status') === 'off' }">
          <td v-for="column in shownColumns" :key="column.key" :class="classes(column)" :title="tooltip(row, column)">
            <slot :name="`cell-${column.key}`" :row="row">
              <OpsDot v-if="column.key === 'status'" :status="cell(row, 'status') as Status" />
              <template v-else>{{ text(row, column) }}</template>
            </slot>
          </td>
        </tr>
        <tr v-if="!rows.length">
          <td :colspan="shownColumns.length" class="ops-empty">None</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
