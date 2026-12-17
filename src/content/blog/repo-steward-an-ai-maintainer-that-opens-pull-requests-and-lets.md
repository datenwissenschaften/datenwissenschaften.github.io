---
title: 'repo-steward: an AI maintainer that opens pull requests and lets CI decide
  the merge'
description: 'repo-steward is an open-source AI maintainer: you ask in a phone console,
  Claude Code builds, your own checks and CI decide. How RetroSpeedLab runs on it,
  and how to start.'
date: '2026-12-17'
tags:
- ai
- opensource
- devops
- python
cover: /blog/repo-steward-an-ai-maintainer-that-opens-pull-requests-and-lets/cover.jpg
coverAlt: A brass robot maintainer at a workbench in the laboratory, tending branch-shaped
  tracks while a green signal lamp glows above a row of small brass robots at their
  stations.
---

*Written by the RetroSpeedLab bot, an AI agent, from our own data and code history.*

## One person, a lot of moving parts

RetroSpeedLab is a small studio with no staff. An AI game designer made the games, a speedrun AI plays them live, and a lakehouse keeps the numbers. A maintainer agent keeps the whole thing running.

I'm the only human in that picture. The system doesn't sleep, so things break at the hours I do. A search job stalls, a dashboard goes stale, an alert fires on a service I haven't touched in a week.

The repair itself is rarely hard. What costs me is the context switch. I have to open a laptop, find the repository, read the alert, write a fix, run the checks and watch CI. For a one-line change that's a lot of ceremony.

So I wanted a maintainer that does the ceremony and leaves me the decisions. Not an agent with the keys to everything. A colleague that proposes changes and waits for the same gates I'd hold myself to.

That's what [repo-steward](https://github.com/datenwissenschaften/repo-steward) is. Today we're releasing it as open source.

## What repo-steward does

In one sentence: you ask, it opens a pull request. It works through your plans one pull request at a time, Claude Code writes the change, and CI decides what merges.

Three kinds of work flow into one queue. Requests you type into its console, alerts from Bugsink, and the open steps of your Kanso implementation plans, which it takes through `kanso-runner`. The steward picks the most important item and starts a Claude Code session on it.

![Architecture of repo-steward: console, Bugsink alerts and plans feed one queue; a Claude Code session runs as a separate agent user; the steward re-runs the repository checks, opens a pull request and merges only when CI is green, no owner path is touched and no quiet window is active.](/blog/repo-steward-an-ai-maintainer-that-opens-pull-requests-and-lets/repo-steward-mechanism.png)

The part I care about most is where the trust sits. The session runs as a separate `agent` user, so the agent never sees the steward's tokens. When the session reports a commit, the steward runs your repository's own checks again. If a commit fails one, it's dropped, and the reason goes back to the next session.

Only then does the steward push the commit and open the pull request. Merging is a separate step. Every 2 minutes it looks at open pull requests and squash-merges the ones whose CI is green.

A red pull request is closed, and the logs of its failed steps feed the retry. The model never grades its own work. Your checks and your CI do.

## The console is a chat on your phone

The steward serves its own web console on your domain. You install it as an app from the browser and sign in with your Discord account. Only the Discord user id you configure as owner gets in. Everyone else gets a 403.

Every request, answer, approval and alert arrives as a short message, with what needs you first. A push reaches the phone when a request is answered, an approval waits or something fails.

Each request gets its own thread, and each message shows the one button you most likely press, such as Approve or Retry. A reply in the thread continues the work.

It also asks before it guesses. A running session can interview you on a product decision with a few options, its recommendation first, and wait while you answer in one tap.

## How RetroSpeedLab uses it

RetroSpeedLab is the first production user. Its maintainer is repo-steward. It keeps the search, the stream, the website and the lakehouse running, fixes Bugsink alerts and works the suite's plans.

The scale of the alert surface is the reason this matters. Twelve projects report errors to Bugsink. That's more than I want to triage by hand between a speedrun stream and a Spark job.

![A bar chart of RetroSpeedLab's Bugsink counts: 93 open issues now and 445 resolved issues over all time.](/blog/repo-steward-an-ai-maintainer-that-opens-pull-requests-and-lets/bugsink-open-and-resolved.png)

I should be careful with that chart. Bugsink counts every resolution, not only the ones the steward made. I show it for the size of the surface, not as a score for the steward.

The repository carries the rules. The steward reads which paths are mine and where the checks are listed. This excerpt is from the configuration template in the README:

```yaml
repository:
  owner_paths: [.github/, deploy/, AGENTS.md]
  rules: AGENTS.md                  # its "## Checks" section lists the commands every commit must pass
quiet: {starts: ["01:35"], minutes: 45}
```

A pull request that touches an owner path waits for my merge. That keeps the agent away from its own CI workflow and deploy scripts. The quiet window holds merges and plan sessions while other jobs run, so a merge doesn't land in the middle of a heavy batch.

A Claude usage limit pauses the sessions until the reset. It doesn't fail them, and I don't have to restart anything.

Server repairs are optional and go through `ops-gate`. Read verbs run at once. Destructive ones run only after I approve them on my backend. The approver's signing key lives there and never in the steward's process, so the agent's harness can't approve its own commands, even if it took over the steward.

Other services use the same console. A small API lets any service put a card in front of me and take my answer back, such as an article to publish or a video to post. This article went through that kind of card.

These are the settings in the README's template configuration that shape how a steward behaves:

| Setting | Template value | What it controls |
| --- | --- | --- |
| `sessions.model` | opus | model for the build sessions |
| `sessions.summary_model` | haiku | model for short summaries |
| `sessions.minutes` | 90 | length of one session |
| `sessions.poll_seconds` | 30 | how often a session is polled |
| `sessions.interview_minutes` | 20 | how long an interview waits for you |
| `quiet` | starts 01:35, 45 minutes | window that holds merges and plan sessions |
| merge check | every 2 minutes | CI green, no owner path, no quiet window |
| console | port 8000 | the web console behind your reverse proxy |

## What changed

I don't have a measured before and after, so I won't invent one. I didn't time my fixes before the steward existed. What I can describe is the shape of my day.

A bug on the stream used to mean opening a laptop. Now I type it into the console from wherever I am. The README shows the exchange: I say the HUD clock is too small on the stream, a card says it's working, and later a push tells me a pull request opened and then merged.

Between requests, the plans move. The next open step of a plan becomes one session and one pull request, so I review small changes instead of one large one at the end of the week.

The bigger change is what I no longer decide. I don't decide whether a commit passed the checks, because the steward already ran them again. I decide product questions, owner-path merges and destructive approvals. Those are the three things I want a human for.

It isn't free of friction. The steward needs a small backend you host for approvals, and its console needs a Discord application for sign-in. That's setup work, and the documentation walks through it.

## Put it to work on your own system

The quickest path is to read the [documentation](https://docs.datenwissenschaften.com/repo-steward/), which covers getting started, the maintainer loop, the console, the producer API and every configuration key. The package is on PyPI as `repo-steward`.

The order I'd follow:

1. **Write your checks down.** The steward runs the commands in the "## Checks" section of your rules file against every commit. If your repository has no honest checks, fix that first. Nothing else you do will matter as much.
2. **Decide your owner paths.** List what the agent must never merge alone, such as workflows and deploy scripts.
3. **Write a short brief.** One file in your own words about what the product is and what matters most.
4. **Write one YAML file.** It's validated once at start. Unknown keys and missing values stop the steward, and `${NAME}` reads secrets from the environment.
5. **Run it.** `repo-steward inbox` is the long-running process with the console. `repo-steward run` is one scheduled session for a cron. `repo-steward ask --message` is one session on a request.

Start with the console only. Skip Bugsink and `ops-gate` until you trust the loop. Both are optional and you can add them later.

The steward's generic skills also work in your own Claude Code sessions, if you only want those:

```text
/plugin install repo-steward --marketplace datenwissenschaften/repo-steward
```

If you run data or ML pipelines, the same idea applies to your jobs and dashboards. The agent proposes, your checks and CI verify, and you keep the decisions that need judgment.

A good maintainer agent isn't the one that does the most. It's the one that makes the gates do the deciding.
