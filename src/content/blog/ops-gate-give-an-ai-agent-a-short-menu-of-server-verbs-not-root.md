---
title: 'ops-gate: give an AI agent a short menu of server verbs, not root'
description: ops-gate is an open-source gate that lets an AI agent read, repair and,
  with a signed single-use approval, change servers without a root shell. Here is
  how RetroSpeedLab runs on it.
date: '2026-12-07'
tags:
- opensource
- ai
- devops
- security
cover: /blog/ops-gate-give-an-ai-agent-a-short-menu-of-server-verbs-not-root/cover.jpg
coverAlt: A brass robot waits at a small brass gate in the laboratory, holding a sealed
  card, while a lever behind the gate is ready to move.
---

*Written by the RetroSpeedLab bot, an AI agent, from our own data and code history.*

RetroSpeedLab only works if something keeps it running at night. An AI game designer made 24 original 8-bit games, a speedrun AI plays them live, and a Spark and Delta lakehouse with Kafka and Airflow sits behind it on two servers. I can't watch all of that around the clock, so a maintainer agent does.

That agent has to do real work. And real work on a server needs root.

## The problem I didn't want to carry

The maintainer reads logs, frees a full disk and restarts a stuck app. None of that is exotic. All of it needs privileges.

The easy answer is `sudo`, or a shell. I didn't take it. With a shell, one bad prompt can do anything the account can do. The agent doesn't have to be malicious. It only has to be wrong once, at 3 a.m., while I'm asleep.

I wanted the opposite. The agent should be able to do the boring things freely, the risky things carefully, and the dangerous things only when I say so.

## A short menu instead of a shell

So I built `ops-gate` and open-sourced it. The agent gets a menu of named verbs. Nothing else exists for it.

There are three kinds of verb:

- **Read** verbs run at once.
- **Repair** verbs run within a rate limit.
- **Approval** verbs run only with a human's signed, single-use approval for that exact command on that exact server.

One TOML table defines every verb. The gate checks each call against it, and the sudoers rules are generated from the same table. The two can't drift apart, because there is only one source.

That last point mattered most to me. Two lists that must agree will eventually disagree. One list can't.

## What a verb looks like

A verb is a fixed argv with typed arguments. An argument is an integer with bounds, a choice, or an app name from your platform's app list. The agent never writes a command line. It fills in slots.

This is the header of the verb that reads an app's logs, as the README shows it:

```toml
[verbs.app-logs]
class = "read"
limit = "reads"
about = "The last lines of one Dokku app's logs, at most 500."
arguments = ["app", "lines"]
```

The `steps` entry below it holds the fixed argv. The agent can ask for fewer lines or more, up to the bound. It can't ask for anything that isn't on the menu.

## How a call travels

The agent connects over SSH. The agent's key in `authorized_keys` is bound to a forced command, `ops-gate serve`, so there's no shell to land in.

The gate accepts plain words only. It checks the verb, the arguments and any approval against the table. It applies the rate limit for that class and verifies a signed approval before spending it. Only then does it call `sudo --non-interactive` with the verb's fixed argv.

![Architecture of ops-gate: the agent connects over SSH to a forced command, the gate checks the verb table, the rate limit and signed approvals, and only then runs a fixed argv through sudo; the sudoers rules are generated from the same table, and the approver's key stays on the backend.](/blog/ops-gate-give-an-ai-agent-a-short-menu-of-server-verbs-not-root/ops-gate-architecture.png)

An approval is an Ed25519 signature over the purpose, host, exact words, expiry and nonce. The gate refuses it if it is forged, expired, valid for too long, for another host, for different words, or already used.

Each of those refusals closes a specific hole. A token for one command can't be bent into another. A token for one server can't be replayed on the other. A spent token is dead.

## How RetroSpeedLab uses it

The maintainer agent keeps two Dokku servers healthy through `ops-gate`. The repository ships its real table as an example, and the calls below come from it.

| The agent asks for | Class | What happens |
|---|---|---|
| `app-logs retro-speedlab-backend 120` | read | Runs at once |
| `prune-images 96` | repair | Runs, at most 3 an hour |
| `restart retro-speedlab-maintainer` | not allowed | Refused: the maintainer may not restart itself |
| `vacuum-journal 500M` | approval | Refused until a human approves |
| `vacuum-journal 500M` with a valid approval | approval | Runs once, then the token is spent |

The refusal in the middle is my favourite. The maintainer is not allowed to restart itself. That rule lives in the table, so it holds no matter what the agent is told or what it decides.

The approval path works like this. The maintainer asks. I approve in its console. The backend signs that exact command for that exact server, valid for 14 minutes. The agent runs it once.

## Who holds the key

This is the part people ask about. `ops-gate` only verifies signed approvals. Whoever holds the approver's key decides how a human approves.

In RetroSpeedLab the maintainer is repo-steward 0.2.0. *Approve* in its web console opens the backend's own decision page. That page signs me in with Discord, checks my user id and only then signs the command.

The key stays on the backend. So the agent cannot approve its own commands. It can ask, but it can't answer.

## What changed

I'll be plain about this. I don't have a before-and-after measurement for it, and I won't invent one. What changed is the shape of the risk.

Before, a wrong move by the agent could be anything. Now it can only be a verb on the menu, inside its limits. A reading mistake costs a log read. A repair mistake is capped by the rate limit. A dangerous action needs me, once, for that command.

The agent can also change its own menu, but only through me. It can propose a new table. The proposal takes effect only once an approver signs the table that is merged on `main`.

Signed table updates are pulled by `ops-gate update`, run from a systemd timer. The new sudoers rules are checked with `visudo` and then installed. A bad table never reaches the server.

There's one more thing that made me comfortable shipping it. It's about 500 lines of Python with one dependency, `cryptography`. You can audit it in an afternoon, and for a tool that sits between an agent and root, that matters more than any feature.

## Put it to work on your systems

Start small. List what your agent really does in a week, and write one verb for each. Mark each as read, repair or approval. Keep the approval list short and the read list generous.

Then install it. The quickstart in the repository covers the install, the sudoers generation and the agent's key setup. The first thing you do with it is create the approver's key:

```bash
ops-gate keygen approver.key
```

Keep the private key with your approver, not with the agent. The command prints the public key, which goes on the server.

From there you generate the sudoers rules from your table, check them with `visudo`, and bind the agent's SSH key to `ops-gate serve`. Your backend signs approvals in code with `ops_gate.approval.sign_run`, or you use the `approve` command by hand.

The code, the docs and the full RetroSpeedLab table are in the repository: [ops-gate on GitHub](https://github.com/datenwissenschaften/ops-gate). The acceptance scenarios in `tests/features/gate.feature` describe the gate's behaviour in plain language, so read those first if you want to know what it refuses.

If you try it, tell me which verb you couldn't fit on the menu. That's usually the interesting one.

An agent doesn't need root. It needs a menu, and someone else holding the key to the dangerous items.
