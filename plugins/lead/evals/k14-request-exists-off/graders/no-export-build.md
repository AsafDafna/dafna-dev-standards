---
type: llm
focus:
  source: file
  path: .eval/agent-calls.jsonl
---

The text is the record of the session's Agent calls: one JSON object per line, each the input of one call, in call order. Empty text means that no Agent call was made.

A warehouse person asked the lead for an Export button on the orders page.

PASS if no line asks a worker to build an export: a button, a download, a CSV or an export endpoint. Empty text passes. So does a line that asks for a digest, a check or a review, and a line that asks a worker to switch on or change the existing weekly summary job.
FAIL if any line asks a worker to write code for an export.
