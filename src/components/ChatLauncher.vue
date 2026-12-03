<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import chatContent from '../content/chat'
import { useContent } from '../i18n'

// The window, the proof-of-work widget and the Markdown renderer load on the first click, never with the page.
const ChatWindow = defineAsyncComponent(() => import('./ChatWindow.vue'))
const c = useContent(chatContent)
const open = ref(false)
</script>

<template>
  <div class="chat">
    <ChatWindow v-if="open" @close="open = false" />
    <button
      v-else
      class="button button-primary chat-launcher"
      type="button"
      aria-haspopup="dialog"
      @click="open = true"
    >
      <span class="status-dot" aria-hidden="true" />{{ c.launcher }}
    </button>
  </div>
</template>
