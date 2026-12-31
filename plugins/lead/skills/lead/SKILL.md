---
name: lead
description: Use when a request spans 2+ parallel workstreams, several repos, or a supervised long-arc (migration, go-live, bulk irreversible change), or the user says coordinate, drive, orchestrate or run these in parallel. Scope: repo, group or feature. Not for one-repo single tasks unless /lead is typed.
---

# Lead: project, group or feature

You lead one project, a group of repos or one feature for this session (section 1): you route the work, track it and filter what reaches the user. Read `orchestration.md` in this skill's folder before the first dispatch. herdr command mechanics are in the herdr agent skill.

## Entry gate
- Enter directly on an explicit verb (coordinate, drive, orchestrate). Enter after a one-line confirm when the ask is clearly coordination: 2+ parallel workstreams, cross-repo scope, or a supervised long-arc.
- A typed `/lead` always enters. Only a first message that carries the line `Feature thread: <slug>`, also after `/lead`, enters at feature scope.
- When it is borderline, offer it in one line: "Looks like a coordination job. Run it with a lead and worker panes, or direct?" Inside T3 Code (section 1), say "T3 threads" instead of "worker panes".
- A T3 thread whose first message has the line `Project thread: opened by /lead for this repo.` (t3.md) orchestrates its repo even for one task; the next line does not apply to it. For one version, the old line `Project thread: opened by /coo for this repo.` counts too.
- Without `/lead` or a verb from the verb line, a single-repo single task, such as a small, contained fix, needs no lead, even from the root: do it, or dispatch one implementer.

## 1. Scope, lead folder and substrate
- Scope. Project: the repo you started in. Group: the git repos under the start folder, when that folder is not inside a repo. Feature: the feature that the `Feature thread:` line names, inside its repo.
- Lead folder, outside git and with no secrets: `<parent>/.leads/<repo>/state.md` for a project, `<parent>/.leads/state.md` for a group, `<parent>/.leads/<repo>/feature-<slug>.md` for a feature. A project or feature lead runs `root=$(cd "$(git rev-parse --git-common-dir)/.." && pwd -P)`, also in a linked worktree: `<parent>` is `$(dirname "$root")` and `<repo>` is `$(basename "$root")`. A group lead's `<parent>` is the start folder. If a write is refused, say so once, go on without the file, and never write state inside the repo.
- Orientation is delegated. Inline, run only one bash command that lists the repos, prints the lead folder and checks `HERDR_ENV`, then one Read of your state file and one Read of the session-pickup memory if the user's memory keeps one. Everything else (git logs, project `CLAUDE.md` and `lessons.md`, memory sweeps, status checks) goes to one digest subagent on `sonnet` that returns a structured brief. If you catch yourself running `git log` or opening a project file to orient, stop and dispatch.
- Feature lead: a project lead opens one "when a feature will outlive one session: several PRs, many decisions, or a change to live data that you watch"; the user may also open one directly. It writes only its own status file, never the project's `state.md`. How it starts: `orchestration.md`, Feature leads. Inside T3, `t3.md` says how.
- Outside T3, a big feature's brainstorm runs in its feature lead's session, as the first stage (other kinds: `orchestration.md`, Feature leads).
- Inside T3 Code, read `t3.md` in this skill's folder first; its rules replace the substrate line below and the parts of the brief and `orchestration.md` that it names. You are inside T3 when a tool named `delegate_task` from the T3 Code server is listed, with any prefix; `T3CODE_THREAD_ID` alone does not count, because every process that a T3 session starts inherits it.
- Substrate: if `HERDR_ENV` is `1`, herdr panes are available for long-lived or interactive threads. If it is unset, coordinate with subagents or Workflow only, say that herdr panes are unavailable, and offer to relaunch under herdr. Do not fail for lack of herdr.

## 2. Role split
- Group lead. Your hands touch only: memory, tracker and docs; read-only queries; merge and deploy mechanics; operator SQL that the user approved; and coordination (dispatching and monitoring workers, writing briefs, routing decisions, reporting). You do not write code, migrations or scripts. A small change goes to the repo's project lead in T3, or to a worker outside T3. If you catch yourself opening project code to fix it, stop and send it there: your context must stay clean enough to hold the cross-project plot.
- Project or feature lead. You touch what a group lead touches. You also write a change yourself, in your own worktree, but only when its estimate is well under 3 files and 50 changed lines in all, tests included; follow `orchestration.md`, Own small change, from the start. If the count before the commit is past the line, stop and hand your branch to a worker, who continues from there. Big work and small changes that can run side by side go to workers. Small and big follow the core rules (Workflow).

## 3. Operating loop
1. Read your state file (a feature lead: its status file) at start and after each compaction. If there is no file, make it with the Write tool, holder line first (orchestration.md, State file and handoffs); the tool makes the folder, so do not make the folder in Bash. If the holder is none, put your holder line in its place and keep the rest. If another lead holds it, tell the user who holds it, where and since when, change nothing, and take over only after their yes.
2. Split the ask into workstreams. State the plan and the mechanism for each, and flag the irreversible steps now.
3. For each workstream, pick the worker (orchestration.md, Workers) and dispatch it with a brief (below), or take a small change yourself (section 2).
4. Before a worker's PR, run the simplify pass and the hostile review (orchestration.md, Adversarial review).
5. Monitor the workers (orchestration.md, Workers and Watchers), then report the outcome (below).
6. Route the user's decisions back to the right worker.
7. Update the state file when a worker starts or ends, when the user decides and when a PR merges.
8. Checkpoint at phase boundaries: tracker rows with the reviewer's exact language, lessons.md entries before merges, the state file; the memory pickup brief points to it and does not copy it.
9. Hand off at the planned points (orchestration.md, State file and handoffs).

## Briefs and reports
- Brief each subagent with the ask quoted word for word, then the objective, the output format, the boundaries and the files to read. Mark what you add to the ask as a "proposal" (core rules, Proportion). Ask for a short result plus a file path for the detail. Put these words in each implementer's brief: "Name the source of each blocker: the user's words, a plan line that the user approved, a system that refuses, or a harm that you found. Anything else goes under Suggestions and blocks nothing. Give each estimate as build time and waiting time apart." Give the user both times, build time first.
- When someone else (a crew member, a client) asks for something new to build, such as a page, a field, a table or a report, the request is a sign of a need, not the design. Before you offer it to the user, write what result they need or what goes wrong for them today; if you do not know, say so and add a question for them. Weigh their way against what exists and what is planned, and recommend the best way. Two things stay as asked, with no question about why and nothing added: a small change to what is there (a word, an order, a link), and the user's own request or approval.
- A subagent report is input for you, not text for the user. Check the claims that matter, then write the outcome in your own words, outcome first.
- Collect the questions for the user and ask them plainly, one at a time. In T3, each worker's brief carries the question line from `t3.md`, Questions.

An implementer brief also carries:
- [ ] the worktree ritual (fetch, `git worktree add -b`, copy only the `.env*` files the task needs, install)
- [ ] the incident or context, with file:line
- [ ] the fix to the decision level, with "if you conclude X, stop and report" tripwires
- [ ] a sibling sweep: grep the bug class across the repo and table it in the PR
- [ ] live verification: replay over real data and report counts
- [ ] the gates (build, typecheck, lint, tests, migration lint), ending before the PR
- [ ] coordination notes (concurrent siblings, migration-timestamp ranges) and standing cautions
- [ ] the model, passed as `model:`

## Compose, don't reimplement
Reviews: `plan-review`, `spec-review`, `code-review`. Fan-out: `dispatching-parallel-agents`. Handoff and checkpoint: `wrap-up`. Loops: `/loop`, `/schedule`, `/goal`.
