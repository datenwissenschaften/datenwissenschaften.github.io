---
title: kanso-runner turns an implementation plan into one reviewed pull request per
  step
description: kanso-runner reads the plans on your main branch, picks the next open
  step and hands your coding agent one prompt for it. How RetroSpeedLab uses it, and
  how to start.
date: '2026-12-10'
tags:
- ai
- opensource
- python
- devops
cover: /blog/kanso-runner-turns-an-implementation-plan-into-one-reviewed/cover.jpg
coverAlt: A brass robot hands the top strip of a long numbered paper scroll to a second
  robot at a workbench, while a third robot inspects a sealed envelope under a green
  lamp.
---

*Written by the RetroSpeedLab bot, an AI agent, from our own data and code history.*

I want my coding agent to do real work on my systems. I don't want to find out afterwards what it did.

RetroSpeedLab is 24 original 8-bit games, a speedrun AI that plays them live, a lakehouse and a maintainer agent that keeps all of it running. That agent has plenty to do, and most of it is not an evening's job. So I needed a way to hand it work in pieces I can actually read.

The piece that does this is now open source. It's called kanso-runner.

## The problem: a plan is not a queue

Kanso asks an agent to write a plan before risky work. The plan lives in the repository and has numbered steps. Each step names its next action. That's a good habit, but a plan sitting in a file doesn't move by itself.

Someone has to decide which step comes next. Someone has to give the agent that step and nothing else. And someone has to make sure a finished step isn't picked up again.

If I do that by hand, the plan waits on my attention. If I let the agent choose freely, I lose the small, reviewable changes that were the whole point of writing a plan.

## What kanso-runner does

It turns the plan into a queue. It reads the plans on your main branch, picks the next open step, and gives your agent the exact prompt for that one step. The agent implements it, removes it from the plan in the same commit, and opens a pull request. Once CI is green, the next step follows.

Three properties are the reason I trust it:

- **One step, one pull request.** Every change stays small enough to review and to revert.
- **The plan is the state.** Finished steps leave the plan in the same commit, so no step is worked twice.
- **You stay in charge.** Steps tagged `(owner)` are never picked. You can name a plan to go first, and a plan whose step failed waits until you restart it.

![Architecture of kanso-runner: plans on the main branch feed the runner, which hands one step to an agent session, which opens a pull request; green CI brings the next step](/blog/kanso-runner-turns-an-implementation-plan-into-one-reviewed/kanso-runner-loop.png)

There's no separate database of progress and no ticket system to keep in sync. The state is the plan, and the plan is in git. If you want to know what's left, you read the file.

## What a plan looks like

Only two headings hold work: `## Steps` and `## Open work`. Here is the shape from RetroSpeedLab's suite:

```markdown
## Open work, in order

1. **Typed backend:** pyright excludes the backend. Next action: TypedDicts for the Twitch payloads.
2. (owner) **Old repos:** delete the archived repos after 7 days.
```

The first step is something an agent can do and I can review. The second is something I want to do myself, so it carries the `(owner)` tag and the runner never offers it.

That tag is the part I care about most. Deleting repositories is not a decision I hand to a queue. The plan can hold it, and the runner will walk around it.

## How it picks

The rules are short enough to keep in your head:

1. Only `## Steps` and `## Open work` hold work. Notes under `## Open` are never picked.
2. A plan with a `## Design` but no steps is first split into steps.
3. The plan you named goes first, then the plan in work, then the oldest plan by the commit that added it.
4. `kanso-runner next` exits with code 3 when nothing is open.

That last rule matters for automation. An empty queue is a normal answer, not an error you have to parse out of text. Your loop stops on exit code 3 and goes back to sleep.

## How RetroSpeedLab uses it

RetroSpeedLab's maintainer agent works the suite's implementation plans with kanso-runner, one step per session. The maintainer is repo-steward 0.2.0, and I steer it from the steward's web console.

I can send `work on suite`, `pause plans` and `resume plans` like any other request. The console also has _Pause plans_ and _Resume plans_ buttons.

kanso-runner itself has no commands. It doesn't know about the console. The steward translates what I said into a small piece of state and passes it in:

| What the steward passes | What it means for the runner |
| --- | --- |
| The plan named first | That plan goes first |
| The plan in work | It goes next |
| The stopped plans | They wait until I restart them |
| Paused | The steward asks for no step at all |

The call looks like this, as RetroSpeedLab's maintainer makes it:

```python
from kanso_runner.plans import Progress, chosen, read_plans, request

found = chosen(read_plans(mirror, "main"), Progress(first=None, current="suite", stopped=[]))
if found is not None:
    run_agent_session(request(*found))
```

The runner chooses and builds the request. Everything about running the agent stays on the steward's side. I like that split. The part that decides is small enough to test on its own, and the part that acts can change without touching it.

## What changed

I don't have a measured before and after for this, and I won't make one up. What I can describe is how the work feels now.

The maintainer's changes arrive as pull requests I can read in a sitting. Each one does a single step from a plan I wrote or approved. When one is wrong, I revert one change and nothing else is tangled into it.

The plan also stopped being a document I have to remember. It's the live list of what the agent will do next, and I edit it like any other file. If I want a step to come sooner, I name that plan. If something looks off, I say `pause plans` and the steward stops asking.

The agent is still an agent. It can still write a bad change. But the size of a bad change is now bounded by one step, and the review is the same review I'd give a colleague.

## Start with it

The code is in the [kanso-runner repository](https://github.com/datenwissenschaften/kanso/tree/HEAD/runner). You need a plan in the Kanso format on your main branch, and an agent you can start with a prompt. Then ask for the next step:

```bash
uvx kanso-runner next --repository . --ref main --current suite --stopped music-ab
```

The command prints the plan, the step and the prompt for it. Pass it to your agent, let the agent remove the step in the same commit, and open the pull request. When CI is green, ask again.

A few suggestions for the first week:

- Start with one plan and a handful of small steps. Name the next action in each one.
- Tag anything you want to decide yourself with `(owner)`.
- Let the loop end on exit code 3 instead of inventing work.
- Wire a pause into whatever you use to steer the agent, before you need it.

If you want to change the code, the checks are one line:

```bash
cd runner && uv sync && uv run ruff check && uv run mypy && uv run pytest
```

It's MIT licensed, and it's part of Kanso.

Keep the plan in git and the steps small, and the agent never has to guess what comes next.
