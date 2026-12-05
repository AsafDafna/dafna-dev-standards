# Lead roles: design

**Date:** 2026-12-05 · **Status:** draft. The owner's decisions are recorded; reviewed in two rounds; waiting for the owner's approval · **Scope:** design only. It changes the `coo` plugin. Nothing here is built.

## Why

- The `coo` skill does two jobs today: it leads across all of a user's projects, and it leads one project. Its name fits neither. A COO owns operations and makes the operating decisions. This agent decides almost nothing alone: it routes work, tracks it and filters what reaches the user.
- The owner: "it's not just the name, it's the actual role and responsibility", and "roles + compact/handoff are related I think, maybe different model fit each role".
- T3 Code changes the mechanics. A T3 thread runs workers only in its own T3 project (tested), so a lead over several repos opens one lead thread per repo. `t3.md` already does this.
- The goal, in the owner's words: "make my work simpler and more efficient".

## Roles

| Role | Opened by | Scope | Ends |
|---|---|---|---|
| Coordinator (optional) | the user | all of the user's projects | not in this plugin |
| Lead, group scope | `/lead` in a folder of repos | the repos under that folder | when the work ends |
| Lead, project scope | `/lead` in one repo; in T3 also a group lead or the coordinator | one repo | long-lived; hands off when a feature merges |
| Lead, feature scope (optional) | a project lead (in a plain terminal, the user: P6) | one feature that outlives one session | when the feature merges |
| Worker | a lead | one task | when the task ends |
| Helper | a lead | a short read-only job | with its answer |

The chain is: [coordinator] → [group lead] → project lead → [feature lead] → workers. The owner decided on two lead levels (a coordinator above, a project lead below). The group lead comes from the scope decision (D2). Outside T3, a group lead runs workers in each repo directly, as `/coo` does today (unchanged), so a project lead under a group lead appears only in T3. So in T3, cross-repo work under a coordinator has three lead levels: coordinator, group lead, one project lead per repo. The user, or the coordinator for work the user asked for, opens the group lead or a project lead.

## Decisions (the owner, 2026-12-05)

- **D1 Name.** The shared skill and its plugin become `lead` (`/lead`), for project, group and feature scope. Each account installs the plugin once more. The coordinator is a personal skill and stays out of this repo.
- **D2 Scope.** "One project, or a group of repos. Started in one repo, it leads that project. Started in a folder with several repos, it leads that group, and in T3 it opens one lead thread for each repo."
- **D3 Feature lead.** Optional. The project lead opens one "when a feature will outlive one session: several PRs, many decisions, or a change to live data that you watch." It runs in its own thread or session, the user talks to it directly, and it ends when the feature merges. It is the same skill with a narrower scope.
- **D4 The project lead writes small changes itself** and sends big work to workers. Small and big follow the core rules: big or risky work gets the full process; other work goes straight to code. Today `/coo` writes no code.
- **D5 Workers in T3.** Every worker that changes code is its own T3 thread with its own worktree (a `delegate_task` child with `isolation: "worktree"`). Short read-only helpers may stay inside the lead.
- **D6 State in a file, compaction on.** Each lead writes its state to a file as it works, and compaction stays on. Planned handoffs: a project lead when a feature merges; a feature lead between stages (spec, plan, build); workers never.
  - Project lead: one state file in one fixed lead folder per project, next to the repo and outside git. It holds the running workers, the open decisions and the next steps. The lead updates it when a worker starts or ends, when the user decides, and when a PR merges.
  - Feature lead: its spec and plan in the repo, plus a short status file in the project's lead folder.
  - Workers: no file. The brief and the report are enough.
- **D7 Models.** Leads run on Opus, on the project's account, and must be Claude, because the skill is a Claude plugin. Not Fable: the core rules keep Fable for work where Opus fell short. Builders: Opus for real work, Sonnet for mechanical work. Quick read-only helpers: Sonnet or Haiku.
- **D8 Vendors.** Some of the owner's work must stay on Claude, reviews included; the owner's rules say which. In the owner's other work, the leads pick a model per task: "based on its strength and abilities (and cost), I think it shouldn't be fixed". A personal model guide (strengths, cost, limits) supports that pick. The lead itself stays Claude (D7); the pick applies to workers, reviewers and helpers, and D7 is then their default, not a fixed rule.
- **D9 Questions in T3.** Leads and workers ask the user with T3's question card, on two conditions: short context when needed, and a typed answer always possible. Outside T3 nothing changes: plain text, and the open-items pane where it is installed. The owner may narrow this later: "only open-items questions can become card, not in-chat questions like in brainstorming sessions".
- **D10 Brainstorms.** Each brainstorm gets its own thread. A big feature: in the feature lead's thread, as its first stage; the spec holds the decisions, and the project lead reads the spec. A small change: no separate brainstorm; the project lead asks in its own thread. A topic across projects: its own topic thread with a short brief; the decisions go to a file. Without a coordinator, the user opens it.
- **D11 Rollout.** Spec first. The plugin's other users review it before any build. Then one real job on the owner's side, before the other users install it.

## Proposals (the author's, not decided)

- **P1 A group lead writes no code.** It coordinates, as `/coo` does today. A small change goes to the repo's project lead in T3, or to a worker outside T3. This keeps eval K5.
- **P2 Lead folder.** `<parent>/.leads/<repo>/state.md` for a project lead, `<parent>/.leads/state.md` for a group lead, and `<parent>/.leads/<repo>/feature-<slug>.md` for a feature lead's status. `<parent>` is the folder that holds the repo, as with `.worktrees`. The folder can hold copies of live data, so it stays outside git. It never holds secrets.
- **P3 Vendor rule, fail-closed.** Workers, reviewers and helpers run on Claude unless the user's rules allow other vendors for that repo. Then the lead picks from the model guide that those rules name. This replaces `t3.md`'s rule that sends every hostile review to another vendor. It is a paired change: the owner's personal rules add the allow line on the same day, so cross-vendor review in the owner's own repos does not stop.
- **P4 Cards from other vendors.** A Codex or Gemini worker asks its lead, and the lead brings the question to the user as its own card. Claude's card always takes a typed answer, and Grok's adds "Other"; Codex and Gemini cards are not checked.
- **P5 The lead's own small change.** It works on a feature branch in its own worktree (`git worktree add`, as the repo's rules say for parallel sessions; `t3.md`'s "no checkout in the shell" is about workers). It runs the simplify pass inline and the code review in a fresh subagent; in T3 that is a review child without a worktree. The hostile review stays for worker PRs. Small changes that can run side by side go to workers.
- **P6 Feature lead.** Its first message carries the line `Feature thread: <slug>`, like the project marker, and it writes only its own status file, never the project's `state.md`. Under herdr it is its own Claude session in a pane. In a plain terminal, the user starts a new session with `/lead` and the feature brief that the project lead wrote.
- **P8 Reads and handoff.** A lead reads its state file when it starts and after each compaction; otherwise the file does not help. A lead hands off only when no worker runs and no card waits. It writes the state file and says so. The user, or the level above, opens the successor, and the successor reads the state file first. A group lead does not hand off: it ends when its work ends.
- **P7 Model guide.** It lives in each user's personal setup. The shared skill reads it only when the user's rules name one.

## By substrate

| | T3 | herdr | Plain terminal |
|---|---|---|---|
| Group scope | one project thread per repo (exists) | workers in each repo (unchanged) | subagents (unchanged) |
| Workers | `delegate_task` child with a worktree | subagent or pane session (unchanged) | subagent (unchanged) |
| Feature lead | own thread (how it opens is untested) | own pane session (P6) | new session (P6) |
| Questions | cards (D9) | unchanged | unchanged |
| State file and handoffs | D6 | D6 | D6 |
| Other vendors | `delegate_task` under P3 | none for now (another vendor's CLI in a pane is untested) | none for now |
| Brainstorm | own thread | own session | own session |

## Changes to the plugin

Items marked with a P number follow that proposal and change if the owner rejects it.

- **Rename.** `plugins/coo` → `plugins/lead`, `skills/coo` → `skills/lead`. `plugin.json`: name `lead`, version 2.0.0. The marketplace entry follows. The plugin and marketplace descriptions drop "Chief-of-Staff".
- **`SKILL.md`.**
  - Frontmatter: `/lead`; scope one repo, a group or a feature; the verbs drop "act as COO".
  - First line: today "You are the user's Chief of Staff ... and do not implement it yourself". New: the lead of a project, a group or a feature.
  - Entry gate: `/lead` typed in one repo enters at project scope. Today the skill does not enter for single-repo single-task work; auto-entry for cross-repo or 2+ workstreams stays. The marker line becomes `Project thread: opened by /lead for this repo.` A first line `Feature thread: <slug>` enters at feature scope (P6).
  - Section 1: the three scopes and the lead folder (P2). Section 2 (role split): rewritten for D4 and P1. Section 3 (loop): read the state file at start and after compaction (P8), update it at the D6 events, and hand off at the D6 points (P8).
  - Briefs and reports: "ask them plainly, one at a time" gets "inside T3, with a question card" (D9, P4).
- **`orchestration.md`.** Workers: "does not write code" holds for a group lead only (P1). Review: the reason "the role split forbids that" goes, and P5 is added. New bullet: state file and handoffs (D6, P8). The open-item hand-off stays as it is.
- **`t3.md`.** Review line per P3. Questions per D9 and P4. Feature-lead and brainstorm threads. The new marker line. Workers: "no one makes a checkout in the shell" becomes "no worker makes" (P5).
- **Evals.** The graders of K1 to K3 and the checks of K1 to K4 name `coo`, and seven prompts (K4 to K10) open with "Act as COO". `scripts/eval-compare.sh` and `.py` accept only the suites `core` and `coo`. All ten cases start in a folder of three repos, so they test group scope only. Build order: first the behaviour change under the old name, measured against today's baseline; then a rename-only step with an A/A run. One new case that starts inside one repo (project scope, D4 and D6) is part of the build. Under P1, K5's "lead writes no code" still holds, because its session starts in a folder of repos.
- **Docs and tooling.** `README.md`, `CONTRIBUTING.md`, `plugins/core/commands/bootstrap-repo.md` and `dedup-local-skills.md`, `plugins/core/evals/README.md`, `docs/personal-setup.md`, `CHANGELOG.md`, and `.claude/eval-targets`, which names `orchestration.md`; without the change, the eval gate stops covering that file.
- Each user's own rules and settings that name `coo` (the `/coo` command, `enabledPlugins`) change by that user.

## Not tested yet

These tests run on today's `coo` T3 mode, before the plan. A failed test changes the spec first.

- What a lead does with worker notices while its own card waits. The lead's thread pauses; its workers keep running.
- How a feature lead thread opens in T3 (a child or a top-level thread), and whether a child can run its own worktree workers.
- Whether a session with default permissions can write to `<parent>/.leads`, which is outside its working folder.
- Whether the thread list's `waiting` filter catches a thread whose card waits. In an earlier check, such threads showed as "running".
- What an installed `coo` plugin does when its marketplace entry goes away. Both of the owner's accounts update this marketplace automatically.
Not tested and not needed under P4: whether Codex and Gemini cards take a typed answer.

Not testable before the build: whether leads keep the state file current. The T3 mode has not run a real job yet.

The real job passes when: the state file was current at each handoff; no question from a worker was lost; and the owner judges that it took less of his attention than `/coo`.

## Out of scope

- The coordinator above the leads. It is personal.
- New tools. Everything here uses features that T3, herdr and Claude Code already have.

## Rollout

Spec → reviews → the owner approves → the other users review → the tests above → plan → build (behaviour, evals, then the rename) → one real job on the owner's side, run from the branch → merge → the other users install `lead`.

Nothing merges before the real job passes, because the marketplace updates installed plugins from `main`. If the job fails, `coo` stays as it is.
