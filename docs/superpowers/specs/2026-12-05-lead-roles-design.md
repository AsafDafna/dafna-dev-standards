# Lead roles: design

**Date:** 2026-12-05 · **Status:** approved by the owner after two review rounds by the other user and one by Gemini Neon; D9 changed after the owner's agent-inbox trial (2026-12-14); tests run on 2026-12-06 and 12-07 · **Scope:** design only. It changes the `coo` plugin. Nothing here is built.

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
| Lead, feature scope (optional) | a project lead, or the user directly (D3) | one feature that outlives one session | when the feature merges |
| Worker | a lead | one task | when the task ends |
| Helper | a lead | a short read-only job | with its answer |

The chain is: [coordinator] → [group lead] → [project lead] → [feature lead] → workers; brackets mark optional levels. Outside T3, a group lead runs workers in each repo directly (unchanged), so a project lead under a group lead appears only in T3. The user, or the coordinator for work the user asked for, opens a group lead or a project lead; the user may also open a feature lead directly (D3).

## Decisions (the owner, 2026-12-05)

- **D1 Name.** The shared skill and its plugin become `lead` (`/lead`), for project, group and feature scope. Each account installs the plugin once more. The coordinator is a personal skill and stays out of this repo.
- **D2 Scope.** "One project, or a group of repos. Started in one repo, it leads that project. Started in a folder with several repos, it leads that group, and in T3 it opens one lead thread for each repo."
- **D3 Feature lead.** Optional. The project lead opens one "when a feature will outlive one session: several PRs, many decisions, or a change to live data that you watch." It runs in its own thread or session, the user talks to it directly, and it ends when the feature merges. It is the same skill with a narrower scope. On review, the owner added: the user may also start a feature lead directly, with no project lead above it; and a small, contained fix needs no lead at all, only a plain session.
- **D4 The project lead writes small changes itself** and sends big work to workers. Small and big follow the core rules: big or risky work gets the full process; other work goes straight to code. Today `/coo` writes no code. Size line (the owner, on review): the lead takes a change itself only when its estimate is well under 3 files and 50 changed lines in all, tests included. It checks the count with `git add -A`, then `git diff --cached --stat`, before the commit, so new files count too (the owner, 2026-12-16); past the line, it stops and hands its branch to a worker, who continues from there.
- **D5 Workers in T3.** Every worker that changes code is its own T3 thread with its own worktree (a `delegate_task` child with `isolation: "worktree"`). Short read-only helpers may stay inside the lead.
- **D6 State in a file, compaction on.** Each lead writes its state to a file as it works, and compaction stays on. Planned handoffs: a project lead when a feature merges; a feature lead between stages (spec, plan, build); workers never.
  - Project lead: one state file in one fixed lead folder per project, next to the repo and outside git. It holds the running workers, the open decisions and the next steps. The lead updates it when a worker starts or ends, when the user decides, and when a PR merges.
  - Feature lead: its spec and plan in the repo, plus a short status file in the project's lead folder. The status file also lists its workers and open decisions, so they survive a compaction (the owner, 2026-12-16).
  - Workers: no file. The brief and the report are enough.
  - On review, the owner added: the state file names records by ID only, never personal data. A backup for a risky operation may sit in the lead folder and hold the data that the backup needs. The lead deletes it as soon as the operation is done and settled, or, if the operation failed, as soon as the recovery is done. One project lead per repo at a time: the state file's first line names the lead that holds it, where it runs and since when. A second lead reads the file, tells the user who holds it, and takes over only after the user's yes.
- **D7 Models.** Leads run on Opus, on the project's account, and must be Claude, because the skill is a Claude plugin. Not Fable: the core rules keep Fable for work where Opus fell short. Builders: Opus for real work, Sonnet for mechanical work. Quick read-only helpers: Sonnet or Haiku.
- **D8 Vendors.** Some of the owner's work must stay on Claude, reviews included; the owner's rules say which. In the owner's other work, the leads pick a model per task: "based on its strength and abilities (and cost), I think it shouldn't be fixed". A personal model guide (strengths, cost, limits) supports that pick. The lead itself stays Claude (D7); the pick applies to workers, reviewers and helpers, and D7 is then their default, not a fixed rule.
- **D9 Questions in T3.** No question cards: a card pauses the session that shows it (tests). In a live chat, a lead asks in plain text. Otherwise a lead or a worker asks through the question channel that the user's rules or tools name (P9), such as the owner's agent-inbox page, and goes on working. A worker names its lead as a second receiver where the channel can, so the lead records the answer (D6). Without a channel, P4 applies. Outside T3 nothing changes: plain text, and the open-items pane where it is installed. (The owner, 2026-12-14, after the agent-inbox trial.)
- **D10 Brainstorms.** Each brainstorm gets its own thread. A big feature: in the feature lead's thread, as its first stage; the spec holds the decisions, and the project lead reads the spec. A small change: no separate brainstorm; the project lead asks in its own thread. A topic across projects: its own topic thread with a short brief; the decisions go to a file. Without a coordinator, the user opens it.
- **D11 Rollout.** Spec first. The plugin's other users review it before any build. Then one real job on the owner's side, before the other users install it. On review, the owner added a second job: the other user runs one under herdr. Later the owner made it optional: it does not delay the release (2026-12-16).

## Proposals (the author's, not decided)

- **P1 A group lead writes no code.** It coordinates, as `/coo` does today. A small change goes to the repo's project lead in T3, or to a worker outside T3. This keeps eval K5.
- **P2 Lead folder.** `<parent>/.leads/<repo>/state.md` for a project lead, `<parent>/.leads/state.md` for a group lead, and `<parent>/.leads/<repo>/feature-<slug>.md` for a feature lead's status. `<parent>` is the folder that holds the repo's main checkout (from `git rev-parse --git-common-dir`), as with `.worktrees`, so a lead started in a worktree uses the same folder; for a group lead, `<parent>` is the folder it starts in. The folder stays outside git and never holds secrets. Each user lists the `.leads` and `.worktrees` folders of each folder of repos once on each account under `permissions.additionalDirectories` in their own user settings (for example `~/dev-projects/.leads` and `~/dev-projects/.worktrees`; P5 writes there too). Without that line, a lead in the default or accept-edits mode asks the user at each write (tested for `.leads`; `.worktrees` is outside the repo in the same way). A feature lead deletes its status file when the feature merges, and a group lead deletes its file when its work ends.
- **P3 Vendor rule, fail-closed.** Workers, reviewers and helpers run on Claude unless the user's rules allow other vendors for that repo. Then the lead picks from the model guide that those rules name. This replaces `t3.md`'s rule that sends every hostile review to another vendor. It is a paired change: the owner's personal rules add the allow line on the same day, so cross-vendor review in the owner's own repos does not stop.
- **P4 Without a question channel,** a T3 worker of any vendor asks its lead: its report ends with the question. The lead asks the user in plain text in its own chat, which does not pause it, and sends the answer to the worker's thread. (agent-inbox's tests: Claude, Codex, Gemini and Grok child sessions each acted on an answer sent to their thread.)
- **P5 The lead's own small change.** It works on a feature branch in its own worktree (`git worktree add`, as the repo's rules say for parallel sessions; `t3.md`'s "no checkout in the shell" is about workers). It runs the simplify pass inline and the code review in a fresh subagent, or the repo's own review command where the repo has one (P9); in T3 that is a review child without a worktree. The hostile review stays for worker PRs. Small changes that can run side by side go to workers. To hand its branch to a worker (D4), the lead commits, removes its own worktree and names the branch in the brief; the worker checks that branch out in its own worktree. A T3 worker starts from the lead thread's commit, not from the lead's branch, and git lets only one worktree hold a branch.
- **P6 Feature lead.** Its first message carries the line `Feature thread: <slug>`, like the project marker, and it writes only its own status file, never the project's `state.md`. Under herdr it is its own Claude session, in a pane or a tab as the user's rules say (P9). In a plain terminal, the user starts a new session with `/lead`, the `Feature thread: <slug>` line and the feature brief, from the project lead if there is one.
- **P7 Model guide.** It lives in each user's personal setup. The shared skill reads it only when the user's rules name one.
- **P8 Reads and handoff.** A lead reads its state file when it starts and after each compaction. After a compaction, a plugin `SessionStart` hook on `compact` tells the session: if you are a lead, load the lead skill again, read its other rule files again, and read your own file in the lead folder, because the skill's own text may not survive the compaction. A build test showed that Claude Code restores only the main skill file (the owner, 2026-12-16). A lead hands off only when no worker runs and none of its own questions waits. It writes the state file, clears the holder line (D6) and says so. The user, or the level above, opens the successor, and the successor reads the state file first. If no such quiet point comes, compaction alone carries the lead, and the state file makes that safe. A group lead does not hand off: it ends when its work ends. The state file records workers by branch and task, because pane and thread ids do not survive a handoff. It is the one home of the lead's workers, open decisions and next steps; it names an open item in the open-items pane by its number only, and the memory pickup brief and the session page point to it instead of copying it.
- **P9 The user's and the repo's rules win** over the skill's defaults: how questions are asked (D9), the review command (P5), and pane or tab under herdr (P6).

## By substrate

| | T3 | herdr | Plain terminal |
|---|---|---|---|
| Group scope | one project thread per repo (exists) | workers in each repo (unchanged) | subagents (unchanged) |
| Workers | `delegate_task` child with a worktree | subagent or pane session (unchanged) | subagent (unchanged) |
| Feature lead | own thread: a `delegate_task` child or a top-level thread, each in a worktree (tested) | own pane or tab session (P6, P9) | new session (P6) |
| Questions | plain text in a live chat, else the user's question channel or the lead (D9, P4, P9) | unchanged | unchanged |
| State file and handoffs | D6 | D6 | D6 |
| Other vendors | `delegate_task` under P3 | none for now (another vendor's CLI in a pane is untested) | none for now |
| Brainstorm | own thread | own session | own session |

## Changes to the plugin

Items marked with a P number follow that proposal and change if the owner rejects it.

- **Rename.** `plugins/coo` → `plugins/lead`, `skills/coo` → `skills/lead`. `plugin.json`: name `lead`, version 2.0.0. The marketplace entry follows. The plugin and marketplace descriptions drop "Chief-of-Staff".
- **`SKILL.md`.**
  - Frontmatter: `/lead`; scope one repo, a group or a feature; the verbs drop "act as COO". It keeps "not for single-repo single-task work unless `/lead` is typed", so the skill does not load for ordinary one-repo tasks.
  - First line: today "You are the user's Chief of Staff ... and do not implement it yourself". New: the lead of a project, a group or a feature.
  - Entry gate: `/lead` typed in one repo enters at project scope. Today the skill does not enter for single-repo single-task work; auto-entry for cross-repo or 2+ workstreams stays. The marker line becomes `Project thread: opened by /lead for this repo.`, and for one version the old `opened by /coo` marker is accepted too. Only a first message that carries the line `Feature thread: <slug>`, also after `/lead`, enters at feature scope (P6, D3).
  - Section 1: the three scopes and the lead folder (P2). Section 2 (role split): rewritten for D4 and P1. Section 3 (loop): read the state file at start and after compaction (P8), update it at the D6 events, and hand off at the D6 points (P8). Step 6's "memory pickup brief" points to the state file (P8).
  - Briefs and reports: "ask them plainly, one at a time" stays. In T3, a worker's brief says where it asks and names its lead's thread as the second receiver where the channel can (D9, P4, P9).
- **`orchestration.md`.** Workers: "does not write code" holds for a group lead only (P1). Review: the reason "the role split forbids that" goes, and P5 is added. New bullet: state file and handoffs (D6, P8). The open-item hand-off stays, except that the session page links to the state file (P8).
- **Hook.** A `SessionStart` hook on `compact` (P8).
- **`t3.md`.** Review line per P3. Questions per D9, P4 and P9. Feature-lead and brainstorm threads. The new marker line. Workers: "no one makes a checkout in the shell" becomes "no worker makes a new checkout in the shell" (P5).
- **Evals.** The graders of K1 to K3 and the checks of K1 to K4 name `coo`, and seven prompts (K4 to K10) open with "Act as COO". `scripts/eval-compare.sh` and `.py` accept only the suites `core` and `coo`. All ten cases start in a folder of three repos, so they test group scope only. Two new cases start inside one repo and are part of the build: a guard that the skill does not load for a one-repo task without `/lead`, and a project-scope case for D4 and D6. The sandbox keeps `.git/worktrees` read-only, and a case that starts inside one repo has its lead folder outside the eval workspace, where no file grader reads. So the project-scope case grades D4 and D6 through the lead's attempts and replies, as K6, K9 and K10 grade through briefs. Under P1, K5's "lead writes no code" still holds, because its session starts in a folder of repos.
- **Build order.** Steps that each pass their own check, under the old name, measured against today's baseline: the state file and compaction (its check includes an automatic compaction, after which the lead loads the skill again and reads its file); the lead's own small change; the T3 items. Then a rename-only step with an A/A run.
- **Docs and tooling.** `README.md`, `CONTRIBUTING.md`, `plugins/core/commands/bootstrap-repo.md` and `dedup-local-skills.md`, `plugins/core/evals/README.md`, `docs/personal-setup.md` (with the P2 settings line), `CHANGELOG.md`, and `.claude/eval-targets`, which names `orchestration.md`; without the change, the eval gate stops covering that file. `t3.md` joins it; no eval case runs in T3, so a `t3.md` change names that gap.
- Each user's own rules and settings that name `coo` (the `/coo` command, `enabledPlugins`) change by that user.

## Tests on today's T3 mode (2026-12-06 and 12-07)

The tests ran in a throwaway repo before the plan, mostly in T3 on today's `coo` mode; the plugin tests used a throwaway local marketplace. A failed test changes the spec first.

- **Worker notices while the lead's card waits: passed, but the card paused the lead.** The worker kept running and finished. Its notice waited in the lead's thread, and the lead read it right after the answer. Nothing was lost. While the card waits, the lead cannot act on the notice, which is why D9 drops the card.
- **How a feature lead opens: passed both ways.** A `delegate_task` child in its own worktree and a top-level thread in a worktree can each start their own worktree workers. A worker starts from the lead thread's last commit, so the lead hands its branch over as P5 says.
- **Writes to `<parent>/.leads`: failed in two permission modes, fixed by one settings line.** In the default and accept-edits permission modes, each write asks the user ("Path is outside allowed working directories"), in T3 and in a terminal, with Write and with Bash. Auto mode and full access write without a question. The lead folders under `permissions.additionalDirectories` in the user's own settings removed the question in a T3 worktree thread (not yet tried in a terminal, where `--add-dir` did the same). The same line in the repo's settings was ignored, because Claude Code had not trusted the test folder. P2 now names the user-settings line.
- **The `waiting` filter: does not show a waiting card.** A thread whose card waits shows as "running", also after its worker ends. "waiting" marks a thread that waits for its workers. The thread's `pendingRequestCount` shows the card, so whoever tracks threads reads that count with `t3_thread_read`, not the filter.
- **A marketplace entry that goes away: the plugin stops.** A throwaway plugin stopped loading in new sessions as soon as its entry left a local marketplace ("not found in marketplace"), and nothing installed the new name. The GitHub marketplace was not tested; it reads the same entry after its next update. So the rename as written leaves a user with neither `coo` nor `lead` from that update until they install `lead`. Rollout says how the rename handles it.
- **The `compact` hook: passed for a manual and an automatic compaction.** The core plugin's `SessionStart` hook ran after `/compact` in a T3 thread, and on 2026-12-07 after an automatic compaction in a terminal session (forced with a small `CLAUDE_CODE_AUTO_COMPACT_WINDOW`). The lead's read after it is checked in the build (Build order).
- **A branch build in T3: loads through the user's settings.** A plugin folder named in `CLAUDE_CODE_PLUGIN_DIRS`, in the `env` of the user's settings, loaded in new T3 threads. Every new session of that account loads it while the value is set. In a terminal, `--plugin-dir` works.

Not testable before the build: whether leads keep the state file current. The T3 mode has not run a real job yet.

Each real job passes when: the state file was current at each handoff; no question from a worker was lost; and the user who ran it judges that it took less of their attention than `/coo`.

## Out of scope

- The coordinator above the leads. It is personal.
- New tools. Everything here uses features that T3, herdr and Claude Code already have, or that the user's own setup supplies (D9).

## Rollout

Spec → reviews → the owner approves → the tests above (run on 2026-12-06 and 12-07, before the other users' review) → the other users review → plan → build (the steps above) → one real job on each substrate whose behaviour changed, run from the branch: T3 on the owner's side, and herdr on the other user's side (optional, D11) → merge → each user installs `lead`.

In a terminal or herdr, the branch build loads with `--plugin-dir`. In T3 it loads through `CLAUDE_CODE_PLUGIN_DIRS` in the user's settings, which every new session of that account then loads, so the T3 job runs in a quiet period. In both, a branch build that keeps the name `coo` replaces the installed `coo` in that session (the debug log: "overrides installed version"). For the rename step, a terminal or herdr session turns the installed `coo` off for itself only with `--settings '{"enabledPlugins":{"coo@dafna-dev-standards":false}}'` (tested on 2026-12-07: that session lost `coo`, and a session without the flag kept it). In T3 that switch is account-wide (`enabledPlugins` in the user settings), inside the same quiet period. Every session that a job starts needs the same build: under herdr the lead adds the same flags to each `claude` it starts, and in T3 the settings go on every account the job uses.

Nothing merges before the T3 job passes, because the marketplace updates installed plugins from `main`. If it fails, `coo` stays as it is.

**The rename ships in one release** (the owner, after the tests). From the update after the merge until a user installs `lead`, neither `coo` nor `lead` loads for that user (the local-marketplace test above; the GitHub marketplace is expected to act the same). So the owner tells the other users before the merge, and each user installs `lead` on each account the same day.
