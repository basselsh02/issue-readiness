# Issue Readiness for Jira

A Forge app that scores how ready a Jira issue is to be worked on, right inside the issue view, and tells the author exactly what to fix.

Teams lose time on tickets that cannot be started: no acceptance criteria, no repro steps, no owner, no estimate, a dependency mentioned in the text but never linked. Issue Readiness checks the issue against the checks that matter for its type and shows a score out of 100 with a fix list. Nothing to configure, no data leaves Jira, and it works on the issue an engineer is already reading.

## What it does

The panel sits on the issue view and runs a set of checks against the issue's own fields:

- Has a real description, not a one-liner.
- Bugs: reproduction steps, expected vs actual behaviour, environment or version.
- Stories and tasks: acceptance criteria (Given/When/Then or a checklist), and a scope that is clear.
- Dependencies: if the text says "blocked by" or "depends on" but no issue is linked, it flags the missing link.
- Owner or estimate set before the work enters a sprint.

Each failing check comes with a one-line hint, and the panel lists a copy-ready checklist of what is missing. The score is the share of checks the issue passes, so a ticket that is missing two of six checks reads 67/100.

## Install

1. Open the installation link provided in the Devpost submission (Atlassian site admin required).
2. Open any issue in Jira. The readiness panel appears on the right-hand side of the issue view.
3. Nothing else to set up. The app requests read-only access to Jira work data.

## How it is built

- Forge app, `jira:issuePanel` module, native UI Kit.
- `src/readiness.js`: the whole checking engine, pure functions with no Forge dependency, so it is tested offline with `node test/run.js`.
- `src/index.js`: a single resolver that fetches the issue through `@forge/api` as the viewing user and runs the engine.
- `src/frontend/index.jsx`: the panel, using `@forge/react` components and the `@forge/bridge` invoke API.

The app reads the issue the user is already allowed to see, as that user. It stores nothing.

## Tests

```
node test/run.js
```

Three fixtures cover an empty ticket, a partially written one, and a complete one; they assert the score and the exact set of failing checks.

## Limits, honestly

- The checks are pattern and field based, not a language model. They catch missing structure, not bad content: a description of forty words that says nothing still passes the description check.
- The hints are generic. The next step is rewriting the weak parts of the ticket, not just naming them.
