import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Facts } from './dashboard'
import { fetchInventory, type Inventory } from './inventory'
import { fetchSecurity, type Overview } from './security'

const REFRESH_MS = 60_000

/** The inventory and the security overview for every admin page, refreshed every minute. */
export function useAdmin() {
  const inventory = ref<Inventory | null>(null)
  const overview = ref<Overview | null>(null)
  const failures = ref<string[]>([])
  const timeZone = ref('UTC')
  const now = ref(new Date())
  let timer: number | undefined

  async function load() {
    const [inv, sec] = await Promise.allSettled([fetchInventory(), fetchSecurity()])
    failures.value = [inv, sec].flatMap((result) => (result.status === 'rejected' ? [String(result.reason?.message ?? result.reason)] : []))
    if (inv.status === 'fulfilled') inventory.value = inv.value
    if (sec.status === 'fulfilled') overview.value = sec.value
    now.value = new Date()
  }

  onMounted(() => {
    timeZone.value = Intl.DateTimeFormat().resolvedOptions().timeZone
    void load()
    timer = window.setInterval(load, REFRESH_MS)
  })
  onBeforeUnmount(() => window.clearInterval(timer))

  const facts = computed<Facts | null>(() =>
    inventory.value && overview.value
      ? { inventory: inventory.value, overview: overview.value, timeZone: timeZone.value, now: now.value }
      : null,
  )
  return { facts, failures }
}
