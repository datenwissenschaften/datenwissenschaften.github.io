<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { tabAfter, tabFromHash, type Tab } from '../../admin/ops'

const props = defineProps<{ tabs: Tab[]; label: string }>()
const active = ref(0)
const buttons = ref<HTMLButtonElement[]>([])
const ids = () => props.tabs.map((tab) => tab.id)

function select(index: number, focus = false) {
  active.value = index
  history.replaceState(history.state, '', `#${props.tabs[index].id}`)
  if (focus) void nextTick(() => buttons.value[index]?.focus())
}

function onKey(event: KeyboardEvent) {
  const next = tabAfter(active.value, event.key, props.tabs.length)
  if (next === active.value) return
  event.preventDefault()
  select(next, true)
}

const fromHash = () => {
  active.value = tabFromHash(location.hash, ids())
}

onMounted(() => {
  fromHash()
  window.addEventListener('hashchange', fromHash)
})
onBeforeUnmount(() => window.removeEventListener('hashchange', fromHash))
</script>

<template>
  <div class="ops-tabs">
    <div role="tablist" :aria-label="label" class="ops-tablist" @keydown="onKey">
      <button
        v-for="(tab, index) in tabs"
        :id="`tab-${tab.id}`"
        :key="tab.id"
        ref="buttons"
        type="button"
        role="tab"
        :aria-selected="index === active"
        :aria-controls="`panel-${tab.id}`"
        :tabindex="index === active ? 0 : -1"
        @click="select(index)"
      >
        {{ tab.label }}<span v-if="tab.count" class="ops-count">{{ tab.count }}</span>
      </button>
    </div>
    <section
      v-for="(tab, index) in tabs"
      v-show="index === active"
      :id="`panel-${tab.id}`"
      :key="tab.id"
      role="tabpanel"
      :aria-labelledby="`tab-${tab.id}`"
      tabindex="0"
      class="ops-panel"
    >
      <slot :name="tab.id" />
    </section>
  </div>
</template>
