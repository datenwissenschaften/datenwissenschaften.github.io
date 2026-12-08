import type { Localized } from '../i18n'

const en = {
  intro: {
    title: 'Contact',
    accent: 'Dr. Martin Franke',
    copy: 'Tell me what you are trying to improve, automate or understand. The initial call is free, takes about 30 minutes and is direct and useful, with no sales pitch.',
  },
  direct: 'Direct contact',
  callPrompt: 'Prefer a call? Book a free initial call of about 30 minutes at a time that works for you.',
  booking: {
    title: 'Book a call',
    loading: 'Loading free times…',
    unavailable: 'The calendar cannot be reached right now. Please write me an email instead.',
    empty: 'There are no free times in the next four weeks. Please write me an email instead.',
    zone: (zone: string, offset: string) => `Times are shown in your time zone, ${zone} (${offset}).`,
    days: 'Day',
    times: 'Time',
    selected: (when: string) => `Your call: ${when}`,
    change: 'Choose another time',
    name: 'Name',
    email: 'Email',
    message: 'What would you like to talk about? (optional)',
    website: 'Leave this field empty',
    submit: 'Book the call',
    sending: 'Booking…',
    privacy: 'Your name, email and message go to my own booking service and into my calendar at Fastmail and iCloud.',
    privacyLink: 'Privacy',
    booked: 'Booked.',
    bookedCopy: (when: string, email: string) => `Your call is on ${when}. An invitation with the link to the video call is on its way to ${email}.`,
    room: 'Your video room',
    roomNote: 'It opens 10 minutes before the call.',
    refusals: {
      taken: 'That time was just taken. Please choose another one.',
      limited: 'Too many attempts from your connection. Please try again later or write me an email.',
      invalid: 'Please check your name and email address.',
      unreachable: 'The booking did not go through. Please try again in a moment or write me an email.',
    },
  },
  firstMessage: {
    title: 'A useful first message includes',
    items: [
      'The decision or process you want to improve',
      'What data and systems already exist',
      'What a valuable outcome would look like',
      'Your broad timing',
    ],
  },
  collaboration: {
    title: 'How we work',
    text: 'Remote only, across Germany, the DACH region and Europe. In German or English, whichever suits your team.',
  },
  response: {
    title: 'Response',
    text: 'Usually within two business days.',
  },
  note: ['Clear scope.', 'Senior attention.', 'Lean delivery.'],
}

const de: typeof en = {
  intro: {
    title: 'Kontakt zu',
    accent: 'Dr. Martin Franke',
    copy: 'Schreiben Sie mir, was Sie verbessern, automatisieren oder besser verstehen möchten. Das Erstgespräch ist kostenlos, dauert etwa 30 Minuten und ist direkt, nützlich und frei von Verkaufsrhetorik.',
  },
  direct: 'Direkter Kontakt',
  callPrompt: 'Lieber telefonieren? Vereinbaren Sie ein kostenloses Erstgespräch von etwa 30 Minuten zu einem passenden Termin.',
  booking: {
    title: 'Termin vereinbaren',
    loading: 'Freie Termine werden geladen…',
    unavailable: 'Der Kalender ist gerade nicht erreichbar. Bitte schreiben Sie mir stattdessen eine E-Mail.',
    empty: 'In den nächsten vier Wochen sind keine Termine frei. Bitte schreiben Sie mir stattdessen eine E-Mail.',
    zone: (zone: string, offset: string) => `Die Zeiten sind in Ihrer Zeitzone angegeben: ${zone} (${offset}).`,
    days: 'Tag',
    times: 'Uhrzeit',
    selected: (when: string) => `Ihr Termin: ${when}`,
    change: 'Anderen Termin wählen',
    name: 'Name',
    email: 'E-Mail',
    message: 'Worüber möchten Sie sprechen? (optional)',
    website: 'Dieses Feld bitte leer lassen',
    submit: 'Termin buchen',
    sending: 'Wird gebucht…',
    privacy: 'Ihr Name, Ihre E-Mail-Adresse und Ihre Nachricht gehen an meinen eigenen Buchungsdienst und in meinen Kalender bei Fastmail und iCloud.',
    privacyLink: 'Datenschutz',
    booked: 'Gebucht.',
    bookedCopy: (when: string, email: string) => `Ihr Termin ist am ${when}. Eine Einladung mit dem Link zum Videocall ist unterwegs an ${email}.`,
    room: 'Ihr Videoraum',
    roomNote: 'Er öffnet 10 Minuten vor dem Gespräch.',
    refusals: {
      taken: 'Dieser Termin wurde gerade vergeben. Bitte wählen Sie einen anderen.',
      limited: 'Zu viele Versuche von Ihrer Verbindung. Bitte versuchen Sie es später noch einmal oder schreiben Sie mir eine E-Mail.',
      invalid: 'Bitte prüfen Sie Ihren Namen und Ihre E-Mail-Adresse.',
      unreachable: 'Die Buchung hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal oder schreiben Sie mir eine E-Mail.',
    },
  },
  firstMessage: {
    title: 'Eine hilfreiche erste Nachricht enthält',
    items: [
      'die Entscheidung oder den Prozess, den Sie verbessern möchten',
      'welche Daten und Systeme bereits vorhanden sind',
      'wie ein wertvolles Ergebnis aussehen würde',
      'Ihren groben Zeitrahmen',
    ],
  },
  collaboration: {
    title: 'Zusammenarbeit',
    text: 'Ausschließlich remote, in ganz Deutschland, im DACH-Raum und in Europa. Auf Deutsch oder Englisch – ganz wie es für Ihr Team passt.',
  },
  response: {
    title: 'Antwortzeit',
    text: 'In der Regel innerhalb von zwei Werktagen.',
  },
  note: ['Klarer Umfang.', 'Volle Aufmerksamkeit.', 'Schlanke Umsetzung.'],
}

export default { en, de } satisfies Localized<typeof en>
