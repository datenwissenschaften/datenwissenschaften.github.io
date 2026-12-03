<script setup lang="ts">
import type { AltchaWidgetElement } from 'altcha'
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { ask, askable, CHALLENGE_URL, MAX_QUESTION_CHARS, type Exchange } from '../chat/ask'
import chatContent from '../content/chat'
import { useContent, useLocale } from '../i18n'
import ArrowIcon from './ArrowIcon.vue'
import ChatExchange from './ChatExchange.vue'

// Invisible: the browser solves the proof of work while the question is on its way; no checkbox, logo or footer.
const ALTCHA = JSON.stringify({ hideLogo: true, hideFooter: true })

defineEmits<{ close: [] }>()
const { locale } = useLocale()
const c = useContent(chatContent)
const widget = useTemplateRef<AltchaWidgetElement>('proof')
const log = useTemplateRef<HTMLOListElement>('log')
const question = ref('')
const exchanges = ref<Exchange[]>([])
const ready = ref(false)
const asking = computed(() => exchanges.value.some((exchange) => exchange.reply === null))

onMounted(async () => {
  // The external build keeps the widget's worker a same-origin file, so the CSP needs no blob: workers.
  await import('altcha/external')
  const { default: Pbkdf2Worker } = await import('altcha/workers/pbkdf2?worker')
  globalThis.$altcha.algorithms.set('PBKDF2/SHA-256', () => new Pbkdf2Worker())
  ready.value = true
})

async function submit(text: string) {
  if (!askable(text) || asking.value || widget.value === null) return
  question.value = ''
  exchanges.value.push({ question: text.trim(), reply: null })
  const exchange = exchanges.value[exchanges.value.length - 1]
  await nextTick(() => log.value?.lastElementChild?.scrollIntoView({ behavior: 'smooth' }))
  exchange.reply = await ask(text, locale.value, widget.value)
}
</script>

<template>
  <section class="chat-window" role="dialog" :aria-label="c.title">
    <header class="chat-head">
      <div>
        <p class="eyebrow"><span class="status-dot" aria-hidden="true" />{{ c.eyebrow }}</p>
        <h2>{{ c.title }}</h2>
      </div>
      <button class="chat-close" type="button" :aria-label="c.close" @click="$emit('close')">×</button>
    </header>
    <ol ref="log" class="chat-log" aria-live="polite">
      <li v-if="!exchanges.length" class="chat-intro">
        <p>{{ c.intro }}</p>
        <button v-for="example in c.examples" :key="example" class="text-link" type="button" :disabled="!ready" @click="submit(example)">
          {{ example }}
        </button>
      </li>
      <ChatExchange v-for="(exchange, index) in exchanges" :key="index" :exchange="exchange" />
    </ol>
    <form class="chat-form" @submit.prevent="submit(question)">
      <label class="chat-label" for="chat-question">{{ c.label }}</label>
      <textarea
        id="chat-question"
        v-model="question"
        rows="2"
        :maxlength="MAX_QUESTION_CHARS"
        :placeholder="c.placeholder"
        @keydown.enter.exact.prevent="submit(question)"
      />
      <div class="chat-actions">
        <small>{{ c.charactersLeft(MAX_QUESTION_CHARS - question.length) }} · {{ c.note }}</small>
        <button class="button button-primary" type="submit" :disabled="!ready || asking || !askable(question)">{{ c.send }} <ArrowIcon /></button>
      </div>
    </form>
    <altcha-widget ref="proof" :challenge="CHALLENGE_URL" :configuration="ALTCHA" auto="off" display="invisible" />
  </section>
</template>
