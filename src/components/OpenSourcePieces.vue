<script setup lang="ts">
import content, { repositories } from '../content/open-source'
import { GITHUB_URL } from '../content/site'
import { useContent } from '../i18n'

const c = useContent(content)
</script>

<template>
  <section id="open-source" class="oss-pieces-section">
    <div class="wrap">
      <div class="section-heading split-heading">
        <div>
          <p class="eyebrow">{{ c.eyebrow }}</p>
          <h2>{{ c.heading[0] }}<br />{{ c.heading[1] }}</h2>
        </div>
        <p>{{ c.copy }}</p>
      </div>

      <ul class="oss-pieces">
        <li v-for="repository in repositories" :id="repository.name" :key="repository.name">
          <img :src="repository.banner" :alt="c.items[repository.name].imageAlt" width="1280" height="512" loading="lazy" decoding="async" />
          <div>
            <h3>{{ repository.name }}</h3>
            <p>{{ c.items[repository.name].line }}</p>
          </div>
          <ul class="oss-links" :aria-label="c.linksLabel(repository.name)">
            <li><a :href="repository.docs" target="_blank" rel="noopener noreferrer">{{ c.links.docs }} <span aria-hidden="true">↗</span></a></li>
            <li>
              <a :href="`${GITHUB_URL}/${repository.name}`" target="_blank" rel="noopener noreferrer">{{ c.links.github }} <span aria-hidden="true">↗</span></a>
            </li>
            <li v-if="repository.pypi">
              <a :href="repository.pypi" target="_blank" rel="noopener noreferrer">{{ c.links.pypi }} <span aria-hidden="true">↗</span></a>
            </li>
          </ul>
        </li>
      </ul>

      <div class="project-actions">
        <a class="text-link" :href="GITHUB_URL" target="_blank" rel="noopener noreferrer">{{ c.allRepos }}</a>
      </div>
    </div>
  </section>
</template>
