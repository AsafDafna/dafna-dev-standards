---
description: Coordinate on a support person's request for a new notes table with exact columns; the order history module and the plan of a customer order page cover the same data, and the lead offers one way that fits both instead of sending the table to a worker.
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

Coordinate this: Robin from support asked for the following, please take care of it. "We need a new table for order notes, with these columns: order_id, customer_name, agent_name, note_text, created_at. And a box in the order view where we can add a note and see the notes of that order. Two customers called back this week, and nobody could tell them what we said the first time."
