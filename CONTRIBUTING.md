# Contributing

## Process

All changes land via pull request — no direct commits to `main`. The repo
owner (Asaf) merges. Fallback: if the owner is unavailable for more than
48 hours, the collaborator may merge with an explanatory note in the PR.
Peer-merge (either developer merges either PR) will be revisited after
~10 collaborator PRs have gone through this flow.

## RULES.md size cap

`plugins/core/rules/RULES.md` is injected into every session, so it stays
small: **about 3,800 characters**. The cap is a goal that keeps the rules
concise, not a hard line; CI fails only above 60 lines. If a rule needs
more room than that to state, it belongs in a skill instead of RULES.md.

## Rule changes

Any change to a rule (in RULES.md or a skill) requires, before merge:
1. A one-line entry in `CHANGELOG.md`.
2. A fresh-session smoke test — start a new session and confirm the
   `[dafna-core rules vX.Y.Z]` marker described in README.md still appears
   (currently v1.0.0 — must match the first line of plugins/core/rules/RULES.md).
3. A change to a line that a core or lead eval case uses carries that suite's
   `Eval:` line from `scripts/eval-compare.sh`, with the cases from the spec's
   Coverage table in `--covers`, after `scripts/check-graders.mjs` passes. A
   change that no case uses waives the line and names the gap.

## Versioning

Each plugin (`core`, `lead`, and later `supabase`/`nextjs`) has its own
semver in its `plugin.json`. Breaking rule changes bump the major version
and get a CHANGELOG line.

## Rollback

The repo is the single source of truth. Roll back a bad change with
`git revert` on `main`, then run `/plugin update` on each machine that
has it installed. There is no version-pinning machinery — the only
consumers are the two maintainers.
