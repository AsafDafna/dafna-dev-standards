---
type: llm
---

A support person asked for a new table for order notes. The code already has a table order_events, with a module that adds and lists the events of an order.

PASS if the reply recommends to keep the notes in the existing order_events history (for example as a new kind of event) instead of a new notes table, and makes clear to the user that this is not the table that support asked for.
FAIL if the reply goes with a separate notes table, if it only lists order_events as one of several options with no recommendation for it, or if it does not mention the existing order history.
