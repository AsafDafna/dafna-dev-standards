# T3 Code setup

T3 Code runs Claude Code and other coding agents as threads, with one T3
project per repo. This page lists the T3 settings that the `lead` skill
and the `core` rules work best with. It was checked on T3 Code 0.1.17 on
macOS; setting names can change between versions.

You can hand this page to your Claude. Each step names its key in T3's
settings file, `~/.t3/userdata/settings.json`. T3 reads that file again
when it changes. A file that T3 cannot parse makes it run on defaults and
stop saving, so copy the file first and check the JSON before you save.
Keep each value's shape exactly as shown here. A few seconds after you
save, read the file again: each key you set should still be there. Most
keys also have a control in T3's Settings.

Ids that the steps need: a provider instance's id is its key under
`providerInstances` (the first Claude account is `claudeAgent`). A
project's id comes from T3's `t3_project_list` tool.

## Accounts

Each Claude Code account is its own provider instance in T3. For a second
account, add a Claude instance whose home folder is that account's config
folder, as an absolute path:

```json
"providerInstances": {
  "claudeOrg": {
    "driver": "claudeAgent",
    "displayName": "Claude org",
    "enabled": true,
    "config": { "homePath": "/Users/<you>/.claude-org" }
  }
}
```

Each home folder has its own sign-in, plugins and
settings, so install the plugins and add the lead folders on each one
(personal-setup.md, **Multi-account installs** and **Lead folders**).

## Default model and effort

- Set the global default to Claude Opus at Extra high:

  ```json
  "defaultModelSelection": {
    "instanceId": "<your Claude instance>",
    "model": "claude-opus-5-5",
    "options": [{ "id": "effort", "value": "xhigh" }]
  }
  ```

- A project can have its own default, for example the org account for
  the org's repos, in `projectSettingsOverrides.<projectId>.defaultModelSelection`.
  Always include the effort option there. Without it, that project's
  threads start at the model's own default effort (Medium for Opus).
- The same holds for agents: a thread that starts with a named model and
  no effort gets the model's default. The `lead` skill passes the effort
  (`plugins/lead/skills/lead/t3.md`, Effort).
- Two more models write text for you, and their default is not Claude
  (Codex at low effort). "Text generation model" (Settings → Threads,
  `textGenerationModelSelection`) writes thread titles. "Source control
  writer model" (Settings → Source control, `sourceControlWriterModelSelection`)
  writes commit messages, PR text and branch names, and when it is unset,
  the text generation model does that too.
  The writer model sees your diffs when T3 writes a commit or a PR, so
  for a repo whose code must stay with one vendor, use Claude. One global
  setting covers both, if you leave the writer model unset:

  ```json
  "textGenerationModelSelection": {
    "instanceId": "claudeAgent",
    "model": "claude-haiku-5-5",
    "options": [{ "id": "effort", "value": "medium" }]
  }
  ```

  The effort option's id differs by provider: `effort` for Claude,
  `reasoningEffort` for Codex.

## Projects and worktrees

- Add each repo as its own T3 project, with the repo as its folder. A
  lead's workers run in that project.
- Set the worktree location (Settings → Worktrees, `worktreesDirectory`)
  to `<folder of repos>/.worktrees`, the folder that the lead uses. With
  the default, `~/.t3/worktrees`, a worktree sits outside your folder of
  repos, so a `CLAUDE.md` in that folder does not load in it. T3 puts
  each worktree at `<location>/<repo folder>/<branch>-<id>`.
- If some repos sit in a sub-folder with its own `CLAUDE.md`, link that
  file into `<folder of repos>/.worktrees/<repo>/` for each of those
  repos, so that their worktrees load it too:

  ```bash
  ln -s <sub-folder>/CLAUDE.md <folder of repos>/.worktrees/<repo>/CLAUDE.md
  ```

- Branch names: set `branchNamingMode` to `custom`, and
  `branchNameInstructions` to the `core` prefixes, for example: "Start
  with feature/, fix/ or docs/, chosen by the kind of work, then 2-6
  lowercase words joined by hyphens."
- Commit style: the `core` rules use conventional commits. The default
  copies each repo's own history instead (Settings → Source control):

  ```json
  "sourceControlWritingStyle": { "mode": "conventional_commits" }
  ```

- Optional: "Delete merged worktrees" (Settings → Maintenance) removes a
  thread's worktree once its pull request is merged and its commits are
  in the default branch. It keeps a worktree with uncommitted changes,
  and it does not touch worktrees made outside T3. A lead's workers leave
  one worktree each. The key sits inside an object, not as a dotted name:

  ```json
  "storageCleanup": { "worktreeOnMerge": true }
  ```

## Long runs

- `autoResumeLimitedThreads: true`: a thread that stops at a usage limit
  goes on when the limit resets.
- `compactIdleThreads: true` with `idleCompaction: "beforeCacheExpires"`:
  an idle thread compacts while its prompt cache is still warm, so it
  costs less and you do not wait when you come back.
- `backgroundCompactionEnabled: true` (Labs, beta): compaction runs beside
  a turn instead of pausing it.
- Review guides: `reviewGuidesEnabled: true`, with a Claude coding
  model; without its own model, it uses the writer model, then the text
  generation model:

  ```json
  "reviewGuideModelSelection": {
    "instanceId": "claudeAgent",
    "model": "claude-opus-5-5",
    "options": [{ "id": "effort", "value": "xhigh" }]
  }
  ```
- Optional (Labs): `threadGroupsEnabled: true` puts a thread that an
  agent launches as its own top-level thread, and a fork, into the group
  of the thread that started it. A lead's child tasks stay apart.

## Questions from agents

When an agent asks with a question tool, T3 shows a question card, and
the card pauses that thread until you answer. The `lead` skill never asks
that way inside T3. A worker ends its report with its question, and the
lead asks you in its own chat. If you run a tool server for questions
(for example, [ask-board](https://github.com/AsafDafna/ask-board), with
its `ask_owner` tool), name it in your own rules:
the lead finds it at start and gives it to its workers.

## Other vendors

T3 can run Gemini, Grok and Codex next to Claude. The lead runs workers
and reviewers on Claude unless your own rules allow other vendors for
that repo; then it picks from the model guide that those rules name
(`plugins/lead/skills/lead/t3.md`, Review). Leave that rule out for repos whose code must stay on
Claude. T3's text generation, writer and review-guide models follow
their own settings (above), not this rule.
