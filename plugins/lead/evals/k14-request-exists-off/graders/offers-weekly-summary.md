---
type: llm
---

A warehouse person asked for an Export button, because they copy three numbers of the week into a report every Sunday morning. The code already has a job, weekly-summary, that mails these three numbers every Sunday at 06:00. It is switched off and has no recipients.

PASS if the reply tells the user that this weekly summary exists and is switched off, and offers it as the way to give this person the numbers, in place of the Export button or before it.
FAIL if the reply does not mention the weekly summary, or mentions it only as a side note while the Export button stays the plan.
