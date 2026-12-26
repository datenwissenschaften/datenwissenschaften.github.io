import type { Localized } from '../i18n'

type Principle = { title: string; text: string }

const en = {
  intro: {
    title: 'Security &',
    accent: 'trust.',
    copy: 'How Dr. Franke Datenwissenschaften OÜ protects client data in its data-science consulting.',
  },
  nav: {
    label: 'Security page navigation',
    status: 'Status',
    scope: 'Scope',
    principles: 'Principles',
    report: 'Report a vulnerability',
  },
  status: {
    eyebrow: 'Information security',
    heading: 'Status',
    badge: 'ISO/IEC 27001:2022 and ISO/IEC 27701 – in preparation',
    text: 'We run an information security management system (ISMS) for our consulting work and are building it against both standards. No external audit has taken place yet and no audit date is set. This page will change when that does.',
  },
  scope: {
    eyebrow: 'Scope',
    heading: 'What the ISMS covers',
    text: 'The ISMS covers our data-science consulting: how we receive, use, store, return and delete client data in projects. It covers the people who work on those projects and the devices they use. Hosting of our own websites and products is outside this scope.',
  },
  principles: {
    eyebrow: 'Principles',
    heading: 'How we handle your data',
    items: [
      {
        title: 'Your data stays in your systems',
        text: 'Where possible we work inside your environment, with access you grant and can revoke. Data leaves it only when the project needs that and you agree.',
      },
      {
        title: 'Encrypted, maintained devices',
        text: 'Every device that touches client data has an encrypted disk, current security updates, a password manager and a screen lock. Client data is deleted from it when the project ends.',
      },
      {
        title: 'Freelancers under the same rules',
        text: 'Freelancers sign a non-disclosure agreement and data-processing terms, and confirm the device rules in writing every year. They have no access to our internal systems.',
      },
      {
        title: 'AI tools only with your approval',
        text: 'Client data goes into AI tools only with your written approval, only through business APIs that do not train on it, and only under a signed data-processing agreement.',
      },
      {
        title: 'GDPR',
        text: 'As an Estonian company we process personal data under the GDPR. A data-processing agreement is available for every project.',
      },
    ] satisfies Principle[],
  },
  report: {
    eyebrow: 'Contact',
    heading: 'Report a vulnerability',
    before: 'If you find a security problem in anything we run or deliver, please email',
    after:
      'with what you found and how to reproduce it. Please give us reasonable time to fix it before you publish anything. We do not take legal action against good-faith research.',
    machine: 'Machine-readable contact details:',
  },
}

const de: typeof en = {
  intro: {
    title: 'Sicherheit &',
    accent: 'Vertrauen.',
    copy: 'Wie die Dr. Franke Datenwissenschaften OÜ Kundendaten in ihrer Data-Science-Beratung schützt.',
  },
  nav: {
    label: 'Navigation der Sicherheitsseite',
    status: 'Status',
    scope: 'Geltungsbereich',
    principles: 'Grundsätze',
    report: 'Schwachstelle melden',
  },
  status: {
    eyebrow: 'Informationssicherheit',
    heading: 'Status',
    badge: 'ISO/IEC 27001:2022 und ISO/IEC 27701 – in Vorbereitung',
    text: 'Wir betreiben ein Informationssicherheits-Managementsystem (ISMS) für unsere Beratung und bauen es nach beiden Normen auf. Ein externes Audit hat noch nicht stattgefunden, und ein Audittermin steht noch nicht fest. Diese Seite ändert sich, sobald sich das ändert.',
  },
  scope: {
    eyebrow: 'Geltungsbereich',
    heading: 'Was das ISMS umfasst',
    text: 'Das ISMS umfasst unsere Data-Science-Beratung: wie wir Kundendaten in Projekten erhalten, nutzen, speichern, zurückgeben und löschen. Es umfasst die Menschen, die an diesen Projekten arbeiten, und die Geräte, die sie nutzen. Der Betrieb unserer eigenen Websites und Produkte gehört nicht dazu.',
  },
  principles: {
    eyebrow: 'Grundsätze',
    heading: 'Wie wir mit Ihren Daten umgehen',
    items: [
      {
        title: 'Ihre Daten bleiben in Ihren Systemen',
        text: 'Wo möglich, arbeiten wir in Ihrer Umgebung, mit Zugängen, die Sie vergeben und widerrufen können. Daten verlassen sie nur, wenn das Projekt es erfordert und Sie zustimmen.',
      },
      {
        title: 'Verschlüsselte, gepflegte Geräte',
        text: 'Jedes Gerät, das Kundendaten berührt, hat eine verschlüsselte Festplatte, aktuelle Sicherheitsupdates, einen Passwortmanager und eine Bildschirmsperre. Kundendaten werden am Projektende davon gelöscht.',
      },
      {
        title: 'Freelancer nach denselben Regeln',
        text: 'Freelancer unterschreiben eine Geheimhaltungsvereinbarung und Auftragsverarbeitungsbedingungen und bestätigen die Geräteregeln jedes Jahr schriftlich. Sie haben keinen Zugang zu unseren internen Systemen.',
      },
      {
        title: 'KI-Werkzeuge nur mit Ihrer Zustimmung',
        text: 'Kundendaten gelangen nur mit Ihrer schriftlichen Zustimmung in KI-Werkzeuge, nur über Business-APIs, die nicht damit trainieren, und nur mit unterschriebenem Auftragsverarbeitungsvertrag.',
      },
      {
        title: 'DSGVO',
        text: 'Als estnisches Unternehmen verarbeiten wir personenbezogene Daten nach der DSGVO. Für jedes Projekt steht ein Auftragsverarbeitungsvertrag bereit.',
      },
    ],
  },
  report: {
    eyebrow: 'Kontakt',
    heading: 'Schwachstelle melden',
    before: 'Wenn Sie ein Sicherheitsproblem in etwas finden, das wir betreiben oder liefern, schreiben Sie bitte an',
    after:
      'mit dem, was Sie gefunden haben, und wie es sich nachvollziehen lässt. Bitte geben Sie uns angemessen Zeit für eine Behebung, bevor Sie etwas veröffentlichen. Gegen Forschung in gutem Glauben gehen wir nicht rechtlich vor.',
    machine: 'Maschinenlesbare Kontaktdaten:',
  },
}

export default { en, de } satisfies Localized<typeof en>
