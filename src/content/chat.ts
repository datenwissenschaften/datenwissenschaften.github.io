import type { Localized } from '../i18n'

const en = {
  launcher: 'Ask me anything',
  title: 'Ask me anything',
  eyebrow: 'AI assistant',
  intro: 'Questions about my services, projects and open source, answered from the pages of this site, with links to each page used.',
  examples: ['How does a first project start?', 'What is repo-steward?', 'Can you help with a data platform?'],
  label: 'Your question',
  placeholder: 'Ask a question…',
  send: 'Ask',
  close: 'Close the chat',
  thinking: 'Reading the pages…',
  sources: 'Sources',
  charactersLeft: (count: number) => `${count} characters left`,
  failures: {
    unproven: "Your browser's check did not pass. Please ask again.",
    unreachable: 'The assistant cannot be reached right now. Please try again in a moment.',
  },
  note: 'Runs on agentic-data-analyst, open source.',
}

const de: typeof en = {
  launcher: 'Fragen Sie mich',
  title: 'Fragen Sie mich',
  eyebrow: 'KI-Assistent',
  intro: 'Fragen zu meinen Leistungen, Projekten und Open Source, beantwortet aus den Seiten dieser Website, mit Links zu jeder verwendeten Seite.',
  examples: ['Wie beginnt ein erstes Projekt?', 'Was ist repo-steward?', 'Können Sie bei einer Datenplattform helfen?'],
  label: 'Ihre Frage',
  placeholder: 'Stellen Sie eine Frage…',
  send: 'Fragen',
  close: 'Chat schließen',
  thinking: 'Ich lese die Seiten…',
  sources: 'Quellen',
  charactersLeft: (count: number) => `Noch ${count} Zeichen`,
  failures: {
    unproven: 'Die Prüfung Ihres Browsers ist fehlgeschlagen. Bitte fragen Sie noch einmal.',
    unreachable: 'Der Assistent ist gerade nicht erreichbar. Bitte versuchen Sie es gleich noch einmal.',
  },
  note: 'Läuft mit agentic-data-analyst, Open Source.',
}

export default { en, de } satisfies Localized<typeof en>
