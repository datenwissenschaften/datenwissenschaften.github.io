<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { book, days, MAX_MESSAGE_CHARS, MAX_NAME_CHARS, offer, visitorZone, type Booked, type Refusal } from '../booking/book'
import contactContent from '../content/contact'
import { useContent, useLocale } from '../i18n'
import ArrowIcon from './ArrowIcon.vue'

const { locale, path } = useLocale()
const c = useContent(contactContent)

// Prerendered as "loading": the slots and the visitor's time zone are only known in the browser.
const state = ref<'loading' | 'ready' | 'unavailable'>('loading')
const slots = ref<string[]>([])
const zone = ref('UTC')
const offset = ref('')
const day = ref<string | null>(null)
const start = ref<string | null>(null)
const name = ref('')
const email = ref('')
const message = ref('')
const website = ref('')
const sending = ref(false)
const refusal = ref<Refusal | null>(null)
const booked = ref<Booked | null>(null)

const grouped = computed(() => days(slots.value, zone.value))
const times = computed(() => grouped.value.find((entry) => entry.key === day.value)?.starts ?? [])

const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale.value, { timeZone: zone.value, ...options })
const dayLabel = (starts: string[]) => format({ weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(starts[0]))
const timeLabel = (instant: string) => format({ hour: '2-digit', minute: '2-digit' }).format(new Date(instant))
const whenLabel = (instant: string) =>
  `${format({ weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(instant))} (${zone.value})`

async function load() {
  const found = await offer()
  if (found === null) {
    state.value = 'unavailable'
    return
  }
  slots.value = found.slots
  day.value = grouped.value[0]?.key ?? null
  state.value = 'ready'
}

onMounted(async () => {
  ;({ zone: zone.value, offset: offset.value } = visitorZone(locale.value))
  await load()
})

function choose(instant: string) {
  start.value = instant
  refusal.value = null
}

async function submit() {
  if (start.value === null || sending.value) return
  sending.value = true
  refusal.value = null
  const details = { start: start.value, name: name.value, email: email.value, message: message.value, locale: locale.value, zone: zone.value, website: website.value }
  const result = await book(details)
  sending.value = false
  if (typeof result === 'object') {
    booked.value = result
    return
  }
  refusal.value = result
  if (result === 'taken') {
    start.value = null
    await load()
  }
}
</script>

<template>
  <div id="book" class="booking" aria-live="polite">
    <p class="eyebrow">{{ c.booking.title }}</p>
    <div v-if="booked" class="booking-done">
      <p class="booking-done-title">{{ c.booking.booked }}</p>
      <p>{{ c.booking.bookedCopy(whenLabel(booked.start), email) }}</p>
      <p class="eyebrow">{{ c.booking.room }}</p>
      <a class="text-link" :href="booked.room" target="_blank" rel="noopener">{{ booked.room.replace('https://', '') }} <ArrowIcon /></a>
      <p class="booking-note">{{ c.booking.roomNote }}</p>
    </div>
    <p v-else-if="state === 'loading'" class="booking-note">{{ c.booking.loading }}</p>
    <p v-else-if="state === 'unavailable'" class="booking-note">{{ c.booking.unavailable }}</p>
    <p v-else-if="!grouped.length" class="booking-note">{{ c.booking.empty }}</p>
    <template v-else>
      <p class="booking-note">{{ c.booking.zone(zone, offset) }}</p>
      <template v-if="start === null">
        <fieldset class="booking-days">
          <legend>{{ c.booking.days }}</legend>
          <button
            v-for="entry in grouped"
            :key="entry.key"
            type="button"
            :aria-pressed="entry.key === day"
            @click="day = entry.key"
          >
            {{ dayLabel(entry.starts) }}
          </button>
        </fieldset>
        <fieldset class="booking-times">
          <legend>{{ c.booking.times }}</legend>
          <button v-for="instant in times" :key="instant" type="button" @click="choose(instant)">{{ timeLabel(instant) }}</button>
        </fieldset>
      </template>
      <form v-else class="booking-form" @submit.prevent="submit">
        <p class="booking-selected">
          {{ c.booking.selected(whenLabel(start)) }}
          <button class="text-link" type="button" @click="start = null">{{ c.booking.change }}</button>
        </p>
        <label>{{ c.booking.name }}<input v-model="name" type="text" name="name" autocomplete="name" required :maxlength="MAX_NAME_CHARS" /></label>
        <label>{{ c.booking.email }}<input v-model="email" type="email" name="email" autocomplete="email" required maxlength="254" /></label>
        <label>{{ c.booking.message }}<textarea v-model="message" name="message" rows="3" :maxlength="MAX_MESSAGE_CHARS" /></label>
        <div class="booking-trap" aria-hidden="true">
          <label>{{ c.booking.website }}<input v-model="website" type="text" name="website" tabindex="-1" autocomplete="off" /></label>
        </div>
        <p class="booking-note">
          {{ c.booking.privacy }} <RouterLink :to="path('imprint', 'cookies')">{{ c.booking.privacyLink }}</RouterLink>
        </p>
        <button class="button button-primary" type="submit" :disabled="sending">{{ sending ? c.booking.sending : c.booking.submit }} <ArrowIcon /></button>
      </form>
      <p v-if="refusal" class="booking-refusal" role="alert">{{ c.booking.refusals[refusal] }}</p>
    </template>
  </div>
</template>
