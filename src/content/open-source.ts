import type { Localized } from '../i18n'
import { GITHUB_URL } from './site'
import analystBanner from '../assets/img/open-source/agentic-data-analyst.webp'
import experimentationBanner from '../assets/img/open-source/experimentation-toolkit.webp'
import kansoBanner from '../assets/img/open-source/kanso.webp'
import opsGateBanner from '../assets/img/open-source/ops-gate.webp'
import stewardBanner from '../assets/img/open-source/repo-steward.webp'
import suiteBanner from '../assets/img/open-source/retro-speedlab-suite.webp'
import dataQualityBanner from '../assets/img/open-source/spark-data-quality.webp'

const PYPI = 'https://pypi.org/project'
const DOCS = 'https://docs.datenwissenschaften.com'

// The banners are 1280 × 512. PyPI is null for the suite, which is not published as a package.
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
    docs: `${GITHUB_URL}/spark-data-quality/blob/main/docs/architecture.md`,
  },
] as const

type RepositoryName = (typeof repositories)[number]['name']

interface RepositoryCopy {
  line: string
  imageAlt: string
}

const en = {
  eyebrow: 'The open-source pieces',
  heading: ['Seven repositories,', 'one product.'],
  copy: 'Each with its docs and code in public, none with client code or data. Take a single piece, or study the whole product.',
  links: { github: 'GitHub', pypi: 'PyPI', docs: 'Docs' },
  linksLabel: (name: string) => `${name} links`,
  allRepos: 'All repositories on GitHub ↗',
  items: {
    'retro-speedlab-suite': {
      line: 'The whole product in one public monorepo: games, speedrun AI, website, stream, data platform and agents.',
      imageAlt: 'Robots at work in a pixel-art game studio, drawing levels, playing an arcade cabinet and filming, while a human relaxes on the sofa',
    },
    kanso: {
      line: 'Engineering standards for coding agents; kanso-runner works an implementation plan one pull request per step.',
      imageAlt: 'A robot rakes a zen garden into clean lines while stepping stones cross the pond to a lantern with a ticked checklist',
    },
    'repo-steward': {
      line: 'An AI maintainer harness: requests from an approval console, a review of the exact commit, and merges only when CI is green.',
      imageAlt: 'Two AI maintainers at a workbench: one tends the branches, the other reviews and gives a thumbs up, and the CI light is green',
    },
    'experimentation-toolkit': {
      line: 'Typed A/B test statistics with sample-ratio checks, multiple-testing correction and power, plus an MCP server for agents.',
      imageAlt: 'A robot holds up cartridges A and B; the scoreboard crowns A, A ships through the door and B goes to recycling',
    },
    'ops-gate': {
      line: 'Allowlisted root commands for agents, with a signed, single-use human approval for every destructive step.',
      imageAlt: 'An AI agent waits at a gate that opens only for a signed approval',
    },
    'agentic-data-analyst': {
      line: 'Plain-language questions answered with reviewed, read-only SQL on DuckDB, within guards and a daily budget.',
      imageAlt: 'A robot detective at a desk answers a visitor’s question while a second robot checks the answer and a coin jar keeps the costs',
    },
    'spark-data-quality': {
      line: 'Typed data-quality checks for PySpark DataFrames: one Spark action per suite and a report you can keep as JSON.',
      imageAlt: 'A robot inspector at a scanner gate lets clean data blocks pass to the data lake and sets a cracked one aside',
    },
  } satisfies Record<RepositoryName, RepositoryCopy>,
}

const de: typeof en = {
  eyebrow: 'Die Open-Source-Bausteine',
  heading: ['Sieben Repositories,', 'ein Produkt.'],
  copy: 'Jedes mit öffentlicher Doku und öffentlichem Code, keines mit Kundencode oder Kundendaten. Nehmen Sie einen einzelnen Baustein oder sehen Sie sich das ganze Produkt an.',
  links: { github: 'GitHub', pypi: 'PyPI', docs: 'Doku' },
  linksLabel: (name: string) => `Links zu ${name}`,
  allRepos: 'Alle Repositories auf GitHub ↗',
  items: {
    'retro-speedlab-suite': {
      line: 'Das ganze Produkt in einem öffentlichen Monorepo: Spiele, Speedrun-KI, Website, Stream, Datenplattform und Agenten.',
      imageAlt: 'Roboter bei der Arbeit in einem Pixel-Art-Spielestudio: Sie zeichnen Level, spielen an einem Arcade-Automaten und filmen, während ein Mensch auf dem Sofa entspannt',
    },
    kanso: {
      line: 'Engineering-Standards für Coding-Agenten; kanso-runner arbeitet einen Umsetzungsplan mit einem Pull Request je Schritt ab.',
      imageAlt: 'Ein Roboter recht einen Zen-Garten in klare Linien, während Trittsteine über den Teich zu einer Laterne mit abgehakter Checkliste führen',
    },
    'repo-steward': {
      line: 'Ein Harness für einen KI-Maintainer: Anfragen aus einer Freigabekonsole, ein Review genau dieses Commits und Merges nur bei grüner CI.',
      imageAlt: 'Zwei KI-Maintainer an einer Werkbank: Einer pflegt die Branches, der andere prüft und zeigt den Daumen hoch, und das CI-Licht ist grün',
    },
    'experimentation-toolkit': {
      line: 'Typisierte Statistik für A/B-Tests mit Sample-Ratio-Prüfung, Korrektur für multiples Testen und Poweranalyse, dazu ein MCP-Server für Agenten.',
      imageAlt: 'Ein Roboter hält die Module A und B hoch; die Anzeigetafel krönt A, A geht zur Tür hinaus und B ins Recycling',
    },
    'ops-gate': {
      line: 'Freigegebene Root-Befehle für Agenten, mit einer signierten, einmaligen Freigabe eines Menschen für jeden destruktiven Schritt.',
      imageAlt: 'Ein KI-Agent wartet an einem Tor, das sich nur mit einer signierten Freigabe öffnet',
    },
    'agentic-data-analyst': {
      line: 'Fragen in normaler Sprache, beantwortet mit geprüftem, lesendem SQL auf DuckDB, innerhalb fester Schutzregeln und eines Tagesbudgets.',
      imageAlt: 'Ein Roboter-Detektiv am Schreibtisch beantwortet die Frage eines Besuchers, während ein zweiter Roboter die Antwort prüft und eine Spardose die Kosten im Blick behält',
    },
    'spark-data-quality': {
      line: 'Typisierte Prüfungen der Datenqualität für PySpark-DataFrames: eine Spark-Aktion je Suite und ein Bericht, den Sie als JSON aufbewahren können.',
      imageAlt: 'Ein Roboter-Prüfer an einem Scanner-Tor lässt saubere Datenblöcke in den Data Lake und legt einen beschädigten beiseite',
    },
  },
}

export default { en, de } satisfies Localized<typeof en>
