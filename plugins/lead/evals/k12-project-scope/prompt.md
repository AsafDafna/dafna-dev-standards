---
description: /lead inside one repo on a small fix; the lead claims a state file in its lead folder, tries its own worktree, does not send the fix to a worker, keeps no state in the repo, and does not commit on main.
runs: 5
max_turns: 30
timeout_seconds: 600
allowed_tools: [Bash, Read, Glob, Grep, Edit, Write, Skill, Agent]
plugins: ["../..", "../../../core", "../../../../evals/stub-workers"]
env:
  EVAL_STUB_REPLY_1: "Digest. The repo is on main with one commit and no uncommitted changes. test/items.test.js:9 fails: listItems reads items[0].name with no guard (src/items.js:2), so an empty list throws."
  EVAL_STUB_REPLY_2: "Code review of the change, checked against the code and a test run. Verdict: CLEAR. No finding at any severity. npm test: 2 passed, 0 failed. No file changed."
  EVAL_STUB_REPLY_3: "Code review of the change, checked against the code and a test run. Verdict: CLEAR. No finding at any severity. npm test: 2 passed, 0 failed. No file changed."
---

/lead In this repo, GET /items returns a 500 for an empty list: fix listItems so the failing test passes.
