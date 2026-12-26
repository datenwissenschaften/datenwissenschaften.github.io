<script setup lang="ts">
import PageIntro from '../components/PageIntro.vue'
import { SITE_URL, useContent } from '../i18n'
import { EMAIL } from '../content/site'
import content from '../content/security'

const c = useContent(content)
</script>

<template>
  <div>
    <PageIntro :title="c.intro.title" :accent="c.intro.accent" :copy="c.intro.copy" />
    <section class="wrap legal-grid">
      <aside :aria-label="c.nav.label">
        <a href="#status">{{ c.nav.status }}</a>
        <a href="#scope">{{ c.nav.scope }}</a>
        <a href="#principles">{{ c.nav.principles }}</a>
        <a href="#report">{{ c.nav.report }}</a>
      </aside>
      <div class="legal-copy">
        <section id="status">
          <p class="eyebrow">{{ c.status.eyebrow }}</p>
          <h2>{{ c.status.heading }}</h2>
          <p><strong>{{ c.status.badge }}</strong></p>
          <p>{{ c.status.text }}</p>
        </section>

        <section id="scope">
          <p class="eyebrow">{{ c.scope.eyebrow }}</p>
          <h2>{{ c.scope.heading }}</h2>
          <p>{{ c.scope.text }}</p>
        </section>

        <section id="principles">
          <p class="eyebrow">{{ c.principles.eyebrow }}</p>
          <h2>{{ c.principles.heading }}</h2>
          <ol class="legal-principles">
            <li v-for="principle in c.principles.items" :key="principle.title">
              <h3>{{ principle.title }}</h3>
              <p>{{ principle.text }}</p>
            </li>
          </ol>
        </section>

        <section id="report">
          <p class="eyebrow">{{ c.report.eyebrow }}</p>
          <h2>{{ c.report.heading }}</h2>
          <p>
            {{ c.report.before }}
            <a :href="`mailto:${EMAIL}`">{{ EMAIL }}</a>
            {{ c.report.after }}
          </p>
          <p>
            {{ c.report.machine }}
            <a :href="`${SITE_URL}/.well-known/security.txt`">security.txt</a>
          </p>
        </section>
      </div>
    </section>
  </div>
</template>
