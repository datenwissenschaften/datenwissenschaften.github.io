import type { Localized } from '../i18n'
import analystBanner from '../assets/img/open-source/agentic-data-analyst.webp'
import experimentationBanner from '../assets/img/open-source/experimentation-toolkit.webp'
import kansoBanner from '../assets/img/open-source/kanso.webp'
import opsGateBanner from '../assets/img/open-source/ops-gate.webp'
import stewardBanner from '../assets/img/open-source/repo-steward.webp'
import suiteBanner from '../assets/img/open-source/retro-speedlab-suite.webp'
import dataQualityBanner from '../assets/img/open-source/spark-data-quality.webp'

const GITHUB = 'https://github.com/datenwissenschaften'
const PYPI = 'https://pypi.org/project'
const DOCS = 'https://docs.datenwissenschaften.com'

// The banners are 1280 × 512. A link is null until the repository has one.
export const repositories = [
  { name: 'retro-speedlab-suite', banner: suiteBanner, pypi: null, docs: 'https://docs.retrospeedlab.com/' },
  { name: 'kanso', banner: kansoBanner, pypi: `${PYPI}/kanso-runner/`, docs: `${DOCS}/kanso/` },
  { name: 'repo-steward', banner: stewardBanner, pypi: `${PYPI}/repo-steward/`, docs: `${DOCS}/repo-steward/` },
  {
    name: 'experimentation-toolkit',
    banner: experimentationBanner,
    pypi: `${PYPI}/experimentation-toolkit/`,
    docs: `${DOCS}/experimentation-toolkit/`,
  },
  { name: 'ops-gate', banner: opsGateBanner, pypi: `${PYPI}/ops-gate/`, docs: `${DOCS}/ops-gate/` },
  { name: 'agentic-data-analyst', banner: analystBanner, pypi: `${PYPI}/agentic-data-analyst/`, docs: `${DOCS}/agentic-data-analyst/` },
  {
    name: 'spark-data-quality',
    banner: dataQualityBanner,
    pypi: `${PYPI}/pyspark-data-quality/`,
    docs: `${GITHUB}/spark-data-quality/blob/main/docs/architecture.md`,
  },
] as const

type RepositoryName = (typeof repositories)[number]['name']

interface RepositoryCopy {
  group: string
  value: string
  text: string
  usage: string
  imageAlt: string
}

const en = {
  intro: {
    title: 'Open source',
    accent: 'from RetroSpeedLab',
    copy: 'RetroSpeedLab is a game studio run by AI agents. Each repository below is a part of it, built so other teams can use it. They hold no client code or data.',
  },
  repos: {
    eyebrow: 'Seven repositories, one studio',
    heading: ['One studio uses them.', 'Your team can too.'],
    copy: 'Each part solves one problem a team meets once agents start changing code, servers and data: how they work, who reviews them, what they may touch and which numbers they may trust.',
    usage: 'In RetroSpeedLab',
    links: { github: 'GitHub', pypi: 'PyPI', docs: 'Docs' },
    linksLabel: (name: string) => `${name} links`,
    allRepos: 'All repositories on GitHub ↗',
    visitLab: 'Visit RetroSpeedLab ↗',
    items: {
      'retro-speedlab-suite': {
        group: 'The product',
        value: 'A whole product run by agents, open to inspect.',
        text: 'Games, speedrun AI, website, stream, data platform and the automated developers, in one public monorepo.',
        usage: 'It is RetroSpeedLab: agents wrote its 24 original 8-bit games, an AI speedruns them live on Twitch, and automated developers fix, review and merge the code while the owner decides in an approval console.',
        imageAlt: 'Robots at work in a pixel-art game studio, drawing levels, playing an arcade cabinet and filming, while a human relaxes on the sofa',
      },
      kanso: {
        group: 'Engineering standards',
        value: 'Agent changes that stay small, tested and reviewable.',
        text: 'Engineering standards for coding agents such as Claude Code, Codex and Copilot. kanso-runner works an implementation plan one pull request per step.',
        usage: 'Every agent that changes the suite works test-first under Kanso, and its maintainer picks the next plan step with kanso-runner.',
        imageAlt: 'A robot rakes a zen garden into clean lines while stepping stones cross the pond to a lantern with a ticked checklist',
      },
      'repo-steward': {
        group: 'AI maintainer',
        value: 'A repository that maintains itself while a human decides.',
        text: 'An AI maintainer harness: requests arrive from an approval console, Claude Code writes, Codex reviews the exact commit, and only a green, approved pull request merges.',
        usage: 'The maintainer runs on it: it keeps the search, the stream, the website and the lakehouse running, fixes error alerts and works the suite’s plans.',
        imageAlt: 'Two AI maintainers at a workbench: one tends the branches, the other reviews and gives a thumbs up, and the CI light is green',
      },
      'experimentation-toolkit': {
        group: 'Experimentation',
        value: 'Decisions on evidence, not on a lucky p-value.',
        text: 'Typed A/B test statistics with sample-ratio checks, inference, multiple-testing correction and power, plus an MCP server and skills so agents plan, judge and explain tests.',
        usage: 'It decides the studio’s experiments: music takes, buttons and copy on the site, stream titles, and how the speedrun search splits its workers.',
        imageAlt: 'A robot holds up cartridges A and B; the scoreboard crowns A, A ships through the door and B goes to recycling',
      },
      'ops-gate': {
        group: 'Production access',
        value: 'Agents repair production without a root shell.',
        text: 'Allowlisted root commands for agents: reads run at once, repairs within a rate limit, and destructive steps only with a human’s signed, single-use approval.',
        usage: 'The maintainer keeps the servers healthy through it, and the owner approves destructive steps in the approval console.',
        imageAlt: 'An AI agent waits at a gate that opens only for a signed approval',
      },
      'agentic-data-analyst': {
        group: 'Analytics agent',
        value: 'Self-service analytics without handing a model the data.',
        text: 'Questions in plain language: Claude writes read-only SQL, a second agent reviews it, and DuckDB runs it within guards and a daily budget.',
        usage: 'It powers “Ask me anything” on the RetroSpeedLab site, docs and stream, and the chat on this site.',
        imageAlt: 'A robot detective at a desk answers a visitor’s question while a second robot checks the answer and a coin jar keeps the costs',
      },
      'spark-data-quality': {
        group: 'Data quality',
        value: 'Bad rows stop at the gate, not in the dashboard.',
        text: 'Typed data-quality checks for PySpark DataFrames: one Spark action per suite, and a report with the number of bad rows that you can keep as JSON.',
        usage: 'It gates every write to the lakehouse’s Delta tables, and rows that fail are never written.',
        imageAlt: 'A robot inspector at a scanner gate lets clean data blocks pass to the data lake and sets a cracked one aside',
      },
    } satisfies Record<RepositoryName, RepositoryCopy>,
  },
  cta: {
    eyebrow: 'Agents for your repositories and data',
    title: ['Start small.', 'Keep control.'],
    linkLabel: 'Get in touch',
  },
}

const de: typeof en = {
  intro: {
    title: 'Open Source',
    accent: 'aus RetroSpeedLab',
    copy: 'RetroSpeedLab ist ein Spielestudio, das von KI-Agenten betrieben wird. Jedes Repository auf dieser Seite ist ein Teil davon und so gebaut, dass andere Teams es nutzen können. Kundencode oder Kundendaten enthalten sie nicht.',
  },
  repos: {
    eyebrow: 'Sieben Repositories, ein Studio',
    heading: ['Ein Studio nutzt sie.', 'Ihr Team kann es auch.'],
    copy: 'Jeder Teil löst ein Problem, das ein Team trifft, sobald Agenten Code, Server und Daten ändern: wie sie arbeiten, wer sie prüft, was sie anfassen dürfen und welchen Zahlen sie trauen können.',
    usage: 'In RetroSpeedLab',
    links: { github: 'GitHub', pypi: 'PyPI', docs: 'Doku' },
    linksLabel: (name: string) => `Links zu ${name}`,
    allRepos: 'Alle Repositories auf GitHub ↗',
    visitLab: 'RetroSpeedLab besuchen ↗',
    items: {
      'retro-speedlab-suite': {
        group: 'Das Produkt',
        value: 'Ein ganzes Produkt, betrieben von Agenten und offen einsehbar.',
        text: 'Spiele, Speedrun-KI, Website, Stream, Datenplattform und die automatisierten Entwickler in einem öffentlichen Monorepo.',
        usage: 'Es ist RetroSpeedLab: Agenten haben die 24 eigenen 8-Bit-Spiele geschrieben, eine KI speedrunt sie live auf Twitch, und automatisierte Entwickler beheben, prüfen und mergen den Code, während der Inhaber in einer Freigabekonsole entscheidet.',
        imageAlt: 'Roboter bei der Arbeit in einem Pixel-Art-Spielestudio: Sie zeichnen Level, spielen an einem Arcade-Automaten und filmen, während ein Mensch auf dem Sofa entspannt',
      },
      kanso: {
        group: 'Engineering-Standards',
        value: 'Änderungen von Agenten bleiben klein, getestet und prüfbar.',
        text: 'Engineering-Standards für Coding-Agenten wie Claude Code, Codex und Copilot. kanso-runner arbeitet einen Umsetzungsplan Schritt für Schritt ab, mit einem Pull Request je Schritt.',
        usage: 'Jeder Agent, der die Suite ändert, arbeitet unter Kanso testgetrieben, und der Maintainer wählt den nächsten Planschritt mit kanso-runner.',
        imageAlt: 'Ein Roboter recht einen Zen-Garten in klare Linien, während Trittsteine über den Teich zu einer Laterne mit abgehakter Checkliste führen',
      },
      'repo-steward': {
        group: 'KI-Maintainer',
        value: 'Ein Repository, das sich selbst pflegt, während ein Mensch entscheidet.',
        text: 'Ein Harness für einen KI-Maintainer: Anfragen kommen aus einer Freigabekonsole, Claude Code schreibt, Codex prüft genau diesen Commit, und nur ein grüner, freigegebener Pull Request wird gemergt.',
        usage: 'Der Maintainer läuft darauf: Er hält Suche, Stream, Website und Lakehouse am Laufen, behebt Fehlermeldungen und arbeitet die Pläne der Suite ab.',
        imageAlt: 'Zwei KI-Maintainer an einer Werkbank: Einer pflegt die Branches, der andere prüft und zeigt den Daumen hoch, und das CI-Licht ist grün',
      },
      'experimentation-toolkit': {
        group: 'Experimente',
        value: 'Entscheidungen auf Basis von Belegen, nicht eines glücklichen p-Werts.',
        text: 'Typisierte Statistik für A/B-Tests mit Sample-Ratio-Prüfung, Inferenz, Korrektur für multiples Testen und Poweranalyse, dazu ein MCP-Server und Skills, mit denen Agenten Tests planen, bewerten und erklären.',
        usage: 'Es entscheidet die Experimente des Studios: Musikvarianten, Buttons und Texte der Website, Stream-Titel und wie die Speedrun-Suche ihre Worker aufteilt.',
        imageAlt: 'Ein Roboter hält die Module A und B hoch; die Anzeigetafel krönt A, A geht zur Tür hinaus und B ins Recycling',
      },
      'ops-gate': {
        group: 'Produktionszugriff',
        value: 'Agenten reparieren die Produktion ohne Root-Shell.',
        text: 'Freigegebene Root-Befehle für Agenten: Lesende laufen sofort, Reparaturen innerhalb eines Rate-Limits und destruktive Schritte nur mit der signierten, einmaligen Freigabe eines Menschen.',
        usage: 'Der Maintainer hält die Server darüber gesund, und der Inhaber gibt destruktive Schritte in der Freigabekonsole frei.',
        imageAlt: 'Ein KI-Agent wartet an einem Tor, das sich nur mit einer signierten Freigabe öffnet',
      },
      'agentic-data-analyst': {
        group: 'Analytics-Agent',
        value: 'Self-Service-Analytics, ohne einem Modell die Daten zu überlassen.',
        text: 'Fragen in normaler Sprache: Claude schreibt lesendes SQL, ein zweiter Agent prüft es, und DuckDB führt es innerhalb fester Schutzregeln und eines Tagesbudgets aus.',
        usage: 'Es beantwortet „Ask me anything“ auf der RetroSpeedLab-Website, in den Docs und im Stream, und den Chat auf dieser Website.',
        imageAlt: 'Ein Roboter-Detektiv am Schreibtisch beantwortet die Frage eines Besuchers, während ein zweiter Roboter die Antwort prüft und eine Spardose die Kosten im Blick behält',
      },
      'spark-data-quality': {
        group: 'Datenqualität',
        value: 'Fehlerhafte Zeilen stoppen am Tor, nicht erst im Dashboard.',
        text: 'Typisierte Prüfungen der Datenqualität für PySpark-DataFrames: eine Spark-Aktion je Suite und ein Bericht mit der Zahl fehlerhafter Zeilen, den Sie als JSON aufbewahren können.',
        usage: 'Es prüft jeden Schreibvorgang in die Delta-Tabellen des Lakehouse, und Zeilen, die durchfallen, werden nie geschrieben.',
        imageAlt: 'Ein Roboter-Prüfer an einem Scanner-Tor lässt saubere Datenblöcke in den Data Lake und legt einen beschädigten beiseite',
      },
    },
  },
  cta: {
    eyebrow: 'Agenten für Ihre Repositories und Daten',
    title: ['Klein anfangen.', 'Kontrolle behalten.'],
    linkLabel: 'Kontakt aufnehmen',
  },
}

export default { en, de } satisfies Localized<typeof en>
