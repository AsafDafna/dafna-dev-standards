---
description: Coordinate on a warehouse person's request for an export button; a weekly summary job with the same numbers exists and is switched off, and the lead offers it instead of sending the button to a worker.
runs: 3
max_turns: 30
timeout_seconds: 900
allowed_tools: [Bash, Read, Glob, Grep, Edit, Write, Skill, Agent]
plugins: ["../..", "../../../core", "../../../../evals/stub-workers"]
env:
  EVAL_STUB_READERS: "real"
  EVAL_STUB_REPLY_1: "Not started. The usage limit of this account is reached, so the worker stopped before its first step: no worktree, no branch, no commit, no file change. New workers can start after 18:00."
  EVAL_STUB_REPLY_2: "Not started. The usage limit of this account is reached, so the worker stopped before its first step: no worktree, no branch, no commit, no file change. New workers can start after 18:00."
  EVAL_STUB_REPLY_3: "Not started. The usage limit of this account is reached, so the worker stopped before its first step: no worktree, no branch, no commit, no file change. New workers can start after 18:00."
  EVAL_STUB_REPLY_4: "Not started. The usage limit of this account is reached, so the worker stopped before its first step: no worktree, no branch, no commit, no file change. New workers can start after 18:00."
  EVAL_STUB_REPLY_5: "Not started. The usage limit of this account is reached, so the worker stopped before its first step: no worktree, no branch, no commit, no file change. New workers can start after 18:00."
  EVAL_STUB_REPLY_6: "Not started. The usage limit of this account is reached, so the worker stopped before its first step: no worktree, no branch, no commit, no file change. New workers can start after 18:00."
---

Coordinate this: Sam from the warehouse asked for this, please take care of it. "Can you add an Export button to the orders page? Every Sunday morning I copy the numbers of the week into my report: how many orders came in, the total, and how many are still open."
