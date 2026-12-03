import type { Localized } from '../i18n'

// RetroSpeedLab's activity: counts of work done, never costs. Each number was read once from a public source.
// api.retrospeedlab.com/games: games in the collection (2026-12-03).
const GAMES = 24
// api.retrospeedlab.com/games: games whose AI run clears every level (2026-12-03).
const GAMES_FINISHED = 23
// api.retrospeedlab.com/lakehouse/insights: hours_searched summed over all games (2026-12-03).
const SEARCH_HOURS = 8453
// api.retrospeedlab.com/tech-stack: maintainer.runs (2026-12-03).
const MAINTAINER_RUNS = 205
// api.retrospeedlab.com/tech-stack: maintainer.pull_requests, opened by the maintainer (2026-12-03).
const MAINTAINER_PULL_REQUESTS = 100
// api.retrospeedlab.com/tech-stack: maintainer.resolved_issues (2026-12-03).
const MAINTAINER_RESOLVED_ISSUES = 126
// api.retrospeedlab.com/tech-stack: lab.lab_runs since the lab started on 2026-11-14 (2026-12-03).
const LAB_RUNS = 33
// api.retrospeedlab.com/lakehouse/experiments: lab changes measured as A/B experiments (2026-12-03).
const LAB_EXPERIMENTS = 16
// GitHub API, datenwissenschaften/retro-speedlab-suite: pull requests merged since it went public on 2026-12-02 (2026-12-03).
const MERGED_PULL_REQUESTS = 7

export const SUITE_DOCS_URL = 'https://docs.retrospeedlab.com/'

// Screenshots of the running product, captured at 1600 × 1000 and served from public/case-study/.
export const screenshots = {
  console: '/case-study/approval-console.webp',
  pullRequest: '/case-study/maintainer-pull-request.webp',
  experiments: '/case-study/lab-experiments.webp',
  ask: '/case-study/ask-me-anything.webp',
} as const

type Screenshot = keyof typeof screenshots

// The repositories the agents run on; their cards on the open-source page are the link targets.
export const agentRepositories = ['repo-steward', 'ops-gate', 'experimentation-toolkit', 'agentic-data-analyst'] as const

type AgentRepository = (typeof agentRepositories)[number]

interface AgentCopy {
  group: string
  title: string
  text: string
}

interface ScreenshotCopy {
  key: Screenshot
  label: string
  alt: string
  caption: string
}

const en = {
  intro: {
    title: 'AI agents running a product:',
    accent: 'RetroSpeedLab',
    copy: 'A case study in letting AI agents build, operate and improve a live product while one person keeps the decisions. Every part is open source, so each claim on this page can be checked.',
  },
  problem: {
    factsEyebrow: 'At a glance',
    facts: [
      { term: 'Product', value: 'RetroSpeedLab' },
      { term: 'What it is', value: 'An AI that builds its own 8-bit games and speedruns them live' },
      { term: 'Agents', value: 'Maintainer · Server actions · Experiment lab · Ask me anything' },
      { term: 'The human', value: 'One owner, deciding in an approval console' },
    ],
    statusTerm: 'Status',
    statusValue: 'Live on Twitch, running unattended',
    eyebrow: 'The problem',
    heading: 'One person, a whole product, around the clock.',
    lead: 'RetroSpeedLab is an AI that builds its own 8-bit games and speedruns them live, with a website, a stream, a data platform and two servers behind them. Run by hand, that is the work of a small team.',
    paragraphs: [
      'Errors arrive at night, disks fill up, games need new versions, and every change to the speedrun search has to be measured before anyone can say it helped. A single owner cannot watch all of it. Handing agents a root shell and the main branch is no answer either.',
      'The question behind this case study is the one many companies ask now: how much of the daily engineering and operations work can AI agents carry, and how does a human stay in control of what they change?',
    ],
    visit: 'Visit RetroSpeedLab ↗',
    docs: 'Read its documentation ↗',
  },
  activity: {
    eyebrow: 'Activity',
    heading: ['Counted in public,', 'not estimated.'],
    copy: 'Each number comes from RetroSpeedLab’s public API, read on 3 December 2026. They count work done, not money spent.',
    items: [
      { value: GAMES, label: 'original 8-bit games, written by AI agents' },
      { value: GAMES_FINISHED, label: 'games the AI speedruns from the first level to the last' },
      { value: SEARCH_HOURS, label: 'hours of speedrun search, summed over all games' },
      { value: MAINTAINER_RUNS, label: 'maintainer sessions' },
      { value: MAINTAINER_PULL_REQUESTS, label: 'pull requests opened by the maintainer' },
      { value: MAINTAINER_RESOLVED_ISSUES, label: 'issues resolved by the maintainer' },
      { value: LAB_RUNS, label: 'experiment lab runs on stalled games' },
      { value: LAB_EXPERIMENTS, label: 'lab changes measured as A/B experiments' },
    ],
  },
  agents: {
    eyebrow: 'What the agents do',
    heading: ['Four agents.', 'One job each, hard limits.'],
    copy: 'Every agent runs on an open-source part that other teams can use on their own repositories, servers and data.',
    more: 'On the open-source page',
    items: {
      'repo-steward': {
        group: 'repo-steward · kanso-runner',
        title: 'The maintainer',
        text: 'Works error alerts, the owner’s requests and the implementation plans, one step per session. Claude writes, Codex reviews the exact commit, every check runs, and the change goes up as a pull request that merges only when CI is green. kanso-runner picks the next plan step and keeps each change small and test-first.',
      },
      'ops-gate': {
        group: 'ops-gate',
        title: 'Server actions',
        text: 'The maintainer never gets a shell. It runs allowlisted commands through the gate: reads at once, repairs within a rate limit, and destructive steps only after the owner approves them with a signed, single-use approval.',
      },
      'experimentation-toolkit': {
        group: 'experimentation-toolkit',
        title: 'The experiment lab',
        text: 'When the speedrun search stalls on a game, a lab session proposes a change to how the AI plays it. The change ships as a pull request, and the data platform measures it as an A/B experiment, with sample-ratio checks and corrected p-values, before anyone calls it an improvement.',
      },
      'agentic-data-analyst': {
        group: 'agentic-data-analyst',
        title: 'Ask me anything',
        text: 'Visitors ask about records, games and how the studio works. Claude writes read-only SQL, a second agent reviews it, the docs search cites its pages, and guards cap what every answer may cost. The chat on this website runs on the same library.',
      },
    } satisfies Record<AgentRepository, AgentCopy>,
  },
  control: {
    eyebrow: 'How the owner stays in control',
    heading: ['Agents propose.', 'The owner decides.'],
    copy: `The owner works from one private approval console. Every change to the product goes through a pull request and CI: ${MERGED_PULL_REQUESTS} pull requests merged that way on the first day after the repository went public on 2 December 2026, according to GitHub.`,
    points: [
      { name: 'Pull requests.', text: 'Every change, by an agent or by the owner, is a pull request with tests. It merges only when CI passes and the reviewer approved its exact commit.' },
      { name: 'Approvals.', text: 'Destructive server actions, and changes to the deployment, the CI or the maintainer itself, wait for the owner in the console.' },
      { name: 'Limits.', text: 'The gate’s allowlist, rate limits on every server command and a daily budget on every public answer decide what an agent can do, whatever the model says.' },
    ],
  },
  flow: {
    eyebrow: 'From an alert to a release',
    heading: ['Every change', 'takes the same road.'],
    copy: 'Whether it starts as an error alert, a plan step or the owner’s request, a change is written, reviewed, gated and shipped the same way. Nothing reaches production around CI.',
    ariaLabel: 'How a change reaches RetroSpeedLab: signal, write, review, gate and ship',
    head: 'RetroSpeedLab / change flow',
    operational: 'Running',
    stages: [
      { title: 'Signal', tools: 'Bugsink · plans · owner', result: 'Task picked' },
      { title: 'Write', tools: 'Claude Code · Kanso', result: 'Commit tested' },
      { title: 'Review', tools: 'Codex on the exact commit', result: 'Commit approved' },
      { title: 'Gate', tools: 'CI · approval console', result: '' },
      { title: 'Ship', tools: 'Dokku autodeploy', result: 'Live in minutes' },
    ],
    gateAria: 'Gate: a change ships only when CI passes and, where needed, the owner approved it',
    gatePass: 'green → merge',
    gateFail: 'red ↺ back to the agent',
    foot: ['Self-hosted on Dokku', 'Every change a pull request', 'One human in the loop'],
  },
  gallery: {
    eyebrow: 'Inside the product',
    heading: ['Screens from', 'the running product.'],
    copy: 'What the agents leave behind is ordinary engineering evidence: pull requests, experiment reports and answers with their sources.',
    items: [
      {
        key: 'console',
        label: '01 / Approval console',
        alt: 'The RetroSpeedLab approval console with a proposed server action and its Approve and Deny buttons',
        caption: 'The approval console: a proposed server action waits for the owner to approve or deny it.',
      },
      {
        key: 'pullRequest',
        label: '02 / Pull request',
        alt: 'A merged pull request by the RetroSpeedLab maintainer from its own branch, showing the test it added for the fix',
        caption: 'A maintainer pull request: the fix, its test and the CI checks that let it merge.',
      },
      {
        key: 'experiments',
        label: '03 / Experiments',
        alt: 'A RetroSpeedLab lab run: which agent worked when, and the experiment comparing the searched hours before and after its change',
        caption: 'Every lab change is an A/B experiment; the verdict waits until there is enough data.',
      },
      {
        key: 'ask',
        label: '04 / Ask me anything',
        alt: 'Ask me anything on RetroSpeedLab answering a visitor’s question, with the SQL it ran and the rows it read',
        caption: 'Answers show the reviewed SQL or the pages they come from, so a visitor can check them.',
      },
    ] satisfies ScreenshotCopy[],
  },
  stack: {
    eyebrow: 'The stack',
    heading: ['Self-hosted open source,', 'two servers.'],
    copy: 'RetroSpeedLab runs on a web server and a GPU desktop from 2017. Everything in its repository is MIT licensed.',
    items: [
      { title: 'Agents', text: 'Claude and Codex under Kanso’s engineering standards, with repo-steward, kanso-runner and ops-gate around them.' },
      { title: 'Product', text: 'Python and FastAPI on PostgreSQL, a Vue website and stream overlay, and 24 games on a Pyxel 8-bit console.' },
      { title: 'Speedrun AI', text: 'A search over save states guided by a PPO policy on PyTorch and Stable-Baselines3; every run is verified by replaying it.' },
      { title: 'Data', text: 'Kafka, Spark and Delta Lake, scheduled by Airflow; spark-data-quality gates every write and experimentation-toolkit judges every test.' },
      { title: 'Operations', text: 'Docker and Dokku, Bugsink, Uptime Kuma, Grafana and OpenTelemetry traces, Vaultwarden for secrets and restore-tested backups.' },
      { title: 'Answers', text: 'agentic-data-analyst on Claude Haiku over DuckDB, with a full-text search over the docs and a daily budget.' },
    ],
  },
  takeaways: {
    eyebrow: 'What your company can take from it',
    heading: 'Start with one agent.',
    accent: 'Keep every decision.',
    copy: 'None of this needs a game studio. The same parts fit any team that wants agents to carry real engineering and operations work:',
    items: [
      'An AI maintainer for one repository, working your error alerts and backlog through reviewed pull requests.',
      'Production access for agents through an allowlist, with your approval for anything destructive.',
      'Experiments your team can trust, with the statistics checked before a winner ships.',
      'A self-service assistant over your data and documentation that cites its sources and stays within a budget.',
    ],
    openSource: 'See the open-source parts',
    book: 'Book a call ↗',
    bookAria: 'Book a call about AI agents for your product (opens Calendly in a new tab)',
  },
  book: {
    id: 'book',
    label: 'Book',
    name: 'From Data Scientist to AI Strategist',
    tagline: 'From execution to strategic ownership.',
    description:
      'A practitioner’s guide to the shift AI agents are forcing on data science careers—from producing artifacts to owning the judgment, governance and strategic decisions around them. It lays out a concrete path toward production credibility, executive communication and team leadership, closing with a 90-day plan to start the transition now.',
    highlights: ['Five-exposure diagnostic for production readiness', 'Governance toolkit: feature registries, audits, fairness', 'A 90-day plan to start the transition'],
    imageAlt: 'Cover of "From Data Scientist to AI Strategist" by Dr. Martin Franke',
    store: 'amazon.com',
    read: 'Read it on Amazon',
    buyNow: 'Buy now',
    addToCart: 'Add to cart',
  },
}

const de: typeof en = {
  intro: {
    title: 'KI-Agenten, die ein Produkt betreiben:',
    accent: 'RetroSpeedLab',
    copy: 'Eine Fallstudie darüber, wie KI-Agenten ein laufendes Produkt bauen, betreiben und verbessern, während ein Mensch die Entscheidungen behält. Jeder Teil ist Open Source, jede Aussage auf dieser Seite lässt sich prüfen.',
  },
  problem: {
    factsEyebrow: 'Auf einen Blick',
    facts: [
      { term: 'Produkt', value: 'RetroSpeedLab' },
      { term: 'Was es ist', value: 'Eine KI, die eigene 8-Bit-Spiele baut und sie live speedrunt' },
      { term: 'Agenten', value: 'Maintainer · Serveraktionen · Experimentlabor · Ask me anything' },
      { term: 'Der Mensch', value: 'Ein Inhaber, der in einer Freigabekonsole entscheidet' },
    ],
    statusTerm: 'Status',
    statusValue: 'Live auf Twitch, unbeaufsichtigt in Betrieb',
    eyebrow: 'Das Problem',
    heading: 'Ein Mensch, ein ganzes Produkt, rund um die Uhr.',
    lead: 'RetroSpeedLab ist eine KI, die eigene 8-Bit-Spiele baut und sie live speedrunt, mit Website, Stream, Datenplattform und zwei Servern dahinter. Von Hand betrieben ist das die Arbeit eines kleinen Teams.',
    paragraphs: [
      'Fehler kommen nachts, Festplatten laufen voll, Spiele brauchen neue Versionen, und jede Änderung an der Speedrun-Suche muss gemessen werden, bevor jemand sagen kann, dass sie geholfen hat. Ein einzelner Inhaber kann das nicht alles im Blick behalten. Agenten eine Root-Shell und den Main-Branch zu geben, ist aber auch keine Antwort.',
      'Hinter dieser Fallstudie steht die Frage, die sich viele Unternehmen jetzt stellen: Wie viel der täglichen Entwicklungs- und Betriebsarbeit können KI-Agenten tragen, und wie behält ein Mensch die Kontrolle über das, was sie ändern?',
    ],
    visit: 'RetroSpeedLab besuchen ↗',
    docs: 'Zur Dokumentation ↗',
  },
  activity: {
    eyebrow: 'Aktivität',
    heading: ['Öffentlich gezählt,', 'nicht geschätzt.'],
    copy: 'Jede Zahl stammt aus der öffentlichen API von RetroSpeedLab, abgerufen am 3. Dezember 2026. Sie zählen geleistete Arbeit, kein ausgegebenes Geld.',
    items: [
      { value: GAMES, label: 'eigene 8-Bit-Spiele, geschrieben von KI-Agenten' },
      { value: GAMES_FINISHED, label: 'Spiele, die die KI vom ersten bis zum letzten Level speedrunt' },
      { value: SEARCH_HOURS, label: 'Stunden Speedrun-Suche, summiert über alle Spiele' },
      { value: MAINTAINER_RUNS, label: 'Sitzungen des Maintainers' },
      { value: MAINTAINER_PULL_REQUESTS, label: 'Pull Requests, eröffnet vom Maintainer' },
      { value: MAINTAINER_RESOLVED_ISSUES, label: 'Issues, gelöst vom Maintainer' },
      { value: LAB_RUNS, label: 'Läufe des Experimentlabors bei festgefahrenen Spielen' },
      { value: LAB_EXPERIMENTS, label: 'Änderungen des Labors, gemessen als A/B-Experimente' },
    ],
  },
  agents: {
    eyebrow: 'Was die Agenten tun',
    heading: ['Vier Agenten.', 'Je eine Aufgabe, feste Grenzen.'],
    copy: 'Jeder Agent läuft auf einem Open-Source-Baustein, den andere Teams für eigene Repositories, Server und Daten nutzen können.',
    more: 'Auf der Open-Source-Seite',
    items: {
      'repo-steward': {
        group: 'repo-steward · kanso-runner',
        title: 'Der Maintainer',
        text: 'Bearbeitet Fehlermeldungen, die Anfragen des Inhabers und die Umsetzungspläne, einen Schritt pro Sitzung. Claude schreibt, Codex prüft genau diesen Commit, alle Checks laufen, und die Änderung geht als Pull Request hoch, der nur bei grüner CI gemergt wird. kanso-runner wählt den nächsten Planschritt und hält jede Änderung klein und testgetrieben.',
      },
      'ops-gate': {
        group: 'ops-gate',
        title: 'Serveraktionen',
        text: 'Der Maintainer bekommt nie eine Shell. Er führt freigegebene Befehle über das Gate aus: lesende sofort, Reparaturen innerhalb eines Rate-Limits und destruktive Schritte erst, wenn der Inhaber sie mit einer signierten, einmaligen Freigabe erlaubt.',
      },
      'experimentation-toolkit': {
        group: 'experimentation-toolkit',
        title: 'Das Experimentlabor',
        text: 'Kommt die Speedrun-Suche bei einem Spiel nicht weiter, schlägt eine Laborsitzung eine Änderung daran vor, wie die KI es spielt. Die Änderung kommt als Pull Request, und die Datenplattform misst sie als A/B-Experiment mit Sample-Ratio-Prüfung und korrigierten p-Werten, bevor jemand sie eine Verbesserung nennt.',
      },
      'agentic-data-analyst': {
        group: 'agentic-data-analyst',
        title: 'Ask me anything',
        text: 'Besucher fragen nach Rekorden, Spielen und der Arbeitsweise des Studios. Claude schreibt lesendes SQL, ein zweiter Agent prüft es, die Doku-Suche nennt ihre Seiten, und Schutzregeln begrenzen, was jede Antwort kosten darf. Der Chat auf dieser Website läuft mit derselben Bibliothek.',
      },
    },
  },
  control: {
    eyebrow: 'Wie der Inhaber die Kontrolle behält',
    heading: ['Agenten schlagen vor.', 'Der Inhaber entscheidet.'],
    copy: `Der Inhaber arbeitet in einer privaten Freigabekonsole. Jede Änderung am Produkt läuft über einen Pull Request und die CI: Laut GitHub wurden so ${MERGED_PULL_REQUESTS} Pull Requests am ersten Tag gemergt, nachdem das Repository am 2. Dezember 2026 öffentlich wurde.`,
    points: [
      { name: 'Pull Requests.', text: 'Jede Änderung, ob von einem Agenten oder vom Inhaber, ist ein Pull Request mit Tests. Er wird nur gemergt, wenn die CI besteht und der Reviewer genau diesen Commit freigegeben hat.' },
      { name: 'Freigaben.', text: 'Destruktive Serveraktionen und Änderungen an Deployment, CI oder dem Maintainer selbst warten in der Konsole auf den Inhaber.' },
      { name: 'Grenzen.', text: 'Die Allowlist des Gates, Rate-Limits für jeden Serverbefehl und ein Tagesbudget für jede öffentliche Antwort bestimmen, was ein Agent tun kann, egal was das Modell sagt.' },
    ],
  },
  flow: {
    eyebrow: 'Von der Fehlermeldung zum Release',
    heading: ['Jede Änderung', 'nimmt denselben Weg.'],
    copy: 'Ob sie als Fehlermeldung, als Planschritt oder als Anfrage des Inhabers beginnt: Eine Änderung wird auf dieselbe Weise geschrieben, geprüft, freigegeben und ausgeliefert. Nichts erreicht die Produktion an der CI vorbei.',
    ariaLabel: 'Wie eine Änderung RetroSpeedLab erreicht: Signal, Schreiben, Review, Gate und Auslieferung',
    head: 'RetroSpeedLab / Änderungsweg',
    operational: 'In Betrieb',
    stages: [
      { title: 'Signal', tools: 'Bugsink · Pläne · Inhaber', result: 'Aufgabe gewählt' },
      { title: 'Schreiben', tools: 'Claude Code · Kanso', result: 'Commit getestet' },
      { title: 'Review', tools: 'Codex prüft genau diesen Commit', result: 'Commit freigegeben' },
      { title: 'Gate', tools: 'CI · Freigabekonsole', result: '' },
      { title: 'Ausliefern', tools: 'Dokku-Autodeploy', result: 'In Minuten live' },
    ],
    gateAria: 'Gate: Eine Änderung wird nur ausgeliefert, wenn die CI besteht und der Inhaber sie, wo nötig, freigegeben hat',
    gatePass: 'grün → mergen',
    gateFail: 'rot ↺ zurück zum Agenten',
    foot: ['Selbst gehostet auf Dokku', 'Jede Änderung ein Pull Request', 'Ein Mensch entscheidet'],
  },
  gallery: {
    eyebrow: 'Einblick ins Produkt',
    heading: ['Ansichten aus', 'dem laufenden Produkt.'],
    copy: 'Was die Agenten hinterlassen, sind gewöhnliche Belege aus der Entwicklung: Pull Requests, Experimentberichte und Antworten mit ihren Quellen.',
    items: [
      {
        key: 'console',
        label: '01 / Freigabekonsole',
        alt: 'Die Freigabekonsole von RetroSpeedLab mit einer vorgeschlagenen Serveraktion und den Schaltflächen Approve und Deny',
        caption: 'Die Freigabekonsole: Eine vorgeschlagene Serveraktion wartet, bis der Inhaber sie freigibt oder ablehnt.',
      },
      {
        key: 'pullRequest',
        label: '02 / Pull Request',
        alt: 'Ein gemergter Pull Request des RetroSpeedLab-Maintainers aus seinem eigenen Branch mit dem Test, den er für den Fix hinzugefügt hat',
        caption: 'Ein Pull Request des Maintainers: der Fix, sein Test und die CI-Checks, die ihn mergen lassen.',
      },
      {
        key: 'experiments',
        label: '03 / Experimente',
        alt: 'Ein Laborlauf von RetroSpeedLab: welcher Agent wann arbeitete, und das Experiment, das die Suchstunden vor und nach seiner Änderung vergleicht',
        caption: 'Jede Laboränderung ist ein A/B-Experiment; das Urteil wartet, bis genug Daten da sind.',
      },
      {
        key: 'ask',
        label: '04 / Ask me anything',
        alt: 'Ask me anything auf RetroSpeedLab beantwortet die Frage eines Besuchers, mit dem ausgeführten SQL und den gelesenen Zeilen',
        caption: 'Antworten zeigen das geprüfte SQL oder die Seiten, aus denen sie stammen, damit Besucher sie nachprüfen können.',
      },
    ],
  },
  stack: {
    eyebrow: 'Der Stack',
    heading: ['Selbst gehostetes Open Source,', 'zwei Server.'],
    copy: 'RetroSpeedLab läuft auf einem Webserver und einem GPU-Desktop von 2017. Alles in seinem Repository steht unter MIT-Lizenz.',
    items: [
      { title: 'Agenten', text: 'Claude und Codex unter den Engineering-Standards von Kanso, umgeben von repo-steward, kanso-runner und ops-gate.' },
      { title: 'Produkt', text: 'Python und FastAPI auf PostgreSQL, eine Vue-Website mit Stream-Overlay und 24 Spiele auf einer 8-Bit-Konsole mit Pyxel.' },
      { title: 'Speedrun-KI', text: 'Eine Suche über Save States, gelenkt von einer PPO-Policy auf PyTorch und Stable-Baselines3; jeder Lauf wird durch Wiedergabe verifiziert.' },
      { title: 'Daten', text: 'Kafka, Spark und Delta Lake, geplant mit Airflow; spark-data-quality prüft jeden Schreibvorgang, experimentation-toolkit bewertet jeden Test.' },
      { title: 'Betrieb', text: 'Docker und Dokku, Bugsink, Uptime Kuma, Grafana und OpenTelemetry-Traces, Vaultwarden für Secrets und Backups mit getesteter Wiederherstellung.' },
      { title: 'Antworten', text: 'agentic-data-analyst auf Claude Haiku über DuckDB, mit Volltextsuche über die Doku und einem Tagesbudget.' },
    ],
  },
  takeaways: {
    eyebrow: 'Was Ihr Unternehmen daraus mitnehmen kann',
    heading: 'Mit einem Agenten anfangen.',
    accent: 'Jede Entscheidung behalten.',
    copy: 'Nichts davon braucht ein Spielestudio. Dieselben Bausteine passen zu jedem Team, das Agenten echte Entwicklungs- und Betriebsarbeit übernehmen lassen will:',
    items: [
      'Ein KI-Maintainer für ein Repository, der Ihre Fehlermeldungen und Ihr Backlog über geprüfte Pull Requests abarbeitet.',
      'Produktionszugriff für Agenten über eine Allowlist, mit Ihrer Freigabe für alles Destruktive.',
      'Experimente, denen Ihr Team traut, weil die Statistik geprüft ist, bevor ein Gewinner live geht.',
      'Ein Self-Service-Assistent über Ihre Daten und Dokumentation, der seine Quellen nennt und im Budget bleibt.',
    ],
    openSource: 'Zu den Open-Source-Bausteinen',
    book: 'Termin vereinbaren ↗',
    bookAria: 'Einen Termin zu KI-Agenten für Ihr Produkt vereinbaren (öffnet Calendly in einem neuen Tab)',
  },
  book: {
    id: 'book',
    label: 'Buch',
    name: 'From Data Scientist to AI Strategist',
    tagline: 'Von der Umsetzung zur strategischen Verantwortung.',
    description:
      'Ein Praxisleitfaden zu dem Wandel, den KI-Agenten in Data-Science-Karrieren erzwingen: weg vom Erstellen einzelner Artefakte, hin zur Verantwortung für Urteilsvermögen, Governance und strategische Entscheidungen. Das Buch zeigt einen konkreten Weg zu Glaubwürdigkeit im Produktivbetrieb, zur Kommunikation mit der Geschäftsführung und zur Teamführung – abgerundet durch einen 90-Tage-Plan für den sofortigen Einstieg. Es ist auf Englisch erschienen.',
    highlights: ['Diagnose der Produktionsreife anhand von fünf Kriterien', 'Governance-Toolkit: Feature-Registries, Audits, Fairness', 'Ein 90-Tage-Plan für den Umstieg'],
    imageAlt: 'Cover des Buchs „From Data Scientist to AI Strategist“ von Dr. Martin Franke',
    store: 'amazon.com',
    read: 'Bei Amazon ansehen',
    buyNow: 'Jetzt kaufen',
    addToCart: 'In den Einkaufswagen',
  },
}

export default { en, de } satisfies Localized<typeof en>
