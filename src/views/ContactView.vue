<script setup lang="ts">
import BookingPicker from '../components/BookingPicker.vue'
import PageIntro from '../components/PageIntro.vue'
import contactContent from '../content/contact'
import { EMAIL } from '../content/site'
import { useContent } from '../i18n'

const c = useContent(contactContent)
const [emailUser, emailDomain] = EMAIL.split('@')
</script>

<template>
  <div>
    <PageIntro :title="c.intro.title" :accent="c.intro.accent" :copy="c.intro.copy" />
    <section class="wrap contact-grid">
      <div class="contact-primary">
        <p class="eyebrow">{{ c.direct }}</p>
        <a class="email-link" :href="`mailto:${EMAIL}`">{{ emailUser }}@<br />{{ emailDomain }}</a>
        <p>{{ c.callPrompt }}</p>
        <BookingPicker />
      </div>
      <aside class="contact-aside">
        <div>
          <p class="eyebrow">{{ c.firstMessage.title }}</p>
          <ul><li v-for="item in c.firstMessage.items" :key="item">{{ item }}</li></ul>
        </div>
        <div><p class="eyebrow">{{ c.collaboration.title }}</p><p>{{ c.collaboration.text }}</p></div>
        <div><p class="eyebrow">{{ c.response.title }}</p><p>{{ c.response.text }}</p></div>
      </aside>
    </section>
    <section class="contact-note wrap">
      <span v-for="item in c.note" :key="item">{{ item }}</span>
    </section>
  </div>
</template>
