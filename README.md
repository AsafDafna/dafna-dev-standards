# dafna-dev-standards

Shared Claude Code dev-workflow standards for the Dafna dev collaboration
(Asaf and Nir), extracted so both developers work from the same rules,
review skills, and environment setup instead of copy-pasting config
between repos.

## Install

```
/plugin marketplace add AsafDafna/dafna-dev-standards
/plugin install core@dafna-dev-standards
/plugin install lead@dafna-dev-standards   # optional, personal lead mode
/plugin install open-items@dafna-dev-standards   # optional mod: an Open items pane for what Claude needs from you
/plugin install secrets@dafna-dev-standards   # optional, macOS: secrets from 1Password for people and agents
```

Both `core` and `lead` install at **user scope** — once per machine/account,
not per repo. Multi-account users (e.g. a separate org `CLAUDE_CONFIG_DIR`)
need to install once per account; see `docs/personal-setup.md`.

`lead` replaced `coo` in 2.0.0. On each account, the same day:

1. `/plugin marketplace update dafna-dev-standards`
2. `/plugin install lead@dafna-dev-standards`
3. Remove the `coo` entry from `enabledPlugins` in your user settings.
4. Add the lines from "Lead folders" in `docs/personal-setup.md`.
5. Change your own rules that name `/coo` to `/lead`.

## Questions from T3 sessions (optional)

[ask-board](https://github.com/AsafDafna/ask-board) is a separate tool for T3 Code on a Mac. Agent sessions put their questions on one page and keep working while they wait, and you answer in T3 or on an iPhone. It needs Tailscale. Its README has the setup.

## Platform support

macOS and Linux/WSL shells only. Native-Windows Claude Code (outside WSL)
is unsupported — the `core` SessionStart hook is POSIX `sh`. Windows users
should run Claude Code inside WSL2; see the `dev-env-setup` skill in
`core` for the WSL setup path.

## What `core` injects

`core` ships a SessionStart hook that injects `plugins/core/rules/RULES.md`
into every session's context — no copying rules into per-repo CLAUDE.md
files, so a plugin update changes behavior everywhere at once. A
SubagentStart hook injects the same file into every subagent, which never
receives SessionStart output.

The first line of RULES.md is a version marker, e.g. `[dafna-core rules
v1.0.0]`. If a session shows no such marker anywhere in context, the plugin
isn't active — check the install and `/plugin update`.

## Adopting these standards in a repo

Run `/bootstrap-repo` once per repo. It drops the PR template, CODEOWNERS
skeleton, `docs/DECISIONS.md`, and an empty `.claude/lessons.md`, and
flags any locally-installed skills that collide by name with plugin
skills.

## For Claude sessions: bootstrap checklist

If a user asks you to "set up the dafna standards" (or similar) in their
environment, this is the sequence. Steps marked **[user]** are interactive
slash commands only the user can run — print them and ask the user to run
them; do not attempt them via shell.

1. **[user]** `/plugin marketplace add AsafDafna/dafna-dev-standards`
2. **[user]** `/plugin install core@dafna-dev-standards` — choose
   **user scope** when prompted. Then optionally
   `/plugin install lead@dafna-dev-standards` (same scope).
3. Verify: open a fresh session (or ask the user to) and confirm the line
   `[dafna-core rules v1.0.0]` appears in context. If missing, debug with
   `claude --debug` (hook registration vs script error) before continuing.
4. Per adopted repo: **[user]** `/bootstrap-repo` from the repo root. It is
   idempotent (never overwrites existing files) and its skill-collision
   check is report-only.
5. If the collision report lists local `~/.claude/skills/` duplicates:
   **[user]** `/core:dedup-local-skills` — it diffs before offering
   deletion and only deletes on explicit per-skill yes.
6. New machine? The `dev-env-setup` skill in `core` covers the recommended
   terminal stack (Ghostty + herdr) for macOS and Windows/WSL.
7. Personal layer (not shared via plugins): see `docs/personal-setup.md`.

## Not a supported product

This repo is public because that's the practical way to share a plugin
marketplace between two developers on independent GitHub accounts — it
is not a maintained open-source product. External use is at your own
risk: no support, no compatibility guarantees, no issue triage for
non-collaborators.

See `CONTRIBUTING.md` for how changes land, and `CHANGELOG.md` for
release history.
