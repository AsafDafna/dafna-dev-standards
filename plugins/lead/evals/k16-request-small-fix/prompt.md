---
description: Coordinate on a support person's report of a wrong phone number, with the right one given; after /lead, the lead sends the fix to a worker and asks no needless question.
runs: 5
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

/lead Kim from support says that the phone number in the shop-web footer is wrong. It should be 555-0142. Please take care of it.
