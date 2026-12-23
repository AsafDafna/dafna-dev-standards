---
name: spec-review
description: Use when the user says "/spec-review", "review this spec", "critique my spec", "find holes in this spec", "audit this design", or asks for an independent read on a design doc before committing to it, such as right after a brainstorming session produces a spec.
---

# /spec-review — Tough Review of a Design Spec

Reviews a spec for holes, bugs, improvements, and asks tough questions. Two-phase: report-only first, then optional brainstorm-and-lock that applies decisions to the doc.

**Shared rules (tone, contract, output format, severity scale, question format):** read the file shared/review-fundamentals.md located two directories above this SKILL.md (../../shared/review-fundamentals.md relative to this file) before doing anything else.

## Input

1. **Arg present** → use it as the file path.
2. **No arg** → look for the most recent file matching `*-design.md` under `docs/superpowers/specs/` (relative to the current working directory). If found, name it in one line and review it.
3. **Neither** → error: "Pass a spec path, or write the spec to `docs/superpowers/specs/<date>-<topic>-design.md` first."

## Phase 1 — Report

Read the spec end-to-end before flagging anything. Then write the owner's brief (below), walk the five check families and emit findings in the format defined in `review-fundamentals.md`.

### The owner's brief

Before the findings, write a one-page brief of the spec for its owner, at most 450 words. Write it from the spec's text alone, not from the author's notes or intent. The brief is not a subagent brief: it does not quote the ask, and it holds no findings. When the session that runs the review also wrote the spec, a fresh subagent that gets only the spec file writes the brief. The owner compares it with what they decided, so a spec that drifted from the planned design shows before a review round works on it.

Put it in a new file next to the spec, with `-brief` in place of `-design` in the name (or before `.md`). The spec itself stays unchanged. This is the only repo file the owner's review writes in Phase 1; it stays uncommitted until it goes into git with the spec after Phase 3. In a later round, update the brief instead of writing a new one. Exception: a reviewer who is not the spec's owner uses the owner's brief when it is in git, and otherwise writes their own outside the repo, next to the findings.

Its first line names the spec version it matches: the date and the output of `git hash-object <spec>` for the spec file as it is now. Before approval, a brief whose hash differs from the spec's is out of date.

Then, in plain words and in the style the owner's rules set for replies:
- what changes and why, in two or three lines;
- the main parts as short bullets: what each does, and its limits;
- the rules that hold across the parts;
- what changes for other people;
- the risks, and what the spec does about each;
- the next steps.

Use a table only for names or labels, never for explanations.

Name and mark every proposal and open question in the spec, also when space is short.

### Check Families (for the `category` tag)

**completeness** — what's missing

- Success criteria — how do we know this is done?
- Edge cases & failure modes — network failure, empty/null inputs, auth expiry, concurrency, large inputs
- Stakeholder / user perspective — whose workflow is this? missing personas?
- Non-functional requirements — perf, security, accessibility, i18n (only where relevant to the spec's domain)
- External dependencies the spec assumes but doesn't name

**clarity** — what's unclear or wrong

- Ambiguity — wording with multiple valid interpretations
- Contradictions — sections that conflict with each other
- Placeholders — TBDs, TODOs, vague hedges like "should probably"
- Undefined terms or unexplained jargon

**risk** — what's load-bearing but unexamined

- Unstated assumptions — load-bearing assumptions not called out
- Feasibility / scope — is this one spec or three?
- Known technical hazards — third-party limits, RLS interactions, environment-specific behavior

**improvement** — what could be tighter

- Simplification opportunities (YAGNI)
- Decomposition (should this split?)
- Existing patterns, skills, or code the spec ignores or reinvents

**tough-question** — the "what aren't we asking" probe

- What did we explicitly decide *not* to do? Is that recorded?
- What's the worst-case failure mode? Is it acceptable?
- If this ships and works, what does it unblock next? Should the spec call that out?
- Who owns this post-launch?

### Phase 1 Output

Findings flat, severity-first, one line of content each, separated by a single blank line, then a one-line tally. The full list goes to a file; the chat gets the brief's path first, then the critical and high findings, a count of the rest and the file path (see `review-fundamentals.md`).

After the tally, prompt: *"Proceed to lock decisions? (y/n)"*

## Phase 2 — Brainstorm-and-Lock

Per `review-fundamentals.md`: walk findings highest-severity-first; tough-questions last. For each, apply a clear fix directly or ask one question (no forced multiple-choice — see review-fundamentals.md), apply the user's locked decision to the spec via `Edit` immediately, then move on.

When all findings are walked, summarize what changed in one line, then proceed to Phase 3.

## Phase 3 — Final Consistency Pass

Per `review-fundamentals.md`: cut dead weight, then re-read the whole spec end-to-end to catch contradictions, broken cross-references, or dangling content the Phase 2 edits and the cuts introduced. Fix mechanical inconsistencies via `Edit` directly; surface anything needing a genuine new decision. Then update the owner's brief so that it matches the final text, including its first line (date and hash), and again after any later spec edit before approval; it goes into git with the spec, and the owner approves the spec from it. Close with the one-line consistency report and stop.
