import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Facts } from './dashboard'
import { fetchInventory, type Inventory } from './inventory'

const REFRESH_MS = 60_000

/** The inventory for every admin page, refreshed every minute. */
export function useAdmin() {
  const inventory = ref<Inventory | null>(null)
  const failures = ref<string[]>([])
  const timeZone = ref('UTC')
  const now = ref(new Date())
  let timer: number | undefined

  async function load() {
    try {
      inventory.value = await fetchInventory()
      failures.value = []
    } catch (error) {
      failures.value = [error instanceof Error ? error.message : String(error)]
    }
    now.value = new Date()
  }

  onMounted(() => {
    timeZone.value = Intl.DateTimeFormat().resolvedOptions().timeZone
    void load()
    timer = window.setInterval(load, REFRESH_MS)
  })
  onBeforeUnmount(() => window.clearInterval(timer))

  const facts = computed<Facts | null>(() =>
    inventory.value
      ? { inventory: inventory.value, timeZone: timeZone.value, now: now.value }
      : null,
  )
  return { facts, failures }
}
