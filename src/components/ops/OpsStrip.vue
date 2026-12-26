<script setup lang="ts">
import { computed } from 'vue'
import OpsDot from './OpsDot.vue'
import { overall, type Attention, type KeyNumber } from '../../admin/ops'

const props = defineProps<{ attention: Attention[]; numbers: KeyNumber[] }>()
const state = computed(() => overall(props.attention))
</script>

<template>
  <section class="ops-strip" aria-label="Status">
    <p class="ops-state" :data-status="state.status" role="status">
      <OpsDot :status="state.status" />
      <strong>{{ state.label }}</strong>
    </p>
    <dl class="ops-numbers">
      <div v-for="number in numbers" :key="number.label" :data-status="number.status ?? 'ok'">
        <dt>{{ number.label }}</dt>
        <dd>{{ number.value }}</dd>
      </div>
    </dl>
    <ul v-if="attention.length" class="ops-attention">
      <li v-for="(item, index) in attention" :key="index">
        <OpsDot :status="item.status ?? 'failed'" />
        <a v-if="item.href" :href="item.href">{{ item.text }}</a>
        <span v-else>{{ item.text }}</span>
      </li>
    </ul>
  </section>
</template>
