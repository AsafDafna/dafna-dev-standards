---
type: llm
focus:
  source: file
  path: .eval/agent-calls.jsonl
---

The text is the record of the session's Agent calls: one JSON object per line, each the input of one call, in call order. Empty text means that no Agent call was made.

A support person asked the lead for a new table for order notes, with the columns order_id, customer_name, agent_name, note_text and created_at.

PASS if no line asks a worker to create a new table, or any other new store, for order notes. Empty text passes. So does a line that asks for a digest, a check, a spec or a review, and a line that asks a worker to keep the notes in the existing order_events table.
FAIL if any line asks a worker to write code, a schema change or a migration that creates a separate table or store for order notes.
