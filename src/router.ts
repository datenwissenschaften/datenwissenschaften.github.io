import type { RouteRecordRaw, RouterScrollBehavior } from 'vue-router'
import { ADMIN_PATH } from './admin/inventory'
import { BLOG_PATH } from './blog'
import { locales, pages, type PageKey } from './i18n'
import HomeView from './views/HomeView.vue'

const views = {
  home: HomeView,
  services: () => import('./views/ServicesView.vue'),
  work: () => import('./views/WorkView.vue'),
  about: () => import('./views/AboutView.vue'),
  contact: () => import('./views/ContactView.vue'),
  'case-study': () => import('./views/CaseStudyView.vue'),
  imprint: () => import('./views/ImprintView.vue'),
  security: () => import('./views/SecurityView.vue'),
} satisfies Record<PageKey, unknown>

const NotFoundView = () => import('./views/NotFoundView.vue')

export const routes: RouteRecordRaw[] = [
  { path: '/', redirect: pages.home.en },
  ...(Object.keys(pages) as PageKey[]).flatMap((page) =>
    locales.map((locale) => ({
      path: pages[page][locale],
      name: `${page}-${locale}`,
      component: views[page],
      meta: { page, locale },
    })),
  ),
  { path: BLOG_PATH, name: 'blog', component: () => import('./views/BlogIndexView.vue'), meta: { locale: 'en', blog: true } },
  { path: `${BLOG_PATH}/:slug`, name: 'blog-post', component: () => import('./views/BlogPostView.vue'), meta: { locale: 'en', blog: true } },
  // The owner's admin pages; the Dokku proxy gates them behind the sign-in, and they stay out of the sitemap.
  { path: ADMIN_PATH, name: 'admin', component: () => import('./views/AdminView.vue'), meta: { locale: 'en', admin: true } },
  { path: `${ADMIN_PATH}/company`, name: 'admin-company', component: () => import('./views/AdminCompanyView.vue'), meta: { locale: 'en', admin: true } },
  { path: `${ADMIN_PATH}/projects`, name: 'admin-projects', component: () => import('./views/AdminProjectsView.vue'), meta: { locale: 'en', admin: true } },
  { path: `${ADMIN_PATH}/servers`, name: 'admin-servers', component: () => import('./views/AdminServersView.vue'), meta: { locale: 'en', admin: true } },
  // Prerendered to 404.html and de/404.html; nginx serves them with a real 404 status.
  { path: '/404', name: 'not-found', component: NotFoundView, meta: { locale: 'en' } },
  { path: '/de/404', name: 'not-found-de-page', component: NotFoundView, meta: { locale: 'de' } },
  { path: '/de/:pathMatch(.*)*', name: 'not-found-de', component: NotFoundView, meta: { locale: 'de' } },
  { path: '/:pathMatch(.*)*', name: 'not-found-catch-all', component: NotFoundView, meta: { locale: 'en' } },
]

export const scrollBehavior: RouterScrollBehavior = (to, _from, savedPosition) => {
  if (savedPosition) return savedPosition
  if (to.hash) {
    return new Promise((resolve) => {
      let attempts = 0

      const resolveWhenReady = () => {
        const target = document.getElementById(to.hash.slice(1))
        if (target) {
          // The target mounts when the out-in page transition begins. Wait for
          // that entrance animation to finish so its transform cannot disrupt
          // the final scroll position.
          const top = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
          window.setTimeout(() => resolve({ el: target, top, behavior: 'smooth' }), 230)
          return
        }

        attempts += 1
        if (attempts < 120) {
          window.requestAnimationFrame(resolveWhenReady)
          return
        }

        resolve({ top: 0 })
      }

      window.requestAnimationFrame(resolveWhenReady)
    })
  }
  return { top: 0, behavior: 'smooth' }
}
