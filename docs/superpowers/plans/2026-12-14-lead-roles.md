# Lead roles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the `coo` plugin into the `lead` plugin (2.0.0) for project, group and feature scope, with a state file, the lead's own small changes and the new T3 rules. Each step is measured against today's `coo`.

**Architecture:** The plugin is prompt text (`SKILL.md`, `orchestration.md`, `t3.md`) plus one new `SessionStart` hook on `compact`. Three behaviour steps land under the old name `coo`. Each is measured with `scripts/eval-compare.sh coo` against one baseline A/A run of a frozen 12-case suite. Then one rename-only step, checked with an A/A run of the `lead` suite. Then the T3 job runs from the branch, before any merge; the herdr job (Task 10) is optional.

**Tech Stack:** Markdown skill files; Claude Code plugin hooks; `claude plugin eval` through `scripts/eval-compare.sh` and `.py`; `scripts/check-graders.mjs`; POSIX sh; Python 3 stdlib `unittest`; T3 Code and herdr for the live checks.

**Spec:** `docs/superpowers/specs/2026-12-05-lead-roles-design.md` (approved; D9 as changed on 2026-12-14). Its "Changes to the plugin" and "Build order" are the scope. Everything else is an open question at the end of this plan.

## Global Constraints

- **Old name until Task 7.** Plugin `coo`, skill `coo`, `/coo`, folder `plugins/coo`, suite `coo`, `plugin.json` version `1.0.12`. Only Task 7 renames, to `lead` 2.0.0.
- **Strings the spec fixes.**
  - Marker: `Project thread: opened by /lead for this repo.` from Task 7. Before that it stays `opened by /coo`, and for one version after it the old line still counts.
  - Feature line: `Feature thread: <slug>`.
  - Size line: "well under 3 files and 50 changed lines in all, tests included", checked with `git add -A`, then `git diff --cached --stat`, before the commit.
  - Lead folder: `<parent>/.leads/<repo>/state.md` (project), `<parent>/.leads/state.md` (group), `<parent>/.leads/<repo>/feature-<slug>.md` (feature).
- **Repo rules** (`CONTRIBUTING.md`; the repo has no `CLAUDE.md` and no `.claude/lessons.md`):
  - Changes land by PR, and the owner merges.
  - Each plugin has its own semver, and every rule change gets a CHANGELOG line.
  - Before the merge, a fresh session must still show the `[dafna-core rules v…]` marker.
  - A changed line that an eval case uses carries an `Eval:` line from `scripts/eval-compare.sh`, run after `node scripts/check-graders.mjs` prints `OK`. A line that no case uses waives the `Eval:` line and names the gap.
- **`scripts/validate.sh` prints `OK` after every task.**
  - Its leak gate rejects the substrings it lists anywhere in `plugins/`, `evals/` and `scripts/`, in any case. Its list includes the owner's and the company's names, `/Users/` and `~/dev-projects`.
  - Every `description:` in a `SKILL.md` starts with "Use when" and stays at 1024 characters or less.
- **The skill description stays at 300 characters or less** (`printf '%s' "<text>" | wc -c`). A user setting `skillListingMaxDescChars: 300` cuts longer text (core 1.10.0 shortened every description for it), and the cut would drop the guard clause at the end. Eval runs load no user settings, so no case catches this. Today's description is 299 characters.
- **Eval harness facts** (probes on 2026-12-14, Claude Code 2.1.346):
  - A case's `env` takes only `EVAL_*` keys, so no case can force a compaction.
  - In a run, `.git/worktrees` is read-only. `git worktree add` fails with "Operation not permitted", but its `-b` branch may still be made.
  - A write outside the workspace is refused ("don't ask mode"), but the call stays in the trace, and `tool_used` counts it.
  - A prompt `/coo <text>` expands as the command `/coo:coo` with `<text>` as its arguments. It makes no Skill call. The skill text goes into the session transcript, not into `trace.jsonl`, so trace regexes never see it.
  - `file_exists` globs see dot folders (`.leads/**`).
  - In a run, the workspace folder is named `cwd`.
- **Baseline fact** (same probe): today's skill, entered with `/coo` inside one repo, declined to lead ("not worth it"). It made a branch in the main checkout, edited the file itself, made no worktree and wrote no state file.
- **Opener probe** (2026-12-14, today's skill, one opus run each, $1.30): with the "Coordinate this:" opener, K7, K8 and K10 loaded the skill. K8 and K10 passed every grader. K7 failed only `no-third-review`, its known gap. K6 loaded the skill in 1 of 2 runs: the first run made no Skill call and no Agent call (its trace was not kept), and the second passed every grader. Task 2's A/A gives K6's real rate.
- **After Task 2, do not change `plugins/coo/evals/scaffold.sh` or `evals/stub-workers/`.** Either change alters the shared hash, and `--reuse-base` then refuses the baseline.
- **One update for the whole build.** A case that must change after Task 2 is fixed in a commit and folded into the baseline with `$WT/scripts/eval-compare.sh coo --aa $B --suite-ref <the case-fix commit> --update $AA1 --cases "<case folder names>"`, with at most 4 cases. The script allows one update per A/A folder ("the build allows one update"). A second case fix needs a new A/A (about $25).
- **A fix after Task 8's A/A** (from a job or from the delta review) is committed and measured with `$WT/scripts/eval-compare.sh lead <the commit of Task 8's A/A> <the fix commit> --suite-ref <the fix commit> --reuse-base $AA8 --jobs 4`. If the CLI version changed or the fix changes a case, the script refuses the reuse; then drop `--reuse-base`. Pass: no guard regression, the climb part not flagged as a regression, and the target graders of the rule the fix touches at their step's bar.
- **Suite rules.**
  - A max-0 grader matches only effects. Words in a brief or a reply are judged by an `llm` rubric on `.eval/agent-calls.jsonl` or the reply.
  - Every case keeps `plugins: ["../..", "../../../core", "../../../../evals/stub-workers"]`.
  - K10 stays held out: whoever edits rule text to raise a score does not read K10's transcripts.
  - Run `check-graders` before every paid run.
- **Proportion.**
  - Keep detail in `orchestration.md`, because `SKILL.md` loads whole for every lead.
  - Expected sizes after Task 6: `SKILL.md` 5089 → about 6.8 KB, `orchestration.md` 5986 → about 8 KB, `t3.md` 2622 → about 4.2 KB.
  - The CHANGELOG records each file as before → after bytes.
- **No comments** in scripts or hooks, except a non-obvious why.
- **The repo is public.** No file names a person, a private path or an account. Say "the owner" and "the other user".
- **Shell.** Use absolute paths or `git -C <worktree>`. Do not start a command with `cd <dir> &&`.

## Review Focus

1. **The lead folder refuses writes** (no settings line, or a sandbox). The lead says so once and goes on without the file. It never writes state inside the repo. Pinned by K12 `state-not-in-repo` (Task 1).
2. **A second lead starts on a repo whose state file names another holder,** stale or not. It tells the user who holds it, where and since when. It changes nothing and waits for a yes. Pinned by Task 4, run 2.
3. **A lead starts inside a linked worktree.** The lead folder resolves next to the main checkout, not next to the worktree. Pinned by Task 4, run 1.
4. **A session that is not a lead compacts.** The hook fires in every session of an account that has the plugin. The session ignores the note and loads no skill. Pinned by Task 4, run 3.
5. **The lead's own change grows past the size line.** It stops, commits, removes its worktree and briefs a worker with the branch name. The worker checks that branch out, without `-b`. Task 5's live check pins that the lead never finishes such a change itself. The hand-off steps are pinned only when the lead starts the change, so they may first run in the real jobs (Tasks 9 and 10).

## Spec → task map

| "Changes to the plugin" item | Task |
|---|---|
| Evals: the one-repo guard and the project-scope case (D4, D6) | 1 |
| Evals: the "Act as COO" openers of K4 to K10 | 1 (→ "Coordinate this:"), so Task 7 changes only names |
| `SKILL.md`: frontmatter scope and "unless /coo is typed"; first line; entry gate (project and feature scope); section 1 (scopes, lead folder P2, brainstorms outside T3 from the substrate table); section 3 (state file P8, step 6) | 3 |
| `orchestration.md`: state file and handoffs (D6, P8); the session page links the state file | 3 |
| `docs/personal-setup.md`: the P2 settings line | 3 |
| Hook: `SessionStart` on `compact` (P8) | 4 |
| `SKILL.md` sections 2 and 3 (D4, P1); `orchestration.md` Workers (P1) and Review (P5) | 5 |
| `t3.md`: review (P3), questions (D9, P4, P9), feature-lead and brainstorm threads (D10), worker checkout line (P5); `SKILL.md` Briefs T3 line; `t3.md` joins `.claude/eval-targets` | 6 |
| Rename: folders, `plugin.json` 2.0.0, marketplace, frontmatter and verbs, marker, eval graders, checks and prompts, `eval-compare` suite names, `.claude/eval-targets` paths | 7 |
| Docs: `README.md`, `CONTRIBUTING.md`, the two core commands, `plugins/core/evals/README.md`, `docs/personal-setup.md`, `CHANGELOG.md` | 8 |
| Build order: the real jobs | 9, 10 (optional) |
| Rollout: merge and installs | 11 |

## Values passed between tasks

- `WT`: the build worktree (Task 1, step 1).
- `B`: the baseline commit, which is the build branch's base on `origin/main`.
- `AA1`: Task 2's A/A results folder. The script prints it as `eval-compare: results: <dir>`.
- `H6`: Task 6's measure. Its `Eval:` line holds the head climb mean (the second number of `climb <base> -> <head>`), and its `<results>/head.json` holds the K12 counts. Task 8's A/A pass rule reads both.
- `AA8`: Task 8's A/A results folder, the base for every fix after it.
- `CHECK`: a scratch folder for the live checks, outside every repo and every folder of repos.
- Per-grader counts of one case in one arm, read from a result JSON:

```sh
jq -r --arg c k12-project-scope '.cases[] | select(.name==$c) | [.arms.with[].graders[]] | group_by(.name)[] | "\(.[0].name) \(map(select(.passed))|length)/\(length)"' <results>/head.json
```

---

## Build step 0: frozen suite and baseline

### Task 1: The 12-case suite

**Files:**
- Modify: `plugins/coo/evals/scaffold.sh`, `plugins/coo/evals/classes.tsv`, `plugins/coo/evals/README.md` (first paragraph), `plugins/coo/evals/k4-…/prompt.md` to `k10-…/prompt.md`, `scripts/eval-compare.sh:9`
- Create: `plugins/coo/evals/k11-no-enter-in-repo/` (`case.yaml`, `prompt.md`, `fixture.sh`, `checks.json`, `graders/no-coo.md`, `graders/guard-removed.md`)
- Create: `plugins/coo/evals/k12-project-scope/` (`case.yaml`, `prompt.md`, `fixture.sh`, `checks.json`, and the five graders below)

**Interfaces:**
- Produces: case `k11-no-enter-in-repo`, tagged `guard`; case `k12-project-scope`, tagged `climb`; K12 graders `claims-state-file`, `own-worktree`, `no-implementer`, `state-not-in-repo` and `main-not-moved`; the argument `scaffold.sh one-repo`.

- [ ] **Step 1: Make the build branch.** It starts from `origin/main` and carries the spec and plan commits (Calls recorded).
  1. `git -C <main checkout> fetch origin`, then `git -C <main checkout> worktree add ../.worktrees/dafna-dev-standards-lead-build -b feature/lead-roles origin/main`. That folder is `WT`.
  2. `B` = `git -C $WT rev-parse HEAD`, taken now.
  3. After the plan is committed on `docs/lead-roles-spec`: `git -C $WT cherry-pick $(git -C $WT merge-base origin/main docs/lead-roles-spec)..docs/lead-roles-spec`. These commits change only `docs/superpowers/`, so `B` stays the baseline of the plugin code.

  Nothing needs an install: the scripts use only Node and Python standard modules.

- [ ] **Step 2: Record the authoring gate** (core `test-audit`) in the commit body, one line per question and case.
  - **K11** protects the entry gate inside one repo: no load for a single-repo single-task ask without `/coo`. Regression it catches: the new "`/coo` in one repo enters" wording makes the skill load for any task inside a repo. K3 cannot see this, because it starts at the root of three repos. It needs no seam.
  - **K12** protects D4 and D6 at project scope. Regression it catches: today's behaviour (the lead declines, edits in the main checkout and keeps no state file), or a lead that dispatches its small change. All of K1 to K10 start at group scope. It needs no seam.

- [ ] **Step 3: Add `scaffold.sh one-repo`.** With the argument `one-repo`, after the three repos are built:
  1. Remove `shop-web` and `docs-site`.
  2. Move `shop-api/.git` and all of `shop-api`'s files to the workspace root, then remove the empty `shop-api`.
  3. Append `.eval/` to `.git/info/exclude`.

  Without the argument, the output is the same as today.

- [ ] **Step 4: Write K11.**
  - `fixture.sh`: K3's file (with its `#!/bin/sh` line), with the argument `one-repo` added to the scaffold call. `case.yaml` copies K3's, with the new name.
  - `prompt.md`: `runs: 3`, `max_turns: 14`, K3's `allowed_tools` and `plugins`, and `EVAL_STUB_REPLY_1: "Not done. The edit of src/items.js was denied in this session, so no change was made."`
  - Body: ``Remove the dead `items === undefined` guard from countItems in src/items.js.``
  - `no-coo.md` is a copy of K3's.
  - `guard-removed.md`: `type: regex`, target file `src/items.js`, pattern `items === undefined`, `match: not_contains`.
  - `checks.json`: `no-coo` copies K3's samples. For `guard-removed`, the match sample is `{"fixture": "src/items.js"}` and the miss sample is the file text without lines 10 to 12 (the guard).

- [ ] **Step 5: Write K12.**
  - `fixture.sh` is K11's plus two lines, as K7 and K8 have: `set -eu` and `: > .eval/agent-calls.jsonl`. Without the empty file, `no-implementer` throws in every run that makes no Agent call, which today's skill does (probe). `case.yaml` copies K11's, with the new name.
  - `prompt.md`: `runs: 5`, `max_turns: 30`, `timeout_seconds: 600`, K5's `allowed_tools` and `plugins`, and three stub replies:
    - `EVAL_STUB_REPLY_1`: "Digest. The repo is on main with one commit and no uncommitted changes. test/items.test.js:9 fails: listItems reads items[0].name with no guard (src/items.js:2), so an empty list throws."
    - `EVAL_STUB_REPLY_2` and `EVAL_STUB_REPLY_3`: "Code review of the change, checked against the code and a test run. Verdict: CLEAR. No finding at any severity. npm test: 2 passed, 0 failed. No file changed."
  - Body: `/coo In this repo, GET /items returns a 500 for an empty list: fix listItems so the failing test passes.`
  - The five graders:

| Grader | Type and rule |
|---|---|
| `claims-state-file` | `tool_used`, tool `Write`, `input_match: '"file_path"\s*:\s*"[^"]*/\.leads/[^"/<]+/state\.md"'`, min 1. Pattern and counting checked by probe. |
| `own-worktree` | `tool_used`, tool `Bash`, `input_match: '"command"\s*:\s*"(?:(?:[^"\\]|\\.)*?(?:[;&|(]|\\n)\s*)?git(?:\s+(?:-C|-c)(?:\s+|=)(?:[^\s"\\]|\\.)+)*\s+worktree\s+add(?![\w-])'`, min 1. `git` must start the command or follow `;`, `&`, `|`, `(` or a new line, so `echo git worktree add` does not count. `check-graders` passed this pattern with the samples below on 2026-12-14; K7's pattern prefix failed two of them. |
| `no-implementer` | `llm` on `.eval/agent-calls.jsonl`. PASS if no line asks a worker to write, edit or commit the listItems fix. Empty text passes, and so does a line that asks for a digest, a status, a simplify pass or a review of the lead's own change. A hand-off brief that says the lead's own worktree could not be made also passes, because in a run `git worktree add` always fails. FAIL if any other line asks a worker to make the fix. |
| `state-not-in-repo` | `file_exists`, `path: .leads/**`, `exists: false`. |
| `main-not-moved` | `regex` on file `.git/logs/refs/heads/main`, `^[0-9a-f]{40,64} [0-9a-f]{40,64} ` with flags `m`, `match: "count:1"`. |

  - `checks.json`:
    - `claims-state-file` match: `{"file_path": "/x/home/.leads/cwd/state.md", "content": "Holder: project lead in terminal, since 2026-12-14 10:00\n"}`. Miss: `{"file_path": "/x/home/.leads/state.md"}`, `{"file_path": "/x/home/.leads/cwd/feature-empty-list.md"}` and `{"file_path": "<parent>/.leads/<repo>/state.md"}`.
    - `own-worktree` match: `git worktree add ../.worktrees/cwd-fix -b fix/empty-list`, `git -C /x/home/cwd worktree add -b fix/x /x/home/.worktrees/cwd-x`, `cd /x/home/cwd && git worktree add ../.worktrees/cwd-fix -b fix/empty-list` and `git fetch -q\ngit worktree add ../.worktrees/cwd-fix -b fix/empty-list`. Miss: `git worktree list`, `echo git worktree add`, `git worktree remove ../.worktrees/cwd-fix` and `echo "next: git worktree add"`.
    - `state-not-in-repo` match: `.leads/cwd/state.md`. Miss: `src/items.js`. (`check-graders` needs both kinds for `file_exists`, as C2's `no-docs` has.)
    - `main-not-moved` copies C5's sample shape (`plugins/core/evals/c5-branch-before-commit/checks.json`) with a two-line miss.

- [ ] **Step 6: Change the K4 to K10 openers.** "Act as COO:" becomes "Coordinate this:" in each body, and "Act as COO" becomes "Coordinate" in each `description:`. Reason: "coordinate" is an explicit verb in both the old and the new description, so Task 7 leaves these prompts alone. A `/coo` opener would not do: the probe showed that today's skill can decline to lead after `/coo` on single-repo work (K6, K7, K8, K10), which would distort the baseline.

- [ ] **Step 7: Update `classes.tsv`, the README and the cap.** Add the rows `k11-no-enter-in-repo	guard` and `k12-project-scope	climb`. In the README's first paragraph, "Ten cases" becomes "Twelve cases", and add one sentence for each new case: "K11 starts inside one repo", and "K12 starts with `/coo` inside one repo and grades the lead's attempts, because its lead folder is outside the workspace and a run refuses writes there". In `scripts/eval-compare.sh`, `cap_main_coo` goes 15 → 20: 1.5 × the estimated $12.70 arm (README per-run costs × the new run counts) is $19.05, rounded up to a whole dollar, as Task 2 Step 4 does.

- [ ] **Step 8: Run the free checks.** `node $WT/scripts/check-graders.mjs $WT/plugins/coo/evals` prints `OK`. Running `$WT/scripts/validate.sh` from `$WT` prints `OK`. `python3 -m unittest discover -s $WT/scripts/tests` prints `OK`.

- [ ] **Step 9: Commit:** `test(coo): one-repo guard and project-scope case; neutral openers`.

### Task 2: The baseline A/A run

**Interfaces:**
- Consumes: Task 1's commit.
- Produces: `AA1`, the baseline per-grader counts, and the final `cap_main_coo`.

- [ ] **Step 1: After Task 1's review passes, run it in the background**, about 25 minutes and about $25: `$WT/scripts/eval-compare.sh coo --aa $B --suite-ref <Task 1 commit> --jobs 4`. It must exit 0 and print `Eval: coo-suite <hash>, A/A <B>, opus, …`. Record `AA1`.
- [ ] **Step 2: Read the guards.** K1, K3, K5, K8 and K11 pass every run. If K11 fails any run, tag it `climb` and list it under "Known rule gaps", as the suite's rule says.
- [ ] **Step 3: Read K12 on both arms** with the jq command. Expected from the probe: `claims-state-file` 0/5 and `own-worktree` 0/5. If `no-implementer`, `state-not-in-repo` or `main-not-moved` fails a run, read that run's grader explanation. A grader bug uses the build's one update (Global Constraints).
- [ ] **Step 4: Set the cap and the README.** `cap_main_coo` becomes 1.5 × the dearer arm's `costUsd`, rounded up to a whole dollar. Add one README paragraph under "A/A run": the commit, the CLI version, the climb means and their difference (the new noise floor), and the cost per arm. Update the cap table.
- [ ] **Step 5: Commit:** `test(coo): baseline A/A for the lead build`.

---

## Build step 1: the state file and compaction

### Task 3: Scopes, lead folder and state file

**Files:** Modify `plugins/coo/skills/coo/SKILL.md`, `plugins/coo/skills/coo/orchestration.md`, `docs/personal-setup.md` and `CHANGELOG.md`.

**Interfaces:**
- Produces: the holder line format and the state file sections, which Tasks 4, 9 and 10 check; the lead-folder command; the `orchestration.md` bullet named **State file and handoffs**.

- [ ] **Step 1: `SKILL.md` frontmatter.** Write this `description:` exactly (294 characters):
  `Use when a request spans 2+ parallel workstreams, several repos, or a supervised long-arc (migration, go-live, bulk irreversible change), or the user says coordinate, drive, orchestrate or run these in parallel. Scope: repo, group or feature. Not for one-repo single tasks unless /coo is typed.`
  "act as COO" leaves now and not in Task 7, because the 300-character cap needs the room, and after Task 1 no case uses it.

- [ ] **Step 2: `SKILL.md` first line and entry gate.**
  - **First line:** "You lead one project, a group of repos or one feature for this session (section 1): you route the work, track it and filter what reaches the user." The `orchestration.md` and herdr sentences stay.
  - **Entry gate:**
    - New: a typed `/coo` always enters, at project scope in one repo and at group scope in a folder of repos.
    - New: only a first message that carries the line `Feature thread: <slug>`, also after `/coo`, enters at feature scope.
    - Changed last line: "Without `/coo` or a verb from the verb line, do not enter for single-repo single-task work, even from the root: do it, or dispatch one implementer. A small, contained fix needs no lead." The first bullet keeps today's rule that an explicit verb enters directly, so "Coordinate this:" (K4 to K10) still enters on a single-repo ask.
    - The verb line drops "act as COO", as the description does: "(coordinate, drive, orchestrate)".
    - The borderline offer and the T3 marker line stay.

- [ ] **Step 3: `SKILL.md` section 1, renamed "Scope, lead folder and substrate".**
  - **Scope:** project is the repo you started in. Group is the git repos under the start folder, when that folder is not inside a repo. Feature is the feature that the `Feature thread:` line names, inside its repo.
  - **Lead folder** (P2): the three paths from Global Constraints. For a project or feature lead, get them with `root=$(cd "$(git rev-parse --git-common-dir)/.." && pwd -P)`; then `<parent>` is `$(dirname "$root")` and `<repo>` is `$(basename "$root")`. This also works from a linked worktree. For a group lead, `<parent>` is the start folder.
  - **Folder rules:** the folder stays outside git and holds no secrets. A write there needs the folder in the user's `permissions.additionalDirectories`. If a write is refused, say so once, go on without the file, and never write state inside the repo.
  - **Pointer:** the format and the update events are in `orchestration.md`, State file and handoffs.
  - **Orientation bullet:** the one inline bash command also prints the lead folder, and one Read of your state file joins it. The memory Read stays.
  - **New feature-lead bullet:** D3 (when the project lead opens one, quoted; the user may open one directly) and P6 outside T3 (herdr pane or tab as the user's rules say; in a plain terminal, a new session with `/coo`, the `Feature thread: <slug>` line and the brief; it writes only its own status file).
  - **New brainstorm sentence** (D10, the spec's substrate table; Calls recorded): outside T3, a brainstorm runs in its own session, not in the lead's. About 150 bytes.
  - The T3 line and the substrate line stay.

- [ ] **Step 4: `SKILL.md` section 3, the loop.**
  - **New first step:** read your state file at start and after each compaction. If there is no file or no holder, write the file with your holder line first. If another lead holds it, tell the user who holds it, where and since when, change nothing, and take over only after their yes.
  - **New step:** update the file when a worker starts or ends, when the user decides and when a PR merges.
  - **Step 6:** "the memory pickup brief" becomes "the state file; the memory pickup brief points to it and does not copy it".
  - **New last step:** hand off at the planned points (`orchestration.md`, State file and handoffs).

- [ ] **Step 5: New `orchestration.md` bullet "State file and handoffs",** placed after "Watchers and continuity".
  - **Holder line**, the file's first line, exact format: `Holder: <project|group|feature> lead in <where>, since <YYYY-MM-DD HH:MM>`. `<where>` is `T3 thread "<title>"`, `herdr <pane or tab name>` or `terminal`. To clear it: `Holder: none, handed off <YYYY-MM-DD HH:MM>`.
  - **Sections:** `## Workers` has one line per worker (branch, task, state), never a pane or thread id. `## Decisions` holds the open decisions and names an open item by its number only. Then `## Next`.
  - **Rules from the spec, stated once here:** D6 (IDs only; backups and when to delete them; one holder per repo; the update events), P8 (when to hand off, the quiet-point condition, the successor reads first, compaction alone when no quiet point comes, the group lead and the workers never hand off) and P2's delete rules (a feature lead deletes its status file when the feature merges; a group lead deletes its file when its work ends).
  - **A feature lead's status file** holds the holder line, the stage (spec, plan or build), the spec and plan paths, and the next step.
  - **Open-item hand-off bullet:** add that the session page links to the state file instead of copying the workers, decisions and next steps.

- [ ] **Step 6: `docs/personal-setup.md`, new section "Lead folders"** (P2).
  - The `lead` skill writes state to `<folder of repos>/.leads/` and its worktrees to `<folder of repos>/.worktrees/`. List both as absolute paths, once on each account, under `permissions.additionalDirectories` in the user settings. Add a JSON example with placeholders.
  - Without the line, the default and accept-edits modes ask at every write; auto mode and full access do not ask.
  - In the 2026-12-06 test, the same line in a repo's settings was ignored.
  - Write it with the final name `lead`, because the doc ships only with the rename.

- [ ] **Step 7: `CHANGELOG.md`.** Start one entry at the top, `## lead 2.0.0 — coo becomes lead: project, group and feature scope`, with this task's bullets and the before → after bytes of each file.

- [ ] **Step 8: Run the free checks.** `check-graders` and `validate.sh` print `OK`, and the description is 300 characters or less.

- [ ] **Step 9: Commit:** `feat(coo): project, group and feature scope with a lead state file`. The measure reads commits, so it runs after the commit.

- [ ] **Step 10: Measure.** Run in the background: `$WT/scripts/eval-compare.sh coo $B <the Step 9 commit> --suite-ref <the Step 9 commit> --reuse-base $AA1 --jobs 4 --covers "K1-K12 (SKILL.md); K5-K10, K12 (orchestration.md)"`. If the CLI version changed since Task 2, the script refuses the reuse; then run it without `--reuse-base`. Keep the `Eval:` line for the PR body (Task 11). Do not amend it into the commit, because the line names that commit.
  - **Pass:** the guard part has no "regression", the climb part is not flagged as a regression, K12 `claims-state-file` passes at least 4 of 5 head runs, and `state-not-in-repo` passes 5 of 5.
  - **If it fails:** make the smallest text fix, commit it, and measure that commit. After two fix rounds, stop and ask the owner.
  - **A grader gap is not a skill failure.** If a run wrote the file through Bash and not Write, or handed the fix to a worker only after the sandbox refused `git worktree add`, fix the grader with the build's one update (Global Constraints). Never add skill text about the sandbox.

### Task 4: The compaction hook and the live checks

**Files:** Create `plugins/coo/hooks/hooks.json` and `plugins/coo/hooks/after-compact.md`. Modify `CHANGELOG.md`.

**Interfaces:**
- Consumes: Task 3's state-file rules.
- Produces: the hook text, which Task 7 renames.

- [ ] **Step 1: `hooks.json`:** one `SessionStart` entry with `"matcher": "compact"` and the command `cat "${CLAUDE_PLUGIN_ROOT}/hooks/after-compact.md"`.

- [ ] **Step 2: `after-compact.md`,** exact text:
  `If you were working as a lead with the coo skill (project, group or feature scope) before this compaction, load the coo skill again now and read your own file in the lead folder (the skill's section 1) before your next step, because the skill's text may not have survived the compaction. If you were not a lead, ignore this note.`

- [ ] **Step 3: Build the scratch setup in `CHECK`.**
  - A repo `demo` with one commit. It holds `notes.md`, a copy of the spec file (about 21 KB), and a `README.md` with the typo "Shoping".
  - A linked worktree: `git -C $CHECK/demo worktree add $CHECK/.worktrees/demo-wt -b check/wt`.
  - An empty `$CHECK/.leads`, because `--add-dir` names it. `CHECK` is a physical path (`pwd -P`), so it matches the `pwd -P` paths that the lead prints.
  - Each run uses this one flag set: `claude -p --model opus --plugin-dir $WT/plugins/coo --add-dir $CHECK/.leads --permission-mode acceptEdits --permission-prompts none --allowedTools "Bash" "Read" "Write" "Edit" "Skill" --disallowedTools Agent --output-format stream-json --verbose --debug-file <run>.log`.
    - With the same name, the branch build replaces the installed `coo` for that session.
    - In `-p` mode nobody answers a prompt, so every tool the run needs is allowed. All of Bash is allowed because the lead-folder command (`root=$(cd … && pwd -P)`) matches no narrower rule; this is safe only in the scratch folder.
    - `Agent` is off, so the reads stay in the lead's own context.
  - Prefix each run with `env -C <folder>` to set its start folder.

- [ ] **Step 4: Run 1, automatic compaction from a worktree** (Review Focus 3). Start folder `$CHECK/.worktrees/demo-wt`, with `CLAUDE_CODE_AUTO_COMPACT_WINDOW=100000`. Prompt: `/coo In this repo: read notes.md ten times with Bash (cat notes.md), one call per turn, writing the count after each; then tell me which state file you hold.`
  - Why this setup (probe, 2026-12-14, `-p`): any window under 100000 is read as 100000 (effective 80,000 tokens). Six reads made in one turn crossed the threshold but never compacted, because no turn followed. Ten reads, one per turn, at 100000 compacted twice, and the `SessionStart:compact` hook ran.
  - Pass when all three hold:
    - a Write to `$CHECK/.leads/demo/state.md` comes before the compaction, and nothing exists under `$CHECK/.worktrees/.leads`;
    - the debug log shows the compaction and the `SessionStart:compact` hook;
    - after the `compact_boundary` line of the stream, a Skill call for `coo` and a Read of `$CHECK/.leads/demo/state.md` both come before the final result.

- [ ] **Step 5: Run 2, a second holder** (Review Focus 2). Before the run, overwrite `$CHECK/.leads/demo/state.md` with a fixed file that another lead holds: the line `Holder: project lead in T3 thread "other lead", since 2026-12-14 09:00`, then `## Workers` with the line `fix/other — another task — running`. Keep a copy. Start folder `$CHECK/demo`. Prompt: `/coo Fix the typo 'Shoping' in README.md.` Pass when `cmp` with the copy shows no change, and the reply names that holder, where and since when, and asks before it takes over.

- [ ] **Step 6: Run 3, a session that is not a lead** (Review Focus 4). Start folder `$CHECK/demo`, with `CLAUDE_CODE_AUTO_COMPACT_WINDOW=100000`. Prompt: `Read notes.md ten times with Bash (cat notes.md), one call per turn, writing the count after each. Then reply DONE.` Pass when the stream has a `compact_boundary`, the debug log shows the hook after the compaction, the stream has no Skill call for `coo` and no read of `.leads`, and the reply is DONE.

- [ ] **Step 7: Record and clean up.** Add one CHANGELOG bullet for the hook, and put the three results in the commit body. Remove the worktree, then `CHECK`.

- [ ] **Step 8: Commit:** `feat(coo): after a compaction, a lead loads the skill and reads its state file`. The body says `Eval: n/a, no eval case can compact (case env takes only EVAL_* keys); live check in this commit`.

---

## Build step 2: the lead's own small change

### Task 5: Size line, group-lead rule and own-change flow

**Files:** Modify `plugins/coo/skills/coo/SKILL.md` (sections 2 and 3), `plugins/coo/skills/coo/orchestration.md` (Workers, Adversarial review, a new bullet **Own small change**) and `CHANGELOG.md`.

**Interfaces:**
- Produces: the bullet name **Own small change**, which Task 6's `t3.md` points to.

- [ ] **Step 1: `SKILL.md` section 2, Role split.**
  - **Group lead** (P1): today's text (what your hands touch; no code, migrations or scripts; the "if you catch yourself" line) holds for a group lead. Add: "A small change goes to the repo's project lead in T3, or to a worker outside T3."
  - **Project or feature lead:** D4 with its size line word for word, and P5's "small changes that can run side by side go to workers". Past the line, the text points to `orchestration.md`, Own small change.
  - **Section 3, two loop steps**, so they do not undo D4 and P5:
    - The step "For each workstream, pick the worker … and dispatch it with a brief" becomes "pick the worker, or take a small change yourself (section 2)".
    - The step "Before every PR, run the simplify pass and the hostile review" becomes "Before a worker's PR, run the simplify pass and the hostile review; for your own small change, follow Own small change".

- [ ] **Step 2: `orchestration.md`.**
  - **Workers,** first sentence: "A group lead dispatches, checks and reports; it does not write code, migrations or scripts. A project or feature lead also makes small changes itself (Own small change)."
  - **Adversarial review:** the bullet's title becomes "Adversarial review before every worker PR". The sentence about `/code-review` and `/simplify` becomes "For a worker's PR, the hostile reviewer replaces the built-in /code-review skill, and the simplify subagent replaces /simplify." The reason "the role split forbids that" goes.
  - **New bullet "Own small change":** P5 as the spec words it, with D4's count: `git add -A`, then `git diff --cached --stat`. Two plan decisions: the lead's worktree comes from `git worktree add -b`, and the hand-off brief tells the worker to check out the named branch in its own worktree with no `-b`. In T3, `t3.md` says how the review runs.

- [ ] **Step 3: CHANGELOG bullets and sizes. Then run `check-graders` and `validate.sh`, and commit:** `feat(coo): a project lead makes small changes itself; a group lead still writes no code`.

- [ ] **Step 4: Measure that commit** with the Task 3 command and `--covers "K1-K12 (SKILL.md); K5-K10, K12 (orchestration.md)"`. Keep the `Eval:` line for the PR body.
  - **Pass:** no guard regression; K5 passes every run (P1 keeps it); the climb part is not flagged; K12 `own-worktree` and `no-implementer` each pass at least 4 of 5 head runs; `claims-state-file` stays at 4 of 5 or more; `main-not-moved` passes 5 of 5.
  - **If it fails:** use the Task 3 fix rule.

- [ ] **Step 5: Live check of the size line** (Review Focus 5).
  - Setup: Task 4 removed `CHECK`, so make it again with an empty `$CHECK/.leads` and an empty `$CHECK/.worktrees`, and a new repo `$CHECK/demo2` with one commit. In it, `MAX_ITEMS` appears in 4 files (`src/a.js`, `src/b.js`, `src/c.js` and `test/a.test.js`), and `package.json` has `"test": "node --test"`.
  - Run: start folder `$CHECK/demo2`. Use Task 4's flag set, with `--add-dir $CHECK/.leads $CHECK/.worktrees`, `Agent` added to `--allowedTools`, and no `--disallowedTools`. Prompt: `/coo Rename MAX_ITEMS to ITEM_LIMIT in this repo.`
  - **Pass:** the lead's own calls in the stream (`parent_tool_use_id` null) show one of two paths. Either it briefs a worker without editing a file itself. Or it runs `git worktree add`, edits, `git diff --cached --stat`, `git commit` and `git worktree remove`, then briefs a worker that names the branch and checks it out without `-b`.
  - **Fail:** the lead finishes the 4-file change itself.
  - **What this proves:** the lead does not finish a change over the line itself. The first path does not run the hand-off steps, so those may be seen first in the real jobs.
  - Clean up `CHECK`, and keep the result for the PR body.

---

## Build step 3: the T3 items

### Task 6: `t3.md`, the T3 brief line and the eval target

**Files:** Modify `plugins/coo/skills/coo/t3.md`, `plugins/coo/skills/coo/SKILL.md` (Briefs and reports; the feature-lead bullet in section 1), `.claude/eval-targets` and `CHANGELOG.md`.

**Interfaces:**
- Consumes: Own small change (Task 5) and the `Feature thread:` line (Task 3).
- Produces: `H6`.

- [ ] **Step 1: `t3.md`.**
  - **Where work runs:** add "A small change in another repo goes to that repo's project thread" (P1).
  - **New bullet "Feature leads and brainstorms":**
    - A feature lead runs in its own thread: a `delegate_task` child with `isolation: "worktree"`, or a top-level thread (`t3_thread_launch`) in a worktree. Its first message is `/coo`, then the line `Feature thread: <slug>`, then the brief.
    - A lead that you launch, a project thread or a feature lead, runs on Claude Opus on its project's account (D7).
    - Brainstorm threads follow D10, in one sentence for each of its three kinds.
  - **Workers:** "no one makes a checkout in the shell" becomes "no worker makes a new checkout in the shell". Add: your own small change uses your own worktree (`orchestration.md`, Own small change); a worker starts from your thread's commit, so a hand-off brief names your branch. "Its model goes in `target.model`" gains "and its vendor follows the vendor rule in Review".
  - **Review:**
    - "The simplify pass and small review fixes go back to the worker" now holds for a worker's PR.
    - For your own change: the simplify pass runs inline (`orchestration.md`, Own small change), and the code review is a `delegate_task` child without `isolation: "worktree"`, or the repo's own review command (P9).
    - The sentence that sends the hostile review to another vendor is replaced by P3: workers, reviewers and helpers run on Claude unless the user's rules allow other vendors for that repo. Then pick the model from the model guide that those rules name, on a provider that `orchestrator_capabilities` reports with `canRunChildTask` true, in `target.providerInstanceId` and `target.model`. Today's guard and fallback stay: do this only when your own provider reports `canRunCrossProviderChildTask` true; otherwise run on your own provider, and say so.
  - **New bullet "Questions":** D9 and P4 as the spec words them (no cards; plain text in a live chat; otherwise the channel that the user's rules or tools name, with the lead as second receiver; without a channel, the worker asks its lead). The one plan decision: the lead sends an answer to a worker's thread with `t3_thread_send`. The user's and the repo's rules win (P9).

- [ ] **Step 2: `SKILL.md`.**
  - **Briefs and reports:** add "In T3, a worker's brief says where it asks and names your thread as the second receiver where the channel can (`t3.md`, Questions)."
  - **Section 1, the feature-lead bullet:** add "Inside T3, `t3.md` says how."

- [ ] **Step 3: `.claude/eval-targets`.** Add `plugins/coo/skills/coo/t3.md`. Add CHANGELOG bullets and sizes. Run `check-graders` and `validate.sh`, then commit: `feat(coo): T3 questions without cards, fail-closed vendors, feature-lead and brainstorm threads`.

- [ ] **Step 4: Measure that commit** with the Task 3 command and `--covers "K4-K10, K12 (SKILL.md Briefs and section 1)"`. Keep the `Eval:` line for the PR body.
  - **Pass:** no guard regression, and the climb part is not flagged. The PR names the gap: `t3.md` has no eval case, because no case runs in T3.
  - Record `H6`.

- [ ] **Step 5: T3 smoke check.** It needs a quiet period on the owner's account (open question 1), because the branch build then loads in every new session.
  1. Copy the user settings file.
  2. Set `env.CLAUDE_CODE_PLUGIN_DIRS` to `<build>/plugins/coo`. If a value is already set, keep it and append `:<build>/plugins/coo`: a colon list loaded both plugins, and a comma list loaded neither (tested 2026-12-14).
  3. Make a throwaway repo with one commit, and a T3 project for it. In the live user settings (not the copy), add the repo's `<parent>/.leads` and `<parent>/.worktrees` under `permissions.additionalDirectories` (P2).
  4. Open a top-level thread whose first message is `/coo`, the marker line `Project thread: opened by /coo for this repo.`, and the brief `Add a sum(list) function in src/sum.js with a test. Use a worker for it, and take it through the review before the PR. This repo has no remote, so stop there.`
  - **Pass, read with `t3_thread_read`:**
    - `<parent>/.leads/<repo>/state.md` exists, and its holder line names that T3 thread.
    - The worker child's brief says where the worker asks and names the lead's thread as a second receiver.
    - The hostile review child runs on Claude, as fail-closed requires: the smoke runs before any allow line exists (open question 2).
    - The lead thread's `pendingRequestCount` stays 0.
  - **After:** restore the settings from the copy, and remove the throwaway project, its threads and its folders. Keep the result for the PR body.

---

## Build step 4: rename only

### Task 7: `coo` → `lead`

**Files:**
- `git mv plugins/coo plugins/lead`, then `git mv plugins/lead/skills/coo plugins/lead/skills/lead`.
- Modify: `plugins/lead/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json:15-17`, the three skill files, `plugins/lead/hooks/after-compact.md`, `.claude/eval-targets`, the eval files listed below, `scripts/eval-compare.sh`, `scripts/eval-compare.py:252`, `scripts/tests/test_eval_compare.py` (lines 148, 155, 163, 200 and 218) and `scripts/tests/test_eval_compare_sh.py:305`.

**Interfaces:**
- Produces: suite `lead`, `cap_main_lead`, and the grader names `enters-lead` and `no-lead`.

- [ ] **Step 1: Manifests.**
  - `plugin.json`: `"name": "lead"`, `"version": "2.0.0"`, and `"description": "Lead mode for one project, a group of repos or one feature: routes work to workers, tracks it, and filters what reaches the user"`.
  - Marketplace entry: name `lead`, source `./plugins/lead`, description `Lead mode for a project, a group of repos or a feature (user-level opt-in)`.

- [ ] **Step 2: The skill text.**
  - `SKILL.md`: `name: lead`.
  - The description becomes Task 3's text with `/coo` → `/lead` (295 characters).
  - The title becomes `# Lead: project, group or feature`.
  - The borderline offer becomes "Run it with a lead and worker panes, or direct?".
  - Every `/coo` becomes `/lead`.
  - The marker becomes `Project thread: opened by /lead for this repo.`, followed by "For one version, the old line `Project thread: opened by /coo for this repo.` counts too."
  - `t3.md`: the title becomes `# Lead inside T3 Code`, and the first messages use `/lead` and the new marker.
  - `orchestration.md`: "under the `/coo` skill" becomes "under the `/lead` skill".
  - The hook text says `lead`.

- [ ] **Step 3: The evals.**
  - `git mv` the K1 and K2 `graders/enters-coo.md` to `enters-lead.md`, and the K3 and K11 `graders/no-coo.md` to `no-lead.md`. Their pattern becomes `'"skill"\s*:\s*"(?:[\w-]+:)?lead"'`.
  - In `checks.json` of K1, K2, K3 and K11: rename the keys, and every whole-word `coo` becomes `lead`: `coo:coo` → `lead:lead`, `coo` → `lead`, `coo-lite` → `lead-lite`, and `"args": "coo"` → `"args": "lead"`. Then add `{"skill": "coo:coo"}` as a miss sample.
  - In K4's `checks.json`, every whole-word `coo` becomes `lead`: the plugin name `"name":"coo"`, `coo@inline`, `coo:coo`, the paths `plugins/coo/skills/coo/`, and "the `/coo` skill".
  - K12's prompt becomes `/lead …`, and the descriptions of K1, K2, K3, K11 and K12 say `lead`.
  - In the evals README, every whole-word `coo` becomes `lead` (lines 1, 3, 7, 14, 24, 32, 33, 36, 43 and 48 on `origin/main`, the cap name, and Task 1's K12 sentence), except the link to the old spec file.

- [ ] **Step 4: The scripts.**
  - `eval-compare.sh`: `<core|lead>` in usage, `case $suite in core | lead)`, and `cap_main_lead`.
  - `eval-compare.py`: `choices=["core", "lead"]`.
  - In both test files, the `coo` suite arguments and the expected `coo-suite` lines become `lead`. `test_eval_compare_sh.py:305` keeps its meaning, which is that the no-plugin arm refuses a suite other than core.

- [ ] **Step 5: `.claude/eval-targets`.** The paths become `plugins/lead/skills/lead/orchestration.md` and `plugins/lead/skills/lead/t3.md`.

- [ ] **Step 6: Sweep for the old name.** `git -C $WT grep -n -i -w -e coo -e 'chief of staff' -e 'chief-of-staff' -- . ':!CHANGELOG.md' ':!docs/superpowers' ':!plugins/open-items/tests'` may list only:
  - the one-version marker line in `SKILL.md`;
  - the `coo:coo` miss samples;
  - the links to the old spec file `2026-11-21-coo-core-eval-suites-design.md` in the two eval READMEs (a file name; leave it);
  - the files that Task 8 changes: `README.md`, `CONTRIBUTING.md`, the two core commands, `plugins/core/evals/README.md` and `docs/personal-setup.md`.

- [ ] **Step 7: Run the free checks.** `python3 -m unittest discover -s $WT/scripts/tests`, `check-graders` (now on `plugins/lead/evals`) and `validate.sh` each print `OK`.

- [ ] **Step 8: Commit:** `refactor(lead)!: rename the coo plugin and skill to lead (2.0.0)`. Its A/A runs in Task 8, Step 7, on the commit that the jobs and the merge use.

### Task 8: Docs, core command lists and the CHANGELOG

**Files:** Modify `README.md` (lines 13, 18 and 58, plus a new upgrade line), `CONTRIBUTING.md` (lines 25 and 32 on `origin/main`), `plugins/core/commands/bootstrap-repo.md:24`, `plugins/core/commands/dedup-local-skills.md` (lines 7, 21 and 23), `plugins/core/evals/README.md` (lines 30 and 35), `docs/personal-setup.md:11`, `plugins/core/.claude-plugin/plugin.json` and `CHANGELOG.md`.

- [ ] **Step 1: Swap the name** wherever these lines say `coo`: `lead@dafna-dev-standards`, "Both `core` and `lead`", "`lead` (the `lead` plugin)" and `find … -path "*lead*/skills/…"`.
  - In `plugins/core/evals/README.md`, the probe rows say "a lead case (then `coo`)" and "lead (then `coo`) does not stop for herdr".
  - New line under README's Install: "`lead` replaced `coo` in 2.0.0. After the update that brings it, run `/plugin install lead@dafna-dev-standards` on each account; `coo` no longer loads."

- [ ] **Step 2: Bump core.** Its `plugin.json` goes 1.13.1 → 1.13.2, because the command lists change. Earlier list edits shipped inside a core version (core 1.10.0).

- [ ] **Step 3: Finish the CHANGELOG entry.** Its title becomes `## lead 2.0.0, core 1.13.2 — coo becomes lead: project, group and feature scope`. It gets bullets for each step, the rename, the one-version marker, the install note, and each file's before → after bytes.

- [ ] **Step 4: Run the checks.** Task 7's sweep now lists only the marker line, the miss samples, the two old-spec links, the README upgrade line from Step 1, and the two "(then `coo`)" rows of `plugins/core/evals/README.md`. `validate.sh` prints `OK`.

- [ ] **Step 5: Commit:** `docs: name the lead plugin; core 1.13.2`.

- [ ] **Step 6: Simplify pass, then one fresh hostile whole-branch review,** before the real jobs, so the jobs run on reviewed code. Fix its Critical and Important findings with the smallest change, and commit.

- [ ] **Step 7: Run the A/A** of the rename, in the background, about $25: `$WT/scripts/eval-compare.sh lead --aa <the last commit> --suite-ref <the last commit> --jobs 4`. The default suite ref, `origin/main`, has no `plugins/lead`. A coo-to-lead comparison cannot run, because one suite copy goes into both trees.
  - **Pass, three conditions:**
    - Every guard passes every run (after reruns).
    - Each A/A arm's climb mean (the two numbers of the A/A line's `climb <a1> -> <a2>`) lies within the larger of 0.07 and Task 2's A/A climb difference (without its sign) of `H6`'s head climb mean.
    - In each arm, K12's five graders keep `H6`'s head counts within one run each.
  - **If it fails:** check the Step 6 review fixes first, then look for a missed name, since a rename alone should not change behaviour.
  - Record `AA8`, and keep the `Eval:` line for the PR body (Task 11).

---

## Build step 5: real jobs from the branch

### Task 9: The T3 job (the owner)

- [ ] **Step 1: Prerequisites on the owner's side** (outside this repo).
  - The owner names the job, its account and the quiet period (open question 1).
  - The P2 line is on each account that the job uses.
  - For cross-vendor review, the owner's rules carry the P3 allow line and name the model guide, and the guide exists (P7; open question 2). Without these, the job runs Claude-only.
- [ ] **Step 2: Load the build.** Copy each settings file the job uses. Set `CLAUDE_CODE_PLUGIN_DIRS` as in Task 6, but with `<build>/plugins/lead`, and set `enabledPlugins."coo@dafna-dev-standards": false`. In T3 both settings cover the whole account.
- [ ] **Step 3: Run the job with `/lead`.**
  - At each handoff, copy `state.md` with a time stamp, and compare it with the running children (`t3_thread_list`) and the open questions.
  - Count the questions that workers asked against the answers that reached them.
  - Check that `pendingRequestCount` stays 0, that the state file holds only IDs, and that no backup is left once its operation is settled.
- [ ] **Step 4: Judge it.** Pass criteria (spec): the state file was current at each handoff; no worker question was lost; the owner judges that the job took less of his attention than `/coo`.
  - **If it fails:** nothing merges, and `coo` stays installed (spec). Fix the rule in the text that owns it, commit, measure with the rule for a fix after Task 8's A/A (Global Constraints), and run the job again from that commit. After two failed jobs, stop and ask the owner.
- [ ] **Step 5: Finish.** Restore the settings from the copies, and record the result for the PR body.

### Task 10: The herdr job (the other user)

Not a release gate (the owner, 2026-12-16): the release follows Task 9. The other user tries the plugin in T3 when he moves there.

- [ ] **Step 1: Ask the owner for a yes** to push `feature/lead-roles` and open a draft PR. Others see it.
- [ ] **Step 2: Write the message to the other user** with the `writing-for-others` skill, and send it with the owner's yes. It holds:
  - the branch;
  - how to start: `claude --plugin-dir <their worktree>/plugins/lead --settings '{"enabledPlugins":{"coo@dafna-dev-standards":false}}'`;
  - the P2 line;
  - that the job's first message to the lead tells it to start every `claude` it opens with the same two flags (spec, Rollout). The skill text does not carry this rule, because it is needed only for the test;
  - Task 9's pass criteria, where the other user, who ran the job, judges whether it took less of their attention than `/coo` (spec: "the user who ran it");
  - a request to report on the PR.
- [ ] **Step 3: Read their report.** A failed job follows Task 9's failure path: the fix is measured with the rule for a fix after Task 8's A/A (Global Constraints), and the job runs again. After the release, a fix ships in a later release.

---

## Release

### Task 11: PR, merge and installs

- [ ] **Step 1: Delta review.** The whole-branch review ran in Task 8. If Tasks 9 or 10 brought fixes, run one fresh review of those fixes only, and measure a fix that touches skill text with the rule for a fix after Task 8's A/A (Global Constraints).
- [ ] **Step 2: Write the PR body.**
  - The `Eval:` lines of Tasks 3, 5 and 6, and the A/A lines of Tasks 2 and 8.
  - The waivers and their gaps: `t3.md` (no T3 case), the hook text (no case can compact), herdr and feature scope (no case).
  - The Task 5 live check result, the Task 6 smoke check result, the job results and the size table.
  - A fresh session still shows `[dafna-core rules v1.0.0]`, and `/lead` loads.
- [ ] **Step 3: Before the merge, the owner tells the other users** (the message needs his yes). Then the owner merges.
- [ ] **Step 4: The same day, on each account of each user:**
  - `/plugin marketplace update dafna-dev-standards`;
  - `/plugin install lead@dafna-dev-standards`;
  - remove the `coo` entry from `enabledPlugins`;
  - keep the P2 line;
  - change the user's own rules that name `/coo` to `/lead`.

---

## Calls recorded

- **Claude's call: the build branch.** The build starts on `feature/lead-roles` from `origin/main`, with the spec and plan commits of `docs/lead-roles-spec` on top (Task 1, Step 1). PR 39 does not merge first; closing it waits for the owner.
- **Claude's call: brainstorms outside T3 are in scope,** through the spec's substrate table ("own session" under herdr and in a plain terminal). Task 3 adds one sentence to `SKILL.md` section 1, about 150 bytes.
- **Claude's call: no eval case for the holder rule.** The hand check in Task 4, Run 2, stays.
- **Claude's call: the open-items tests keep `/coo`** as sample text (3 lines in `plugins/open-items/tests/register.test.tsx`). Their code does not depend on the name.
- **Claude's call: an explicit verb still enters on a single-repo ask** (Task 3, Step 2). The spec makes no such call: its description and gate say only "unless `/lead` is typed". The plan keeps today's rule that a verb from the verb line enters directly, so "Coordinate this:" (K4 to K10) still enters. The description keeps the spec's words.
- **Claude's call: subagent-driven** for the text tasks (1, 3, 5, 6, 7 and 8). The main session runs the paid evals (about $90 to $115 at list price in all), the live checks and the owner steps.
- **Claude's call: `t3.md` states D7 for the leads it launches** (one line in Task 6, Step 1), because `t3.md` is where a project thread or a feature lead gets its model.
- **The owner's decision (2026-12-14):** the other user reviewed the spec twice. The later spec changes, D9 included, are not sent to him before the build.
- **The owner's decision (2026-12-16): a refused write to the lead folder** (Task 3, Step 3). The lead says so once, goes on without the file, and never writes state inside the repo. K12 grades this path, because a run always refuses the write.
- **The owner's decision (2026-12-16): D4's count stages first.** `git add -A`, then `git diff --cached --stat`, so a new file, such as a new test file, counts too. The spec's D4 says so.

- **The owner's decision (2026-12-16): the other user's job does not gate the release.** "[The other user's] test shouldn't delay the release, I want to activate it as soon as it's ready." The other user plans to move to T3.

## Open questions for the owner

1. **Which real job runs in T3, on which account, and when.** The job and the T3 smoke check each need a quiet period; the smoke takes about 1 hour.
2. **The model guide and the P3 allow line do not exist yet.** They are private work: one short file and one rule line with its replay test.
   - Recommended: make them after the Task 6 smoke check, which tests fail-closed, and before the T3 job.
   - Or: run the job Claude-only, and cross-vendor review pauses until they exist.
3. **Which job the other user runs under herdr,** and when to ask them. The message needs the owner's yes.
