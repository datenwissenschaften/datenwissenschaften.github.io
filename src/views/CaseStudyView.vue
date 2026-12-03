<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import ArrowIcon from '../components/ArrowIcon.vue'
import PageIntro from '../components/PageIntro.vue'
import bookImage from '../assets/img/book.avif'
import { SITE_URL, useContent, useLocale } from '../i18n'
import { CALENDLY_URL, SPEEDLAB_URL } from '../content/site'
import content, { STEWARD_URL, SUITE_DOCS_URL, agentRepositories, screenshots } from '../content/case-study'
import openSourceContent, { repositories } from '../content/open-source'
import { PERSON_ID, useCollectionSchema } from '../seo'

const c = useContent(content)
const openSource = useContent(openSourceContent)
const { locale, path } = useLocale()
const pad = (index: number) => String(index + 1).padStart(2, '0')
const count = computed(() => new Intl.NumberFormat(locale.value))
const banner = (name: string) => {
  const repository = repositories.find((candidate) => candidate.name === name)
  if (!repository) throw new Error(`No open-source repository named ${name}`)
  return repository.banner
}
// Screenshots are captured at this size; the banners are 1280 × 512.
const SCREENSHOT = { width: 1600, height: 1000 }
const BOOK_URL =
  'https://www.amazon.com/Data-Scientist-AI-Strategist-Future-Proof-ebook/dp/B0H4WWDQ69?utm_source=datenwissenschaften&utm_medium=referral&utm_campaign=case-study'

useCollectionSchema('case-study', (url) => [
  {
    '@type': 'CreativeWork',
    '@id': `${url}#retrospeedlab`,
    url: `${url}#retrospeedlab`,
    name: 'RetroSpeedLab',
    description: c.value.problem.lead,
    sameAs: SPEEDLAB_URL,
  },
  ...agentRepositories.map((name) => ({
    '@type': 'SoftwareSourceCode',
    '@id': `${SITE_URL}${path('open-source', name)}`,
    url: `${SITE_URL}${path('open-source', name)}`,
    name,
    description: c.value.agents.items[name].text,
    codeRepository: `https://github.com/datenwissenschaften/${name}`,
  })),
  {
    '@type': 'Book',
    '@id': `${url}#${c.value.book.id}`,
    url: BOOK_URL.split('?')[0],
    name: c.value.book.name,
    description: c.value.book.description,
    image: `${SITE_URL}${bookImage}`,
    author: { '@id': PERSON_ID },
    inLanguage: 'en',
  },
])
</script>

<template>
  <div>
    <PageIntro :title="c.intro.title" :accent="c.intro.accent" :copy="c.intro.copy" />

    <section id="retrospeedlab" class="wrap case-overview">
      <aside class="case-facts">
        <p class="eyebrow">{{ c.problem.factsEyebrow }}</p>
        <dl>
          <div v-for="fact in c.problem.facts" :key="fact.term"><dt>{{ fact.term }}</dt><dd>{{ fact.value }}</dd></div>
          <div><dt>{{ c.problem.statusTerm }}</dt><dd><span class="status-dot" /> {{ c.problem.statusValue }}</dd></div>
        </dl>
      </aside>

      <div class="case-narrative">
        <p class="eyebrow">{{ c.problem.eyebrow }}</p>
        <h2>{{ c.problem.heading }}</h2>
        <p class="case-lead">{{ c.problem.lead }}</p>
        <p v-for="(paragraph, index) in c.problem.paragraphs" :key="index">{{ paragraph }}</p>
        <figure class="case-gallery-image case-banner">
          <img
            :src="banner('retro-speedlab-suite')"
            :alt="openSource.repos.items['retro-speedlab-suite'].imageAlt"
            width="1280"
            height="512"
            loading="lazy"
          />
        </figure>
        <div class="case-link-row">
          <a class="button button-primary" :href="SPEEDLAB_URL" target="_blank" rel="noopener noreferrer">{{ c.problem.visit }}</a>
          <a class="text-link" :href="SUITE_DOCS_URL" target="_blank" rel="noopener noreferrer">{{ c.problem.docs }}</a>
        </div>
      </div>
    </section>

    <section class="wrap case-activity">
      <div class="section-heading split-heading">
        <div>
          <p class="eyebrow">{{ c.activity.eyebrow }}</p>
          <h2>{{ c.activity.heading[0] }}<br />{{ c.activity.heading[1] }}</h2>
        </div>
        <p>{{ c.activity.copy }}</p>
      </div>
      <dl class="case-activity-grid">
        <div v-for="item in c.activity.items" :key="item.label">
          <dt>{{ item.label }}</dt>
          <dd>{{ count.format(item.value) }}</dd>
        </div>
      </dl>
    </section>

    <section class="oss-section">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div>
            <p class="eyebrow">{{ c.agents.eyebrow }}</p>
            <h2>{{ c.agents.heading[0] }}<br />{{ c.agents.heading[1] }}</h2>
          </div>
          <p>{{ c.agents.copy }}</p>
        </div>

        <div class="oss-grid">
          <article v-for="name in agentRepositories" :key="name" class="oss-repo">
            <div class="oss-banner">
              <img :src="banner(name)" :alt="openSource.repos.items[name].imageAlt" width="1280" height="512" loading="lazy" />
            </div>
            <div class="oss-body">
              <span class="oss-group">{{ c.agents.items[name].group }}</span>
              <h3>{{ c.agents.items[name].title }}</h3>
              <p class="case-agent-text">{{ c.agents.items[name].text }}</p>
              <RouterLink class="text-link" :to="path('open-source', name)">{{ c.agents.more }} <ArrowIcon /></RouterLink>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="wrap case-control">
      <div class="section-heading split-heading">
        <div>
          <p class="eyebrow">{{ c.control.eyebrow }}</p>
          <h2>{{ c.control.heading[0] }}<br />{{ c.control.heading[1] }}</h2>
        </div>
        <p>{{ c.control.copy }}</p>
      </div>
      <div class="case-control-grid">
        <div>
          <ul class="case-points">
            <li v-for="point in c.control.points" :key="point.name"><strong>{{ point.name }}</strong> {{ point.text }}</li>
          </ul>
          <div class="case-link-row">
            <a class="text-link" :href="STEWARD_URL" target="_blank" rel="noopener noreferrer">{{ c.control.console }}</a>
          </div>
        </div>
        <figure class="case-gallery-image">
          <img :src="screenshots.console" :alt="c.control.screenshot.alt" v-bind="SCREENSHOT" loading="lazy" />
        </figure>
      </div>
    </section>

    <section class="case-system-section">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div>
            <p class="eyebrow">{{ c.flow.eyebrow }}</p>
            <h2>{{ c.flow.heading[0] }}<br />{{ c.flow.heading[1] }}</h2>
          </div>
          <p>{{ c.flow.copy }}</p>
        </div>

        <div class="speedlab-system" :aria-label="c.flow.ariaLabel">
          <div class="system-head">
            <span>{{ c.flow.head }}</span>
            <span><i /> {{ c.flow.operational }}</span>
          </div>
          <ol class="system-stages">
            <li
              v-for="(stage, index) in c.flow.stages"
              :key="index"
              :class="{ 'decision-stage': index === 3 }"
              :style="{ '--stage': index }"
            >
              <div class="stage-top">
                <span class="stage-number">{{ pad(index) }}</span>
                <div class="stage-cogs" aria-hidden="true"><i>⚙</i><i>⚙</i></div>
              </div>
              <div class="data-channel" aria-hidden="true"><i /><i /><i /></div>
              <strong>{{ stage.title }}</strong>
              <small>{{ stage.tools }}</small>
              <div v-if="index === 3" class="decision-gate" :aria-label="c.flow.gateAria">
                <span>{{ c.flow.gatePass }}</span><span>{{ c.flow.gateFail }}</span>
              </div>
              <em v-else>{{ stage.result }}</em>
            </li>
          </ol>
          <div class="system-foot">
            <span v-for="item in c.flow.foot" :key="item">{{ item }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="wrap case-gallery">
      <div class="section-heading split-heading">
        <div>
          <p class="eyebrow">{{ c.gallery.eyebrow }}</p>
          <h2>{{ c.gallery.heading[0] }}<br />{{ c.gallery.heading[1] }}</h2>
        </div>
        <p>{{ c.gallery.copy }}</p>
      </div>
      <div class="case-gallery-grid">
        <figure v-for="item in c.gallery.items" :key="item.key">
          <div class="case-gallery-image">
            <img :src="screenshots[item.key]" :alt="item.alt" v-bind="SCREENSHOT" loading="lazy" />
          </div>
          <figcaption>
            <span>{{ item.label }}</span>
            <p>{{ item.caption }}</p>
          </figcaption>
        </figure>
      </div>
    </section>

    <section class="wrap case-evidence">
      <div class="section-heading split-heading">
        <div>
          <p class="eyebrow">{{ c.stack.eyebrow }}</p>
          <h2>{{ c.stack.heading[0] }}<br />{{ c.stack.heading[1] }}</h2>
        </div>
        <p>{{ c.stack.copy }}</p>
      </div>
      <div class="case-evidence-grid">
        <article v-for="(item, index) in c.stack.items" :key="item.title">
          <span>{{ pad(index) }}</span>
          <h3>{{ item.title }}</h3>
          <p>{{ item.text }}</p>
        </article>
      </div>
    </section>

    <section class="case-closing">
      <div class="wrap">
        <p class="eyebrow">{{ c.takeaways.eyebrow }}</p>
        <h2>{{ c.takeaways.heading }}<br /><em>{{ c.takeaways.accent }}</em></h2>
        <p>{{ c.takeaways.copy }}</p>
        <ul class="case-takeaways">
          <li v-for="item in c.takeaways.items" :key="item">{{ item }}</li>
        </ul>
        <div class="case-link-row">
          <a
            class="button case-button-light"
            :href="CALENDLY_URL"
            target="_blank"
            rel="noopener"
            :aria-label="c.takeaways.bookAria"
          >{{ c.takeaways.book }}</a>
          <RouterLink class="case-plain-link" :to="path('open-source')">{{ c.takeaways.openSource }}</RouterLink>
        </div>
      </div>
    </section>

    <section class="case-book-section wrap">
      <article :id="c.book.id" class="case-book">
        <div class="case-book-copy">
          <p class="eyebrow">{{ c.book.label }}</p>
          <h2>{{ c.book.name }}</h2>
          <p class="case-book-tagline">{{ c.book.tagline }}</p>
          <ul class="case-book-highlights">
            <li v-for="highlight in c.book.highlights" :key="highlight">{{ highlight }}</li>
          </ul>
          <p class="case-book-description">{{ c.book.description }}</p>
          <a :href="BOOK_URL" target="_blank" rel="noopener noreferrer">
            {{ c.book.read }} <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div class="case-book-media">
          <figure class="case-book-shot">
            <div class="browser-chrome" aria-hidden="true">
              <span /><span /><span />
              <div class="browser-url">{{ c.book.store }}</div>
            </div>
            <div class="amazon-mock">
              <div class="amazon-mock-cover">
                <img :src="bookImage" :alt="c.book.imageAlt" width="311" height="466" loading="lazy" />
              </div>
              <div class="amazon-mock-details">
                <span class="amazon-mock-line title-line" />
                <span class="amazon-mock-line title-line short" />
                <span class="amazon-mock-line" />
                <span class="amazon-mock-line" />
                <span class="amazon-mock-line short" />
                <a class="amazon-mock-cta" :href="BOOK_URL" target="_blank" rel="noopener noreferrer">{{ c.book.buyNow }}</a>
                <span class="amazon-mock-cta secondary" aria-hidden="true">{{ c.book.addToCart }}</span>
              </div>
            </div>
          </figure>
        </div>
      </article>
    </section>
  </div>
</template>
