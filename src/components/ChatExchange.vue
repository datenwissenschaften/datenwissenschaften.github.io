<script setup lang="ts">
import MarkdownIt from 'markdown-it'
import { computed } from 'vue'
import type { Exchange } from '../chat/ask'
import chatContent from '../content/chat'
import { useContent } from '../i18n'
import ArrowIcon from './ArrowIcon.vue'

// Raw HTML stays off, so an answer can only ever render as text, emphasis, lists and links.
const markdown = new MarkdownIt({ html: false, linkify: false })

const props = defineProps<{ exchange: Exchange }>()
const c = useContent(chatContent)
const reply = computed(() => (typeof props.exchange.reply === 'object' ? props.exchange.reply : null))
const failure = computed(() => (typeof props.exchange.reply === 'string' ? c.value.failures[props.exchange.reply] : null))
</script>

<template>
  <li class="chat-exchange">
    <p class="chat-question">{{ exchange.question }}</p>
    <p v-if="exchange.reply === null" class="chat-thinking"><span class="status-dot" aria-hidden="true" />{{ c.thinking }}</p>
    <p v-else-if="failure" class="chat-answer">{{ failure }}</p>
    <div v-else-if="reply" class="chat-answer" :lang="reply.language">
      <!-- eslint-disable-next-line vue/no-v-html -- markdown-it escapes all HTML in the answer -->
      <div class="chat-markdown" v-html="markdown.render(reply.text)" />
      <div v-if="reply.pages.length" class="chat-sources">
        <p class="eyebrow">{{ c.sources }}</p>
        <ul>
          <li v-for="page in reply.pages" :key="page.url"><a class="text-link" :href="page.url">{{ page.title }}</a></li>
        </ul>
      </div>
      <a
        v-if="reply.book_call"
        class="button button-primary chat-book"
        :href="reply.book_call.url"
        target="_blank"
        rel="noopener"
      >{{ reply.book_call.title }} <ArrowIcon /></a>
    </div>
  </li>
</template>
