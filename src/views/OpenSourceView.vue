<script setup lang="ts">
import { RouterLink } from 'vue-router'
import ArrowIcon from '../components/ArrowIcon.vue'
import PageIntro from '../components/PageIntro.vue'
import content, { repositories } from '../content/open-source'
import { GITHUB_URL, SPEEDLAB_URL } from '../content/site'
import { SITE_URL, useContent, useLocale } from '../i18n'
import { useCollectionSchema } from '../seo'

const { path } = useLocale()
const c = useContent(content)

useCollectionSchema('open-source', (url) =>
  repositories.map((repository) => ({
    '@type': 'SoftwareSourceCode',
    '@id': `${url}#${repository.name}`,
    url: `${url}#${repository.name}`,
    name: repository.name,
    description: c.value.repos.items[repository.name].value,
    image: `${SITE_URL}${repository.banner}`,
    codeRepository: `${GITHUB_URL}/${repository.name}`,
    license: 'https://opensource.org/licenses/MIT',
  })),
)
</script>

<template>
  <div>
    <PageIntro :title="c.intro.title" :accent="c.intro.accent" :copy="c.intro.copy" />

    <section class="oss-section">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div>
            <p class="eyebrow">{{ c.repos.eyebrow }}</p>
            <h2>{{ c.repos.heading[0] }}<br />{{ c.repos.heading[1] }}</h2>
          </div>
          <p>{{ c.repos.copy }}</p>
        </div>

        <div class="oss-grid">
          <article
            v-for="(repository, index) in repositories"
            :id="repository.name"
            :key="repository.name"
            class="oss-repo"
            :class="{ 'is-featured': index === 0 }"
          >
            <div class="oss-banner">
              <img
                :src="repository.banner"
                :alt="c.repos.items[repository.name].imageAlt"
                width="1280"
                height="512"
                :loading="index === 0 ? 'eager' : 'lazy'"
                decoding="async"
              />
            </div>
            <div class="oss-body">
              <div class="oss-head">
                <span class="oss-group">{{ c.repos.items[repository.name].group }}</span>
                <h3>{{ repository.name }}</h3>
                <p class="oss-value">{{ c.repos.items[repository.name].value }}</p>
              </div>
              <div class="oss-detail">
                <p>{{ c.repos.items[repository.name].text }}</p>
                <p class="oss-usage"><strong>{{ c.repos.usage }}</strong>{{ c.repos.items[repository.name].usage }}</p>
                <ul class="oss-links" :aria-label="c.repos.linksLabel(repository.name)">
                  <li>
                    <a :href="`${GITHUB_URL}/${repository.name}`" target="_blank" rel="noopener noreferrer">
                      {{ c.repos.links.github }} <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                  <li v-if="repository.pypi">
                    <a :href="repository.pypi" target="_blank" rel="noopener noreferrer">
                      {{ c.repos.links.pypi }} <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                  <li v-if="repository.docs">
                    <a :href="repository.docs" target="_blank" rel="noopener noreferrer">
                      {{ c.repos.links.docs }} <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </article>
        </div>

        <div class="project-actions">
          <a class="button button-outline" :href="SPEEDLAB_URL" target="_blank" rel="noopener noreferrer">{{ c.repos.visitLab }}</a>
          <a class="text-link" :href="GITHUB_URL" target="_blank" rel="noopener noreferrer">{{ c.repos.allRepos }}</a>
        </div>
      </div>
    </section>

    <section class="cta-band compact">
      <div class="wrap">
        <p class="eyebrow">{{ c.cta.eyebrow }}</p>
        <h2>{{ c.cta.title[0] }}<br />{{ c.cta.title[1] }}</h2>
        <RouterLink :to="path('contact')" class="round-link" :aria-label="c.cta.linkLabel"><ArrowIcon /></RouterLink>
      </div>
    </section>
  </div>
</template>
